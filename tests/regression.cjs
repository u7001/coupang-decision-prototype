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
const submit=q=>{element('query').value=q;handlers.submit({target:{id:'search'},preventDefault(){}})};
const click=a=>handlers.click({target:{closest:()=>({dataset:{act:a}})},preventDefault(){}});
const prefs=()=>get('s.prefs').sort(), ids=()=>get('list().map(p=>p.id)'), state=()=>get('s'), html=()=>element('page').innerHTML;
let passed=0;const results=[];
function test(name,fn){try{fn();passed++;results.push([true,name]);console.log('PASS',name)}catch(e){results.push([false,name]);console.error('FAIL',name,e.stack)}}
test('ordinary search',()=>{submit('貓砂');assert.equal(ids().length,12);assert.equal(exec('recommend()'),false);assert(html().includes('篩選'));assert(!element('bar').innerHTML.includes('語音'))});
test('low dust only relevant five cards',()=>{submit('低粉塵貓砂');assert.deepEqual(ids(),['c1','c2','c7','c10','c12']);assert(!html().includes('各項皆有資料'));assert(html().includes('商品宣稱：'));assert(!html().includes('調整需求'));assert(html().includes('查看全部貓砂'))});
test('compound quality full and partial with evidence',()=>{submit('低粉塵、凝結力好的貓砂');assert.deepEqual(prefs(),['低粉塵','凝結力']);assert.equal(ids().length,8);assert(get('list().every(p=>coverage(p)>0)'));assert.deepEqual(get('list().map(coverage)'),get('list().map(coverage).sort((a,b)=>b-a)'))});
test('budget hard and unknown price excluded',()=>{submit('低粉塵、凝結力好的貓砂500元以下');assert(get('list().every(p=>p.price!=null&&p.price<=500&&coverage(p)>0)'));assert.deepEqual(ids(),['c10','c12','c4','c6','c11'])});
test('unscented only confirmed',()=>{submit('無香味的貓砂');assert.deepEqual(ids(),['c6','c9']);assert.equal(exec('matchGroup(products.c1)'),'unknown');assert.equal(exec('scent(products.c2)'),'mismatch')});
test('negative scent means unscented',()=>{submit('不要有香味的貓砂');assert.deepEqual(ids(),['c6','c9'])});
test('unknown no false recommendations',()=>{submit('貓砂要像某未知規格');assert.equal(ids().length,0);assert(html().includes('無法確認'));assert(html().includes('查看全部貓砂'))});
test('brand inquiry no additional pricing analysis',()=>{submit('臭味滾貓砂好嗎');assert.deepEqual(ids(),['c7']);assert(html().includes('尚無核實'));assert(!html().includes('價值與價格'));assert(!html().includes('每份價格'));assert(html().includes('NT$690'));assert(!html().includes('編輯搜尋'))});
test('complete brand price query',()=>{submit('臭味滾貓砂每包多少錢');assert.deepEqual(ids(),['c7']);assert(html().includes('NT$138'));assert(html().includes('NT$49.29'));assert(!html().includes('NT$690～NT$690'))});
test('price query resets previous brand',()=>{submit('每包多少錢');assert.equal(state().brand,'');assert.equal(ids().length,11);assert(html().includes('每包'))});
test('CP neutral order',()=>{submit('CP 值高的貓砂');assert.equal(state().sort,'default');assert.equal(ids().length,12);assert(html().includes('實際使用效果仍需核對'));assert(html().includes('NT$55.73/kg'))});
test('cheap sorting and unknown last',()=>{submit('便宜貓砂');assert.equal(ids()[0],'c11');assert.equal(ids().at(-1),'c2')});
test('kg/L separate and unit price',()=>{submit('每公斤多少錢');assert(html().includes('每公斤'));assert(html().includes('每公升'));assert(html().includes('NT$8.38/L'))});
test('material guide representatives',()=>{submit('貓砂種類差異');for(const k of ['豆腐砂','礦砂','混合砂','茶米砂','飼糧倉','三合一'])assert(html().includes(k))});
test('empty state no extra controls',()=>{submit('低粉塵貓砂100元以下');assert.equal(ids().length,0);assert(html().includes('沒有符合'));assert(html().includes('查看全部貓砂'));assert(!html().includes('移除預算限制'));submit('低粉塵貓砂500元以下');assert(ids().length>0)});
test('conflict no results and recover',()=>{submit('只要豆腐砂且一定要礦砂');assert.equal(ids().length,0);assert(state().conflict);assert(html().includes('衝突'));assert(html().includes('查看全部貓砂'));submit('礦砂');assert.equal(ids().length,4)});
test('explicit alternatives not conflict',()=>{submit('只看豆腐砂或礦砂');assert.equal(state().conflict,null);assert(get('list().every(p=>["豆腐砂","礦砂"].includes(p.type))'))});
test('rare candidate no redundant actions',()=>{submit('臭味滾貓砂好嗎');assert(html().includes('調整上方搜尋'));assert(!html().includes('情境追問'));assert(!html().includes('語音'))});
test('card promotion text and detail qualification',()=>{submit('貓砂');assert(html().includes('會員優惠券 14% 折扣'));click('open:c4');assert(html().includes('需符合優惠資格'));assert(html().includes('資料來源'))});
test('manual comparison table, dynamic fields and totals',()=>{submit('低粉塵貓砂');click('select:c1');click('select:c2');click('compare');const h=element('sheet').innerHTML;assert(element('sheet').open);assert(h.includes('comparison-table'));assert(h.includes('差異摘要'));assert(h.includes('低粉塵'));assert(h.includes('NT$535'));assert(h.includes('NT$42.62'));assert(!h.includes('NaN'));click('select:c1');assert.equal(state().selected.length,1);assert(!element('sheet').open)});
test('comparison kg and L separate',()=>{submit('貓砂');click('select:c1');click('select:c4');click('compare');const h=element('sheet').innerHTML;assert(h.includes('每公斤'));assert(h.includes('每公升'));assert(h.includes('重量與容量分開'));click('close');assert.equal(state().selected.length,2)});
test('new search clears selection, sort, filters',()=>{submit('低粉塵貓砂');click('select:c1');exec('s.sort="asc";s.max="800"');submit('凝結力好的貓砂');assert.deepEqual(state().selected,[]);assert.equal(state().sort,'default');assert.equal(state().max,'');assert.deepEqual(prefs(),['凝結力'])});
test('full list separate and back restores original recommendation',()=>{submit('低粉塵貓砂');click('select:c1');ctx.scrollY=235;click('all');assert.equal(ids().length,12);exec('s.sort="asc";update()');click('select:c4');history.back();assert.deepEqual(ids(),['c1','c2','c7','c10','c12']);assert.deepEqual(state().selected,['c1']);assert.equal(ctx.scrollY,235)});
test('detail return preserves state and position',()=>{submit('貓砂');exec('s.type="豆腐砂";s.sort="asc";s.view="all";update()');click('select:c1');ctx.scrollY=285;click('open:c2');history.back();assert.equal(state().view,'all');assert.equal(ctx.scrollY,285);assert.equal(state().type,'豆腐砂');assert.equal(state().sort,'asc');assert.deepEqual(state().selected,['c1'])});
test('detail evidence and old review not reused',()=>{submit('臭味滾貓砂好嗎');click('open:c7');assert(html().includes('資料來源'));assert(html().includes('使用者心得'));assert(html().includes('未引用該評論'));assert(!html().includes('底部會碎成粉末'));assert(html().includes('2,639'))});
test('negation and replacement complete query',()=>{submit('低粉塵、凝結力好的貓砂');submit('不要低粉塵，改成重視凝結力');assert.deepEqual(prefs(),['凝結力']);submit('低粉塵，凝結力改成除臭的貓砂');assert.deepEqual(prefs(),['低粉塵','除臭'])});
test('dataset integrity: original twelve SKU IDs, prices, specs and derived amounts preserved',()=>{assert.deepEqual(get('Object.values(products).map(p=>[p.id,p.price,p.unit,p.liter,p.bag,p.qty,p.spec])'),[['c1',535,55.73,null,133.75,'包','原味 · 2.4 kg × 4 包'],['c2',812,42.62,null,270.67,'包','綠茶清香 · 6.35 kg × 3 包'],['c3',null,null,null,null,'包','炭培烏龍 · 2.5 kg × 6 包'],['c4',201,null,8.38,50.25,'包','原味奶香 · 6 L × 4 包'],['c5',252,14,null,84,'袋','爽身粉細砂 · 10 L · 6 kg × 3 袋'],['c6',340,65.38,null,340,'桶','無香 · 5.2 kg × 1 桶'],['c7',690,49.29,null,138,'包','原味 · 1.5 mm · 7 L · 2.8 kg × 5 包'],['c8',411,null,10.28,82.2,'包','爽身粉香 · 8 L × 5 包'],['c9',546,13.65,null,273,'件','無香款 · 20 kg × 2 件'],['c10',294,46.3,null,294,'盒','清香味 · 6.35 kg × 1 盒'],['c11',119,null,23.8,119,'包','7 歲以上加齡臭強化除臭 · 5 L × 1 包'],['c12',491,20.46,null,40.92,'袋','綠茶 · 2 kg × 12 袋']])});

