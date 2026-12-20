// Dependency-free Node VM state/render regression, using minimal DOM doubles.
// This is not a real browser layout, speech service, or human test.
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const root=path.resolve(__dirname,'..'), handlers={},wh={},elements={};
function element(id){return elements[id]??=( {id,hidden:id==='choices',innerHTML:'',textContent:'',value:'',open:false,isConnected:true,scrollTop:0,focus(){},blur(){},setAttribute(){},querySelectorAll(){return []},addEventListener(){},contains(){return true},showModal(){this.open=true},close(){this.open=false}})}
const document={getElementById:element,title:'',addEventListener:(e,f)=>handlers[e]=f};
const stack=[];let current=-1;
const history={state:null,replaceState(s){this.state=JSON.parse(JSON.stringify(s));if(current>=0)stack[current]=this.state;else {stack.push(this.state);current=0}},pushState(s){this.state=JSON.parse(JSON.stringify(s));stack.splice(current+1);stack.push(this.state);current++},back(){if(current>0){this.state=stack[--current];wh.popstate({state:JSON.parse(JSON.stringify(this.state))})}}};
const window={scrollTo:(x,y)=>{ctx.scrollY=y},addEventListener:(e,f)=>wh[e]=f};
const ctx=vm.createContext({console,document,window,history,scrollY:0,crypto:{randomUUID},FormData:class{},setTimeout,clearTimeout});
for(const p of ['dist/catalog.js','dist/shop.js'])vm.runInContext(fs.readFileSync(path.join(root,p),'utf8'),ctx,{filename:p});
const get=(x)=>JSON.parse(JSON.stringify(vm.runInContext(x,ctx)));
const exec=(x)=>vm.runInContext(x,ctx);
const search=q=>exec(`search(${JSON.stringify(q)})`);
const parse=q=>exec(`parse(${JSON.stringify(q)});update()`);
const click=a=>handlers.click({target:{closest:()=>({dataset:{act:a}})},preventDefault(){}});
const prefs=()=>get('s.prefs').sort(), ids=()=>get('list().map(p=>p.id)'), state=()=>get('s'), html=()=>element('page').innerHTML;
let passed=0;const results=[];
function test(name,fn){try{fn();passed++;results.push([true,name]);console.log('PASS',name)}catch(e){results.push([false,name]);console.error('FAIL',name,e.stack)}}
test('T5 ordinary search: 12 SKUs original order, no follow-up',()=>{search('貓砂');assert.deepEqual(ids(),Array.from({length:12},(_,i)=>'c'+(i+1)));assert.equal(exec('recommend()'),false);assert(!html().includes('情境追問'))});
test('T1 quality appended; full/partial/unknown coverage and stable rank',()=>{search('低粉塵貓砂');parse('凝結力也要好');assert.deepEqual(prefs(),['低粉塵','凝結力']);assert.equal(ids().length,12);assert.deepEqual(get('list().map(coverage)'),get('list().map(coverage).sort((a,b)=>b-a)'));assert(html().includes('各項皆有資料'));assert(html().includes('部分條件有資料'));assert(html().includes('目前缺少相關資料'));assert(!html().includes('情境追問'))});
test('follow-up unit price preserves preferences and does not add sort',()=>{parse('每包多少錢');assert.deepEqual(prefs(),['低粉塵','凝結力']);assert.equal(state().metric,'bag');assert.equal(state().sort,'default');assert.equal(state().priority,'');assert(html().includes('每包'))});
test('T1 hard 500 budget excludes unknown, preserves quality',()=>{parse('500 元以下');assert(get('list().every(p=>p.price!=null&&p.price<=500)'));assert.deepEqual(prefs(),['低粉塵','凝結力']);assert(!ids().includes('c3'))});
test('quality remove by plain language',()=>{parse('不要低粉塵');assert.deepEqual(prefs(),['凝結力']);assert.equal(state().max,'500')});
test('mixed removal/addition no comma',()=>{search('低粉塵貓砂');parse('不要低粉塵但凝結力要好');assert.deepEqual(prefs(),['凝結力'])});
test('replace one preference in a mixed clause',()=>{search('低粉塵、凝結力好的貓砂');parse('低粉塵，凝結力改成除臭');assert.deepEqual(prefs(),['低粉塵','除臭'])});
test('explicit replacement keeps unrelated preferences',()=>{search('低粉塵、凝結力好的貓砂');parse('把凝結力改成除臭');assert.deepEqual(prefs(),['低粉塵','除臭'])});
test('ambiguous replacement asks and does not mutate preferences or budget',()=>{search('低粉塵、凝結力好的貓砂');parse('改成除臭，500 元以下');assert.deepEqual(prefs(),['低粉塵','凝結力']);assert.equal(state().max,'');assert.equal(state().conflict.kind,'replace');assert(html().includes('需要確認需求'));click('clarify:把凝結力改成除臭');assert.deepEqual(prefs(),['低粉塵','除臭'])});
test('conflicting quality requirements ask without changing state',()=>{search('凝結力好的貓砂');parse('低粉塵但不要低粉塵');assert.deepEqual(prefs(),['凝結力']);assert.equal(state().conflict.kind,'quality');click('dismiss:conflict');assert(!html().includes('情境追問'))});
test('conflicting material asks and preserves state',()=>{search('低粉塵貓砂');parse('只看豆腐砂、只看礦砂');assert.equal(state().type,'');assert.equal(state().conflict.kind,'limits');click('clarify:只看豆腐砂');assert.equal(state().type,'豆腐砂');assert.deepEqual(prefs(),['低粉塵'])});
test('explicit priority affects evidence ordering not quality score',()=>{search('低粉塵、凝結力好的貓砂');parse('最在意凝結力');assert.equal(state().priority,'凝結力');assert(get('list().map(p=>Boolean(claim(p,"凝結力"))).join("").indexOf("falsetrue")===-1'));assert(html().includes('資料完整度不等於使用表現'))});
test('T2 fresh CP query retains baseline order and no winner',()=>{search('CP 值高的貓砂');assert.equal(state().sort,'default');assert.equal(state().priority,'');assert.deepEqual(ids(),Array.from({length:12},(_,i)=>'c'+(i+1)));assert(html().includes('無法聲稱哪一款 CP 值最高'));assert(html().includes('組合成本'))});
test('T2 manual comparison dynamic and price integrity',()=>{click('select:c3');click('select:c4');click('compare');assert(element('sheet').open);const h=element('sheet').innerHTML;assert(h.includes('價格待核對'));assert(h.includes('每公升'));assert(h.includes('每公斤'));assert(!h.includes('NaN'));assert(h.includes('沒有自動排名或勝出商品'));click('select:c4');assert.equal(state().selected.length,1);assert(!element('sheet').open)});
test('T3 brand assessment and price followup, no mismatched review excerpt',()=>{search('臭味滾貓砂好嗎');assert.deepEqual(ids(),['c7']);assert(html().includes('臭味滾使用評估'));assert(html().includes('情境追問'));parse('每包多少錢');assert.equal(state().brand,'臭味滾');assert(html().includes('每包'));assert(html().includes('NT$138'));click('open:c7');assert(html().includes('未引用該評論'));assert(!html().includes('底部會碎成粉末'));assert(html().includes('2,639'))});
test('T4 no result and restore by removing 100 limit',()=>{search('低粉塵貓砂');parse('預算100元以下');assert.equal(ids().length,0);assert(html().includes('情境追問'));assert.equal(state().max,'100');click('clarify:取消預算');assert(ids().length>0);assert.deepEqual(prefs(),['低粉塵']);assert.equal(state().max,'')});
test('T5 detail return restores scroll and comparison selections',()=>{search('貓砂');click('select:c1');ctx.scrollY=285;click('open:c2');assert.equal(state().view,'detail');history.back();assert.equal(state().view,'results');assert.equal(ctx.scrollY,285);assert.deepEqual(state().selected,['c1']);click('select:c2');click('compare');assert(element('sheet').open);assert(element('sheet').innerHTML.includes('差異與取捨'))});
test('explicit new search clears preferences/selected; append preserves',()=>{search('低粉塵貓砂');click('select:c1');parse('除臭');assert.deepEqual(state().selected,['c1']);search('貓砂');assert.deepEqual(prefs(),[]);assert.deepEqual(state().selected,[])});
test('query inference correct: negation, follow-up, new search',()=>{assert.equal(get('infer("不要低粉塵")'),'add');assert.equal(get('infer("每包多少錢")'),'add');assert.equal(get('infer("臭味滾貓砂好嗎")'),'new')});
test('one sparse candidate prompt can skip without constraints changing',()=>{search('臭味滾貓砂');assert(html().includes('情境追問'));click('dismiss:few');assert(!html().includes('情境追問'));assert.equal(state().brand,'臭味滾')});
test('speech unsupported fallback (simulated DOM)',()=>{search('貓砂');element('choices').hidden=true;click('voice');assert(element('speech-status').textContent.includes('不支援語音辨識'));assert.equal(state().q,'貓砂')});
test('speech permission rejection and editable transcript (mock browser API)',()=>{let r;window.SpeechRecognition=class{constructor(){r=this}start(){}stop(){}abort(){}};search('貓砂');element('choices').hidden=true;click('voice');r.onerror({error:'not-allowed'});assert(element('speech-status').textContent.includes('未取得麥克風權限'));r.onend();click('voice');r.onresult({results:[[{transcript:'低粉塵'}]]});assert.equal(element('query').value,'低粉塵');assert.equal(state().q,'貓砂');assert(element('speech-status').textContent.includes('修改文字'));r.onend();delete window.SpeechRecognition});
console.log(`\n${passed}/${results.length} passed`);if(passed!==results.length)process.exitCode=1;
