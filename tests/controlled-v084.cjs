const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{randomUUID,createHash}=require('node:crypto');
const root=path.resolve(__dirname,'../dist');
function session(){
 const handlers={},wh={},els={};
 function element(id){return els[id]??={id,hidden:id==='suggestions',innerHTML:'',textContent:'',value:'',open:false,isConnected:true,scrollTop:0,focus(){},blur(){},setAttribute(){},querySelectorAll(){return []},addEventListener(){},contains(){return true},showModal(){this.open=true},close(){this.open=false}}}
 const document={getElementById:element,title:'',addEventListener:(e,f)=>(handlers[e]??=[]).push(f)};
 const stack=[];let current=-1;
 const history={state:null,replaceState(s){this.state=JSON.parse(JSON.stringify(s));if(current>=0)stack[current]=this.state;else{stack.push(this.state);current=0}},pushState(s){this.state=JSON.parse(JSON.stringify(s));stack.splice(current+1);stack.push(this.state);current++},back(){if(current>0){this.state=stack[--current];wh.popstate({state:JSON.parse(JSON.stringify(this.state))})}}};
 const window={matchMedia:()=>({matches:false,addEventListener(){},removeEventListener(){}}),scrollTo:(x,y)=>{ctx.scrollY=y},addEventListener:(e,f)=>wh[e]=f};
 const ctx=vm.createContext({HTMLElement:class{},HTMLInputElement:class{},HTMLTextAreaElement:class{},console,document,window,history,scrollY:0,crypto:{randomUUID},FormData:class{},setTimeout,clearTimeout,TextEncoder,TextDecoder});
 const run=x=>vm.runInContext(x,ctx);
 for(const p of ['catalog.js','storefront-components.js','shop.js']){vm.runInContext(fs.readFileSync(path.join(root,p),'utf8'),ctx,{filename:p});if(p==='storefront-components.js')ctx.storefront=window.storefront}
 assert(run('Boolean(sf)'),'actual storefront bundle not active');
 const steps=[];
 const page=()=>element('page').innerHTML, dock=()=>element('dock').innerHTML, modal=()=>element('sheet').open?element('sheet').innerHTML:'';
 function submit(q){assert(element('bar').innerHTML.includes('id="search"'));element('query').value=q;handlers.submit.forEach(f=>f({target:{id:'search'},preventDefault(){}}));steps.push('搜尋：'+q)}
 function click(a){const h=modal()||page()+dock()+element('bar').innerHTML;assert(h.includes('data-act="'+a+'"'),'action not present: '+a);handlers.click.forEach(f=>f({target:{closest:sel=>sel==='[data-act]'?{dataset:{act:a}}:null},preventDefault(){}}));steps.push(a)}
 const card=id=>{const match=page().match(new RegExp('<article class="prod" data-act="open:'+id+'">[\\s\\S]*?</article>'));assert(match,'card not found '+id);return match[0]};
 return {submit,click,page,modal,card,steps,ids:()=>JSON.parse(run('JSON.stringify(list().map(p=>p.id))')),compare(){click('select:c1');click('select:c2');click('compare');assert(modal().includes('comparison-table'));return modal()}};
}
const results=[];
const plain=h=>h.replace(/<svg[\s\S]*?<\/svg>/g,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
const includes=(h,parts)=>parts.forEach(p=>assert(h.includes(p),'missing '+p));
const quality=['豆腐渣配方主打減少粉塵','遇水迅速結團','低粉塵配方','1.37 mm 細粒主打快速包覆'];
const prices=['NT$133.75','NT$270.67'], comparison=['NT$535','NT$812','NT$55.73','NT$42.62','需符合資格','差異摘要',...prices,...quality];
for(const t of [1,2,3,4])for(const mode of ['A','B']){
 const s=session(), q=mode==='A'?'貓砂':({1:'低粉塵、凝結力好的貓砂',2:'貓砂每包多少錢',3:'低粉塵、凝結力好的貓砂',4:'CP 值高的貓砂'})[t];
 s.submit(q);
 const early=[s.card('c1'),s.card('c2')].join('\n'), eligible=early.includes('需符合資格')||early.includes('會員');
 const startIds=s.ids(), earlyQuality=quality.every(x=>early.includes(x)), earlyPrices=prices.every(x=>early.includes(x));
 // Goal 1: identify two candidates with relevant product claims, not verified performance.
 // Goal 2: find each bag cost, and additionally check conditional-price eligibility.
 // Goal 3: open full comparison; Goal 4: select lower initial price with quality claims, explicitly acknowledging tradeoff.
 let evidence, rawSteps;
 if(t===1){if(mode==='B'){includes(early,[...quality,'商品宣稱：']);evidence=early;}else{assert(!earlyQuality);evidence=s.compare();includes(evidence,quality);}rawSteps=s.steps.length}
 if(t===2){if(mode==='B'){includes(early,[...prices,'會員 5% 折扣']);rawSteps=s.steps.length;evidence=early;assert(eligible);}else{assert(!earlyPrices);evidence=s.compare();includes(evidence,[...prices,'需符合資格','會員 5% 折扣']);rawSteps=s.steps.length;}}
 if(t===3||t===4){evidence=s.compare();includes(evidence,comparison);rawSteps=s.steps.length;if(t===4)includes(evidence,['重視單次支出','pidan NT$535較低','重視每公斤購入成本','doter NT$42.62/kg（會員 5% 折扣）較低','未取得資格時的價格待確認','尚無完整可核對的同規格使用心得']);}
 const entry={task:t,mode,query:q,resultCount:startIds.length,candidates:startIds.slice(0,2),earlyQuality,earlyPrices,earlyEligibility:eligible,rawSteps,qualifiedSteps:s.steps.length,steps:s.steps,detailVisits:0,manualCalculations:0,externalChecks:0,output:plain(evidence),cardOutput:plain(early)};
 results.push(entry);console.log(JSON.stringify(entry,null,2));
}
const extra=session();extra.submit('貓砂');extra.click('open:c1');includes(extra.page(),['商品宣稱','尚未取得可確認對應此商品規格的個別評論']);const review1=plain(extra.page());extra.click('back');extra.click('open:c2');includes(extra.page(),['商品宣稱','尚未取得可確認對應此商品規格的個別評論','需符合優惠資格']);const review2=plain(extra.page());console.log('Supplemental detail check PASS (both SKUs unverified usage evidence; doter offer conditional)');
const clear=session();clear.submit('低粉塵貓砂');clear.click('select:c1');clear.click('select:c2');assert(clear.page().includes('已加入比較'));clear.click('clearCompare');assert(!clear.page().includes('已加入比較'));clear.click('select:c1');clear.click('select:c2');clear.click('compare');assert(clear.modal().includes('comparison-table'));assert(!/\bWOW\b/i.test(clear.modal()));console.log('Supplemental clear comparison check PASS (actual component bundle)');
const hashes=Object.fromEntries(['catalog.js','shop.js','storefront-components.js','index.html'].map(f=>[f,createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex')]));
console.log(JSON.stringify({method:'Node VM + minimal DOM doubles; actual source/bundle; fixed c1/c2; no browser or human test',hashes,results,supplemental:{review1,review2,steps:extra.steps}},null,2));
console.log('PASS 8/8 planned scenario executions (not human task completion).');