test('V0.7.3 equivalent upper bounds',()=>{
 for(const q of ['500元以下的貓砂','貓砂不能超過500元','貓砂預算最多500元','500元以內的貓砂','預算最多 NT$1,000 的貓砂']){
  submit(q);assert(ids().length>0);assert(get('list().every(p=>p.price!=null&&p.price<=Number(s.max))'));assert.equal(state().max,q.includes('1,000')?'1000':'500')
 }
});
test('V0.7.3 mixed needs and honest product wording',()=>{
 submit('低粉塵且不會沾黏貓腳');assert.equal(ids().length,5);assert(html().includes('黏腳請以商品詳細標示為準'));assert(html().includes('商品宣稱：'));assert(!html().includes('缺少相關資料'));
 submit('我想要低粉塵且可生物分解的貓砂');assert.equal(ids().length,5);assert(html().includes('生物分解'));
 submit('低粉塵又要有抗菌認證的貓砂');assert.equal(ids().length,0);
 submit('低粉塵且必須不黏腳');assert.equal(ids().length,0);
});
test('V0.7.3 accurate dynamic detail fields',()=>{
 submit('貓砂');click('open:c11');assert(!html().includes('<strong>香味</strong>'));assert(html().includes('7 歲以上加齡臭強化除臭'));history.back();
 click('open:c7');assert(html().includes('<strong>香味</strong>原味</div>'));history.back();
 click('open:c5');assert(html().includes('<strong>香味</strong>爽身粉</div>'));
});
test('V0.7.3 price summary escapes ampersand once',()=>{
 submit('ARM & HAMMER 每公斤多少錢');assert(html().includes('ARM &amp; HAMMER'));assert(!html().includes('&amp;amp;'));
});
test('V0.8.1 category browse and return',()=>{
 submit('貓砂');click('category:礦砂');assert.equal(state().view,'all');assert.equal(ids().length,4);assert(get('list().every(p=>p.type==="礦砂")'));click('open:c9');history.back();assert.equal(state().type,'礦砂');assert.equal(ids().length,4);
});
test('V0.8.1 product photo zoom',()=>{
 submit('貓砂');click('open:c1');click('zoom:c1');assert(element('sheet').open);assert(element('sheet').innerHTML.includes('photo-1.jpg'));click('close');assert.equal(state().view,'detail');
});
test('V0.8.2 compound needs remain visible',()=>{
 for(const [q,label] of [['低粉塵且適合幼貓','幼貓適用'],['低粉塵又要環保材質','環保材質']]){
  submit(q);assert.equal(ids().length,5);assert(html().includes(label));
 }
 submit('低粉塵且必須適合幼貓');assert.equal(ids().length,0);
});
test('V0.8.2 negation stays in its own clause',()=>{
 submit('低粉塵貓砂不要香味');assert.deepEqual(prefs(),['低粉塵','無香']);assert(get('list().every(p=>scent(p)==="match")'));
 submit('低粉塵且不要凝結力');assert.deepEqual(prefs(),['低粉塵']);assert.equal(ids().length,5);
});
test('V0.8.2 strict and inclusive boundaries',()=>{
 for(const q of ['貓砂低於340元','小於340元的貓砂','少於340元的貓砂']){
  submit(q);assert(get('list().every(p=>p.price<340)'));assert(!ids().includes('c6'));
 }
 for(const q of ['340元以下的貓砂','貓砂不高於340元']){
  submit(q);assert(ids().includes('c6'));
 }
});
test('V0.8.2 comparison scroll hint',()=>{
 submit('貓砂');for(const id of ['c1','c2','c4','c6'])click('select:'+id);click('compare');
 assert(element('sheet').innerHTML.includes('共 4 件商品'));assert(element('sheet').innerHTML.includes('左右滑動'));
});

test('V0.8.4 offer terms on home, ordinary and curated cards',()=>{
 for(const p of ['c2','c4','c11']){
  const promo=get('products.'+p+'.offer');assert(get('cardPrice(products.'+p+')').includes(promo));
 }
 submit('貓砂');assert(html().includes('會員 5% 折扣'));assert(html().includes('首購折扣價'));
 submit('低粉塵貓砂');assert(html().includes('會員 5% 折扣'));
 assert(!get('cardPrice(products.c1)').includes('會員'));
});
test('V0.8.4 price intent total retained and average highlighted',()=>{
 submit('貓砂');assert(!get('cardPrice(products.c1)').includes('NT$133.75'));
 submit('貓砂每包多少錢');let h=get('cardPrice(products.c1)');
 assert(h.includes('NT$535'));assert(h.includes('平均每包：NT$133.75 / 包'));assert(h.includes('intent-price'));assert(h.includes('NT$55.73/kg'));
 assert(h.indexOf('NT$535')<h.indexOf('NT$133.75'));assert(h.indexOf('NT$133.75')<h.indexOf('NT$55.73/kg'));
 submit('每公斤多少錢');assert(get('cardPrice(products.c1)').includes('intent-price">NT$55.73/kg'));assert(get('cardPrice(products.c4)').includes('NT$8.38/L'));
 submit('CP 值高的貓砂');assert(get('cardPrice(products.c1)').includes('intent-price">NT$55.73/kg'));assert.equal(state().sort,'default');
 submit('貓砂');assert(!get('cardPrice(products.c1)').includes('intent-price'));
});
test('V0.8.4 explicit evidence type, no fabricated review or quality ranking',()=>{
 submit('低粉塵、凝結力好的貓砂');assert(html().includes('商品宣稱：'));assert(!html().includes('個別使用心得：'));assert(html().includes('部分商品僅有其中一項資訊'));
 click('open:c2');assert(html().includes('尚無核對到此規格的個別心得'));assert(html().includes('尚未取得可確認對應此商品規格的個別評論'));
});
test('V0.8.4 conditional price and contextual quality tradeoff',()=>{
 submit('低粉塵、凝結力好的貓砂');click('select:c1');click('select:c2');click('compare');let h=element('sheet').innerHTML;
 for(const x of ['重視低粉塵、凝結力','重視單次支出','pidan NT$535較低','重視每公斤購入成本','doter NT$42.62/kg（會員 5% 折扣）較低','尚無完整可核對的同規格使用心得','未取得資格時的價格待確認','商品宣稱：'])assert(h.includes(x),x);
 assert(!h.includes('最推薦'));assert(h.indexOf('重視低粉塵、凝結力')<h.indexOf('重視單次支出'));assert(h.includes('會員 5% 折扣'));
});
test('V0.8.4 CP and bag priority, no unequal size inference',()=>{
 submit('CP 值高的貓砂');click('select:c1');click('select:c2');click('compare');let h=element('sheet').innerHTML;
 assert(h.indexOf('重視每公斤購入成本')<h.indexOf('重視單次支出'));assert(h.includes('實際使用成本仍需使用量與耐用資料'));
 submit('貓砂每包多少錢');click('select:c1');click('select:c2');click('compare');h=element('sheet').innerHTML;
 assert(h.includes('重視每包支出'));assert(h.includes('均價不等於相同重量或實際使用成本'));
});
test('V0.8.4 unknown and unlike units never become zero or cross-unit winners',()=>{
 submit('貓砂');click('select:c3');click('select:c4');click('select:c1');click('compare');const h=element('sheet').innerHTML;
 assert(h.includes('在有此價格資料的商品中'));assert(!h.includes('重視每公斤購入成本'));assert(!h.includes('重視每公升購入成本'));assert(!h.includes('NT$0'));assert(!h.includes('NaN'));
});
test('V0.8.4 ties do not select unique winner',()=>{
 const h=exec('tradeoff([{...products.c1,price:535,unit:55.73},{...products.c2,price:535,unit:55.73}])');
 assert(!h.includes('重視單次支出'));assert(!h.includes('重視每公斤購入成本'));
 const h2=exec('tradeoff([{...products.c1,price:535},{...products.c2,price:535},{...products.c7,price:690}])');
 assert(h2.includes('pidan NT$535、doter NT$535'));
});
test('V0.8.4 hotfix no WOW label across home, all cards, detail and comparison',()=>{
 exec('s=blank();render()');assert(!/\bWOW\b/i.test(html()));assert(html().includes('會員 5% 折扣'));
 submit('貓砂');assert(!/\bWOW\b/i.test(html()));assert(html().includes('會員優惠券 14% 折扣'));
 for(const id of ids()){click('open:'+id);assert(!/\bWOW\b/i.test(html()),id);history.back()}
 submit('低粉塵貓砂');assert(!/\bWOW\b/i.test(html()));
 click('select:c1');click('select:c2');click('compare');assert(!/\bWOW\b/i.test(element('sheet').innerHTML));assert(element('sheet').innerHTML.includes('會員 5% 折扣'));assert(element('sheet').innerHTML.includes('需符合優惠資格'));
 assert.equal(exec('offerLabel({member:true,offer:""})'),'會員優惠')
});
test('V0.8.4 hotfix one selected can be cleared, comparison remains disabled',()=>{
 submit('貓砂');click('select:c1');
 assert(!element('dock').hidden);assert(element('dock').innerHTML.includes('data-act="clearCompare"'));assert(/data-act="compare"[^>]*disabled/.test(element('dock').innerHTML));
 click('clearCompare');assert.deepEqual(state().selected,[]);assert(element('dock').hidden);assert(!html().includes('已加入比較'));
});
test('V0.8.4 hotfix clear all selected retains search, filters, sort and scroll',()=>{
 submit('貓砂');exec('s.filterTypes=["豆腐砂"];s.sort="asc";update()');
 click('select:c1');click('select:c2');click('select:c4');assert(element('dock').innerHTML.includes('比較已選的 3 件商品'));
 const before=state();ctx.scrollY=330;click('clearCompare');
 assert.deepEqual(state().selected,[]);assert(element('dock').hidden);assert(!html().includes('已加入比較'));assert.equal(ctx.scrollY,330);assert.equal(state().q,before.q);assert.equal(state().sort,before.sort);assert.deepEqual(state().filterTypes,before.filterTypes);
 click('select:c1');click('select:c2');click('compare');assert(element('sheet').open);assert(element('sheet').innerHTML.includes('差異摘要'));
});
test('V0.8.4 hotfix clear does not resurrect prior selection on same-session back',()=>{
 submit('低粉塵貓砂');click('select:c1');click('all');click('select:c2');click('clearCompare');assert.deepEqual(state().selected,[]);
 history.back();assert.deepEqual(state().selected,[]);assert(element('dock').hidden);assert(!html().includes('已加入比較'));
 click('select:c1');click('open:c2');history.back();assert.deepEqual(state().selected,['c1']);click('clearCompare');assert.deepEqual(state().selected,[]);
});
console.log(`\n${passed}/${results.length} passed`);if(passed!==results.length)process.exitCode=1;


