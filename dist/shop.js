const bar=el('bar'),page=el('page'),dock=el('dock'),sheet=el('sheet')
const brands={}
const sortNames={default:'預設順序',asc:'價格低到高',desc:'價格高到低'}
const units={price:'總價',bag:'每包／份',unit:'每公斤／L'}
const topics={'低粉塵':/粉塵|粉尘/,'凝結力':/凝結|凝结|結團/,'除臭':/除臭|臭味(?!滾|滚)/,'無香':/無香|无香|不加香|不含香|沒有香味|不要(?:有)?香味/}
for(const p of additions)brands[p.id]=p.brand
const blank=()=>({session:crypto.randomUUID(),priority:'',view:'home',q:'',brand:'',type:'',max:'',maxExclusive:false,min:'',filterBrands:[],filterTypes:[],minStars:'',sort:'default',prefs:[],conflict:null,dismissed:'',value:false,advice:false,priceIntent:false,priceSearch:false,metric:'price',showUnits:false,selected:[],notice:'',learn:false,unknown:false,unresolved:[],y:0})
let s=history.state?{...blank(),...history.state}:blank()
// An explicit clear invalidates older comparison snapshots in the same search session.
const compareClearVersions=new Map(s.compareClearVersion?[[s.session,s.compareClearVersion]]:[])
history.scrollRestoration='manual'
// Retry the same local product photograph if a request was interrupted during preview startup.
document.addEventListener('error',event=>{
 const image=event.target
 if(image.tagName!=='IMG'||!image.getAttribute('src')?.startsWith('assets/photo-'))return
 const attempts=Number(image.dataset.retries||0)
 if(attempts>=2)return
 image.dataset.retries=String(attempts+1)
 const source=image.getAttribute('src').split('?')[0]
 setTimeout(()=>{if(image.isConnected)image.src=source+'?retry='+Date.now()},400*(attempts+1))
},true)
const sf=typeof storefront==='undefined'?null:storefront
function control(text,props={}){
 if(sf)return sf.button(text,props)
 const attributes=Object.entries(props).filter(([k,v])=>!['prefix','suffix','variant','size','className'].includes(k)&&v!==false&&v!=null).map(([k,v])=>v===true?k:k+'="'+esc(v)+'"').join(' ')
 return '<button class="'+esc(props.className||'')+'" '+attributes+'>'+esc(text)+'</button>'
}
function btn(a,t,c='small'){
 const props={type:'button','data-act':a,className:'sf-control '+c,variant:c==='ghost'||c==='back'?'tertiary':'secondary',size:'base'}
 if(a==='back'){props.prefix='back';props['aria-label']=t==='←'?'返回':t}
 if(a==='filter')props.prefix='filter'
 if(a==='close')props.prefix='close'
 if(a.startsWith('open:'))props.suffix='next'
 if(c==='chip'&&sf)return sf.button(t,{'data-act':a,type:'button',className:'sf-chip',variant:'secondary',size:'sm'})
 return control(a==='back'&&t==='←'&&sf?'':sf&&a.startsWith('open:')?t.replace(/\s*›$/,''):t,props)
}
const iconMark=name=>sf?sf.icon(name):''
const source='<p class="source-footer">V0.8.4 · 酷澎商品資料，價格與評價非即時。</p>'
function recommend(){return Boolean(s.view!=='all'&&!s.learn&&(s.unknown||s.conflict||s.prefs.length>0||s.value||s.advice||s.showUnits||s.priceSearch||s.priceIntent||s.brand||s.type||s.types))}
// Coverage is a count of available relevant evidence, NOT a quality score.
function fragrance(p){
 const label=(p.flavor||'').split(' · ')[0]
 return /^(原味|綠茶清香|炭培烏龍|原味奶香|爽身粉細砂|無香|爽身粉香|無香款|清香味|綠茶)$/.test(label)?label.replace('爽身粉細砂','爽身粉'):''
}
function scent(p){
 // Existing SKU flavor labels only: no inference that 原味 or an ingredient name is unscented.
 const f=fragrance(p)
 return /無香|无香|無香精/.test(f)?'match':/清香|奶香|爽身粉|香味/.test(f)?'mismatch':'unknown'
}
function evidenceState(p,k){return k==='無香'?scent(p):claim(p,k)||experience(p,k)?'match':'unknown'}
function coverage(p){return s.prefs.filter(k=>evidenceState(p,k)==='match').length}
function matchGroup(p){const states=s.prefs.map(k=>evidenceState(p,k));return states.includes('mismatch')?'mismatch':states.every(x=>x==='match')?'match':'unknown'}
const groupLabels={match:'符合需求（有標示或證據）',unknown:'待確認（部分或未知）',mismatch:'不符合需求'}
function evidenceGroup(p){return groupLabels[matchGroup(p)]}
const groupOrder={match:0,unknown:1,mismatch:2}
function moneySpan(lo,hi){return lo===hi?money(lo):money(lo)+'～'+money(hi)}
function scopeName(){return [s.brand,s.type,s.max!==''?money(+s.max)+(s.maxExclusive?' 未滿':' 以下'):''].filter(Boolean).join('・')||'貓砂'}
function summaryContent(items){
 if(s.conflict)return '<p role="status">'+esc(s.conflict.text.split('。')[0])+'。請調整上方搜尋條件。</p>'
 if(s.unknown){const known=prefKeys(s.q);return '<p role="status">'+(known.length?'已理解'+esc(known.join('、'))+'需求，但':'目前')+'無法確認這項需求，請調整上方搜尋條件。</p>'}
 if(!items.length)return '<p role="status">目前沒有符合'+esc(scopeName())+'及已知需求的商品，請調整上方搜尋條件。</p>'
 if(s.advice&&s.brand){
  const keys=Object.keys(topics).filter(k=>items.some(p=>claim(p,k)||experience(p,k)))
  return '<p role="status">'+esc(s.brand)+'目前找到 '+items.length+' 款商品。'+(keys.length?'商品說明涵蓋'+esc(keys.join('、'))+'。':'')+'尚無核實的同規格使用心得。'+(s.showUnits?' '+esc(quote(items)):'')+(items.length===1?' 如需其他選擇，可調整上方搜尋。':'')+'</p>'
 }
 if(s.value)return '<p role="status">已整理 '+items.length+' 款商品的規格、價格與相關特性，供你比較成本及使用需求；實際使用效果仍需核對。</p>'
 if(s.unresolved.length)return '<p role="status">先依'+esc(s.prefs.join('、'))+'相關商品說明整理 '+items.length+' 款。'+esc(s.unresolved.join('、'))+'請以商品詳細標示為準，也可調整上方搜尋。</p>'
 if(s.prefs.length)return '<p role="status">根據你的需求，我們找到 '+items.length+' 款具有'+esc(s.prefs.join('、'))+'相關資訊的貓砂。'+(items.some(p=>coverage(p)<s.prefs.length)?' 部分商品僅有其中一項資訊。':'')+(s.showUnits?' '+esc(quote(items)):'')+(items.length===1?' 如需其他選擇，可調整上方搜尋。':'')+'</p>'
 if(s.priceIntent||s.priceSearch||s.showUnits)return '<p role="status">找到 '+items.length+' 款相關商品。'+esc(quote(items)||'依已知總價與規格整理。')+(items.length===1?' 如需其他選擇，可調整上方搜尋。':'')+'</p>'
 return '<p role="status">根據你的搜尋，找到 '+items.length+' 款相關貓砂。</p>'
}
function intro(items){
 if(s.learn)return '<div class="headrow"><h1>貓砂種類差異</h1>'+allLink()+'</div>'
 if(!recommend())return '<div class="headrow"><h1>'+ (s.brand||s.type||s.max!==''?'搜尋結果':'全部貓砂')+'</h1>'+ (s.brand||s.type||s.max!==''?allLink():'')+'</div>'
 return '<div class="intro"><div class="headrow"><h1>為你挑選</h1>'+allLink()+'</div><div class="decision-overview" aria-label="決策摘要"><span class="ai-mark">'+iconMark('sparkles')+'<span>AI 選購助手</span></span>'+summaryContent(items)+'</div></div>'
}
function allLink(){return `<a href="#all" data-act="all" class="see">查看全部貓砂 ›</a>`}
function criteria(){return JSON.stringify([s.brand,s.type,s.max,s.maxExclusive,s.prefs])}

function catalogMatch(p,filters){
 return (!filters.filterBrands?.length||filters.filterBrands.includes(brands[p.id]))&&(!filters.filterTypes?.length||filters.filterTypes.includes(p.type))&&(!filters.min||p.price!=null&&p.price>=Number(filters.min))&&(!filters.max||p.price!=null&&(filters.maxExclusive?p.price<Number(filters.max):p.price<=Number(filters.max)))&&(!filters.minStars||p.stars!=null&&p.stars>=Number(filters.minStars))
}
function list(){
 const items=Object.values(products).filter(p=>!s.unknown&&!s.conflict&&catalogMatch(p,s)&&(!s.brand||(s.brand==='輕植系'?p.name.includes('輕植系'):brands[p.id]===s.brand))&&(!s.type||s.type===p.type)&&(!s.types||s.types.includes(p.type))&&(s.max===''||p.price!=null&&(s.maxExclusive?p.price<Number(s.max):p.price<=Number(s.max))))
 if(s.sort!=='default')items.sort((a,b)=>(s.prefs.length?groupOrder[matchGroup(a)]-groupOrder[matchGroup(b)]:0)||(a.price==null?Number(b.price!=null):b.price==null?-1:(a.price-b.price)*(s.sort==='asc'?1:-1)||a.rank-b.rank))
 else if(recommend()&&s.prefs.length)items.sort((a,b)=>{
   // Only an explicitly requested priority may alter the ordering of evidence.
   const priority=s.prefs.includes(s.priority)?Number(Boolean(claim(b,s.priority)||experience(b,s.priority)))-Number(Boolean(claim(a,s.priority)||experience(a,s.priority))):0
   return priority||groupOrder[matchGroup(a)]-groupOrder[matchGroup(b)]||coverage(b)-coverage(a)||a.rank-b.rank
 })
 if(recommend()&&s.prefs.length)return items.filter(p=>matchGroup(p)!=='mismatch'&&coverage(p)>0&&(!s.prefs.includes('無香')||scent(p)==='match'))
 if(recommend()&&!s.value&&!s.advice&&!s.brand&&(s.priceIntent||s.showUnits))return items.filter(p=>p.price!=null)
 // CP value alone never imposes a price or quality ranking.
 return items
}
function save(){history.replaceState(s,'')}
function go(next,url){
 s.y=scrollY;save();if(next.session===s.session&&s.compareClearVersion)next.compareClearVersion=s.compareClearVersion;s={...next,y:0};history.pushState(s,'',url);render()
}
function update(){s.y=0;save();render()}
const topicMatch=(q,k)=>k==='無香'?topics[k].test(q):k==='低粉塵'?/粉塵|粉尘|揚塵|粉末|灰塵|飛粉/.test(q):k==='凝結力'?/凝結|凝结|結團|散開|散掉|不結塊|結塊/.test(q):/除臭|臭味(?![滾滚])|異味|好臭|尿味|很臭|太臭|消臭/.test(q)
const prefKeys=q=>Object.keys(topics).filter(k=>topicMatch(q,k))
function parse(q){
 // A clarification is transactional: asking a question must not mutate any other active constraints.
 const original=s;s={...s,prefs:[...s.prefs],selected:[...s.selected]}
 const valid=parseDraft(q)
 if(!valid){s=original;return false}
 if(s.conflict){s={...original,conflict:s.conflict,dismissed:''};return true}
 s.unknown=false
 return true
}
function parseDraft(q){
 q=q.normalize('NFKC').replace(/(\d),(?=\d{3}(?:\D|$))/g,'$1')
 const additionalNeeds=[['抗菌認證',/抗菌認證|抗菌认证|抗菌率/,true],['黏腳',/不(?:會)?(?:沾黏|沾粘|黏|粘|沾)(?:貓|猫)?腳|不帶砂|不沾底/,false],['生物分解',/生物分解|生物降解/,false],['幼貓適用',/幼貓|幼猫|小貓|小猫/,false],['環保材質',/環保|环保|永續|永续|可回收/,false]]
 const unresolved=additionalNeeds.filter(([,re])=>re.test(q))
 if(unresolved.length&&(!prefKeys(q).length||unresolved.some(([,re,hard])=>hard)||/必須|一定要|不得|必要條件|非.*不可/.test(q)))return false
 s.unresolved=unresolved.map(([label])=>label)
 if(/飼料|饲料|罐頭|罐头|藍鑽|凱優|汪喵星球|木屑砂/.test(q))return false
 const brand=/輕植系|植系/.test(q)&&!/doter|plant/i.test(q)?'輕植系':/鐵鎚|鐵槌|arm.*hammer/i.test(q)?'ARM & HAMMER':/lion|獅王/i.test(q)?'獅王':/feed storehouse|飼糧倉/i.test(q)?'飼糧倉':/kaojing/i.test(q)?'高精寵物':/odout|臭味滚/i.test(q)?'臭味滾':Object.values(brands).find(b=>q.toLowerCase().replace(/\s/g,'').includes(b.toLowerCase().replace(/\s/g,'')))||''
 const caps=[...q.matchAll(/(?:預算|预算)?\s*(?:不能超過|不能超过|不得超過|不可以超過|不超過|不超过|不高於|最多|上限|低於|低于|小於|小于|少於|少于|未滿|預算|预算)\s*(?:NT\$|NTD|新台幣|台幣|\$)?\s*(\d+(?:\.\d+)?)/gi),...q.matchAll(/(\d+(?:\.\d+)?)\s*元?\s*(?:以下|以內|以内)/g)]
 const budget=caps.length?[null,Math.min(...caps.map(m=>Number(m[1])))]:null
 const exclusive=budget&&[...q.matchAll(/(?:低於|低于|小於|小于|少於|少于|未滿)\s*(?:NT\$|NTD|新台幣|台幣|\$)?\s*(\d+(?:\.\d+)?)/gi)].some(m=>Number(m[1])===budget[1])
 const lower=q.match(/(?:至少|最低|(?<!不)高於)\s*[$＄]?\s*(\d+)/)||q.match(/(\d+)\s*元?\s*以上/)
 const learn=/種類|材質差異|材質比較|矿砂.*豆腐|礦砂.*豆腐|豆腐.*[礦矿]砂/.test(q)&&!/只看|只要|不要|改成|換成|或者|或|且|一定要/.test(q)
 const types=[['茶米砂',/茶米砂|茶葉砂/],['混合砂',/混合|三合一/],['豆腐砂',/豆腐/],['礦砂',/[礦矿]砂|球砂/]].filter(([,re])=>re.test(q)).map(([k])=>k)
 const type=learn?'':types[0]||''
 const clear=/不用管價格|不限價格|取消預算|不限預算|移除預算|不限制價格|不要預算|不在意價格/.test(q)
 const clearPrefs=/清除品質偏好|不限品質|不考慮品質/.test(q)
 const clearType=/不限材質|所有材質|移除材質|取消材質/.test(q),clearBrand=/不限品牌|所有品牌|移除品牌|取消品牌/.test(q)
 const cp=/cp\s*值|性價比/i.test(q), advice=/推薦|好嗎|怎麼選|哪款好|使用心得|評價/.test(q)
 // An explicit CP value query alone must remain neutral.
 const sort=/高到低|貴.*便宜|降序/.test(q)?'desc':/低到高|便宜|升序|低價|價格優先/.test(q)&&(!cp||/價格優先|低到高/.test(q))?'asc':/綜合排序|取消排序/.test(q)?'default':''
 const metric=/每份|每包|單包|一包/.test(q)?'bag':/每公斤|每kg|單位價/i.test(q)?'unit':/總價|多少錢|價格|价格/.test(q)?'price':''
 const pref=prefKeys(q)
 if(!pref.length&&!brand&&!budget&&!lower&&!learn&&!type&&!cp&&!advice&&!sort&&!metric&&!clear&&!clearPrefs&&!clearType&&!clearBrand&&!/^(?:想找|找|我要|我想要|想要|看|搜尋)?\s*(?:貓砂|猫砂)\s*$/.test(q))return false
 if(!(pref.length||brand||budget||lower||learn||type||clear||clearPrefs||clearType||clearBrand||sort||metric||cp||advice||/貓砂|猫砂/.test(q)))return false
 // Do not turn a contradictory instruction into a silently changed hard limit.
 if((types.length>1&&!learn&&!/改成|換成|或者|或/.test(q))||(lower&&budget&&+lower[1]>+budget[1])){
   s.conflict={kind:'limits',text:'你指定的材質或價格範圍互相衝突，請選擇要保留的單一限制。目前不套用矛盾限制。',options:types.map(t=>'只看'+t).concat(budget?['預算 '+budget[1]+' 元以下']:[])};s.dismissed='';return true
 }
 if(types.length>1&&/或者|或/.test(q)&&!learn)s.types=types
 if(/自動貓砂盆|自動砂盆|孕婦|幼貓專用|抗菌率|無塵率|未知規格|可食用|可沖馬桶/.test(q))return false
 if(lower){s.conflict={kind:'price',text:'此原型只支援總價上限；請直接設定上限或清除預算。目前不套用矛盾限制。',options:['取消預算','500 元以下']};s.dismissed='';return true}
 s.conflict=null;s.dismissed=''
 if(clearBrand)s.brand='';else if(brand){
   if(/(?:不要|移除|取消|不看)\s*(?:臭味滾|臭味滚|pidan|doter|貓砂王|獅王|飼糧倉|高精寵物|鐵鎚)/i.test(q)){
     if(s.brand===brand)s.brand='';else{s.conflict={kind:'brand',text:'此原型支援指定品牌，不會以排除指定品牌的要求反向套用品牌限制。可選擇不限品牌或指定其他品牌。',options:['不限品牌']};return true}
   }else s.brand=brand
 }
 if(clearType)s.type='';else if(type){
   if(/(?:不要|移除|取消|不看)\s*(?:豆腐砂|礦砂|混合砂|茶米砂)/.test(q)){
      if(s.type===type)s.type='';else{s.conflict={kind:'type',text:'此原型支援指定材質，不會將排除材質反向當成指定材質。請選擇想看的材質。',options:['不限材質',...['豆腐砂','礦砂','混合砂','茶米砂'].filter(x=>x!==type).map(x=>'只看'+x)]};return true}
   }else s.type=s.types?'':/改成|換成/.test(q)?prefKeys(q).length?type:types.at(-1):type
 }
 if(advice)s.advice=true
 if(cp)s.value=true
 if(budget){s.max=String(Number(budget[1]));s.maxExclusive=Boolean(exclusive);s.priceSearch=true}
 if(sort){s.sort=sort;s.priceIntent=sort==='asc';s.priority=''}
 if(metric&&!clear){s.metric=metric;s.showUnits=true}
 if(clear){s.max='';s.maxExclusive=false;s.priceSearch=false;s.priceIntent=false;s.sort='default';if(s.priority==='總價')s.priority=''}
 s.learn=learn
 if(clearPrefs)s.prefs=[]
 // Parse clauses separately. A negative clause must not negate a subsequent positive clause.
 const clauses=q.split(/[，,、。；;]|但是|但|而是|而且|並且|還要|又要|且|以及/).map(x=>x.trim()).filter(Boolean)
 const requested=new Map()
 const mark=(k,add)=>{
   if(requested.has(k)&&requested.get(k)!==add){
     s.conflict={kind:'quality',text:'你同時提出要與不要「'+k+'」，請確認；目前不套用矛盾限制。',options:[k+'貓砂','貓砂']};return false
   }
   requested.set(k,add);return true
 }
 for(const c of clauses){
   const replaceMatch=c.match(/(.*?)(?:改成|換成)(.*)/)
   if(replaceMatch){
     const before=prefKeys(replaceMatch[1]),after=prefKeys(replaceMatch[2])
     if(after.length){
       if(before.length){for(const k of before)if(!after.includes(k)&&!mark(k,false))return true}
       else if(s.prefs.length===1){if(!after.includes(s.prefs[0])&&!mark(s.prefs[0],false))return true}
       else if(s.prefs.length>1){s.conflict={kind:'replace',text:'你想將哪一項品質需求改成「'+after.join('、')+'」？請輸入完整需求。',options:s.prefs.map(k=>'把'+k+'改成'+after.join('、'))};return true}
       for(const k of after)if(!mark(k,true))return true
       continue
     }
   }
   // Match removal only in the current clause. "不結塊" is a product pain point, not a cancellation.
   for(const segment of c.split(/(?=移除|取消|不必|不需要|不用考慮|不在意|不用管|不要|不要求)/)){
   const remove=/移除|取消|不必|不需要|不用考慮|不在意|不用管|不要|不要求/ .test(segment)
   for(const k of prefKeys(segment))if(!mark(k,k==='無香'&&/不要香味|不要有香味/.test(segment)?true:!remove))return true
   }
 }
 for(const [k,add] of requested){if(add&&!s.prefs.includes(k))s.prefs.push(k);else if(!add)s.prefs=s.prefs.filter(x=>x!==k)}
 // Clear explicit priority when the corresponding preference was removed.
 if(s.priority&&!s.prefs.includes(s.priority)&&s.priority!=='總價')s.priority=''
 const priorityClause=clauses.find(c=>/最在意|優先|最重要/.test(c)&&prefKeys(c).length===1)
 if(priorityClause&&s.prefs.includes(prefKeys(priorityClause)[0])){s.priority=prefKeys(priorityClause)[0];s.sort='default';s.priceIntent=false}
 if(/取消.*優先|都重要|不分優先/.test(q))s.priority=''
 s.notice=clear?'已取消預算限制與價格排序。':sort?'已切換為'+sortNames[sort]+'。':''
 return true
}
function search(q){
 const prev=s
 s={...blank(),view:'results',q}
 s.unknown=!parse(q);s.original=criteria()
 const next=s;s=prev
 go(next,'#results')
}
const searchExamples=['貓砂','低粉塵、凝結力好的貓砂','貓砂盆的尿味很重','低粉塵貓砂','臭味滾','豆腐砂','500 元以下的貓砂','混合砂','貓砂王','貓砂種類差異']
function searchForm(q=''){
 const props={type:'search',id:'query','aria-label':'搜尋商品',placeholder:'輸入商品需求，例如低粉塵',defaultValue:q,required:true,prefix:'search',wrapperClassName:'sf-search-field',autoComplete:'off'}
 const field=sf?sf.input(props):'<label class="inputbox"><input type="search" id="query" aria-label="搜尋商品" placeholder="輸入商品需求，例如低粉塵" value="'+esc(q)+'" required></label>'
 const suggestions='<div id="suggestions" class="search-suggestions" hidden><div class="headrow"><h2>搜尋建議</h2>'+control('關閉',{type:'button','data-act':'hideSuggestions',variant:'tertiary',prefix:'close',className:'suggestion-close'})+'</div><div class="suggestion-list">'+searchExamples.map(q=>control(q,{type:'button','data-act':'search:'+q,variant:'tertiary',prefix:'search',className:'suggestion-item'})).join('')+'</div></div>'
 return '<div class="search-region"><form id="search" class="searchform">'+field+control('搜尋',{type:'submit',className:'sf-search-submit',variant:'primary',size:'lg'})+'</form>'+suggestions+'</div>'
}
function browseCard(p){
 return '<a class="home-product" href="#product/'+p.id+'" data-act="open:'+p.id+'">'+picture(p)+'<h3>'+esc(p.name)+'</h3><div class="unit">'+esc(p.spec)+'</div>'+cardPrice(p)+ratingLine(p)+'</a>'
}
function home(){
 const categories=[['豆腐砂','c1'],['礦砂','c9'],['混合砂','c6'],['茶米砂','c3']]
 const items=Object.values(products)
 const popular=items.slice(0,4)
 const offers=items.filter(p=>p.offer&&p.price!=null).slice(0,4)
 bar.innerHTML='<div class="home-header"><div class="head"><div class="brand"><span class="mark">'+iconMark('package')+'</span>貓砂選購助手</div><span class="version">V0.8.4</span></div>'+searchForm()+'</div>'
 const catNav='<nav class="categories" aria-label="商品分類">'+categories.map(([type,id])=>'<button type="button" class="category-item" data-act="category:'+type+'"><span class="category-photo">'+picture(products[id])+'</span><span>'+type+'</span></button>').join('')+'</nav>'
 const banner='<section class="hero-banner"><div class="hero-copy"><p class="hero-eyebrow">貓砂選購指南</p><h1>找到適合你家貓咪的貓砂</h1><p>比較粉塵、凝結力與除臭特性</p>'+control('探索全部貓砂',{type:'button','data-act':'all',variant:'secondary',suffix:'next',className:'hero-cta'})+'</div><div class="hero-products" aria-hidden="true"><img src="assets/photo-2.jpg" alt=""><img src="assets/photo-6.jpg" alt=""></div></section>'
 const section=(title,products,css='')=>'<section class="panel home-browse '+css+'"><div class="headrow"><h2>'+title+'</h2>'+allLink()+'</div><div class="home-products">'+products.map(browseCard).join('')+'</div></section>'
 page.innerHTML='<div class="layout home-layout">'+catNav+banner+section('熱門商品',popular)+section('優惠商品',offers,'sale-section')+source+'</div>'
}

const opt=(map,value)=>Object.entries(map).map(([k,v])=>`<option value="${k}" ${value===k?'selected':''}>${v}</option>`).join('')
function chips(){
 const fields={brand:s.brand,type:s.type,max:s.max!==''?money(+s.max)+(s.maxExclusive?' 未滿':' 以下'):''}
 return Object.entries(fields).filter(([,v])=>v).map(([k,v])=>btn('remove:'+k,v+' ×','chip')).join('')+s.prefs.map(k=>btn('pref:'+k,k+' ×','chip')).join('')
}
const productImages = {
  "1": "photo-1.jpg",
  "2": "photo-2.jpg",
  "3": "photo-3.png",
  "4": "photo-4.jpg",
  "5": "photo-5.png",
  "6": "photo-6.jpg",
  "7": "photo-7.png",
  "8": "photo-8.png",
  "9": "photo-9.jpg",
  "10": "photo-10.png",
  "11": "photo-11.jpg",
  "12": "photo-12.png"
}
function picture(p,large=false){
 return `<div class="product-photo${large?" big":""}"><img alt="${esc(p.name)}" src="assets/${productImages[p.rank]}"></div>`
}


function offerLabel(p){return (p.offer||'').replace(/\bWOW\b\s*/gi,'').trim()||(p.member?'會員優惠':'')}
function cardPrice(p,full=false){
 const unit=p.unit!=null?money(p.unit)+'/kg':p.liter!=null?money(p.liter)+'/L':''
 const offer=offerLabel(p),bagFocus=s.showUnits&&s.metric==='bag',unitFocus=s.showUnits&&s.metric==='unit'||s.value
 const extra=(full||bagFocus)&&p.bag!=null?'<div class="unit'+(bagFocus?' intent-price':'')+'">'+(bagFocus?'平均每'+esc(p.qty)+'：':'')+money(p.bag)+' / '+esc(p.qty)+'</div>':bagFocus?'<div class="unit">每份價格待核對</div>':''
 const unitLine=unit?'<span class="unit'+(unitFocus&&!bagFocus?' intent-price':'')+'">'+unit+'</span>':unitFocus?'<span class="unit">單位價格待核對</span>':''
 return '<div class="pair"><strong class="price'+(offer?' sale-price':'')+'">'+(p.price==null?'價格待核對':money(p.price))+'</strong>'+(!bagFocus?unitLine:'')+'</div>'+(offer?'<span class="tag warn">'+esc(offer)+'</span>':'')+extra+(bagFocus&&unit?'<div class="unit">'+unit+'</div>':'')
}
function price(p){return cardPrice(p,true)}
function focusKeys(all=false){
 const keys=all||!s.prefs.length?[...new Set([...s.prefs,'低粉塵','凝結力','除臭'])]:[...s.prefs]
 return keys.sort((a,b)=>Number(b===s.priority)-Number(a===s.priority))
}
// All 12 product snapshots lack an independently matched individual review.
// The prior 3,139-count ODOUT screenshot is not verified for the current SKU.
function experience(p,k){return p.verifiedReviews===true?p.notes?.[k]:null}
function claim(p,k){return k==='無香'&&scent(p)==='match'?'規格標示：'+fragrance(p):facts[p.id]?.[k]||null}
function evidenceLine(p,k,full=false){
 if(k==='無香'){const state=scent(p);return `<div class="finding"><b>無香</b> <span class="tag">${state==='match'?'規格標示符合':state==='mismatch'?'規格標示有香':'待確認'}</span> ${esc(fragrance(p)||'未標示香味')}${state==='unknown'?'；未確認是否無香。':''}</div>`}
 const user=experience(p,k),ad=claim(p,k)
 const text=user?`<span class="tag">個別使用心得</span> ${esc(user)}`:''
 const spec=ad?`<span class="tag">商品宣稱</span> ${esc(ad)}`:''
 return `<div class="finding"><b>${esc(k)}</b> ${text||spec||'目前缺少相關資料'}${full&&user&&ad?'<br>'+spec:''}${full&&!user&&ad?' 尚無核對到此規格的個別心得。':''}</div>`
}
function conditionalPrice(p){return Boolean(p.member||/首購|會員|優惠券/.test(p.offer||''))}
function priceContext(p){return `${money(p.price)}${conditionalPrice(p)?'（需符合優惠資格）':''}`}
function displayEvidence(p,k){
 const review=experience(p,k), description=claim(p,k)
 if(review)return '個別使用心得：'+review
 if(!description)return ''
 return k==='無香'?description:'商品宣稱：'+description
}
function cardNotes(p){
 if(!recommend()&&!s.learn)return ''
 const keys=s.prefs.length?focusKeys():s.advice||s.value||s.learn?['低粉塵','凝結力','除臭']:[]
 const quality=keys.map(k=>{
  const text=displayEvidence(p,k)
  return text?'<div class="finding"><b>'+esc(k)+'</b> '+esc(text)+'</div>':''
 }).join('')
 return quality?'<div class="decision-note">'+quality+'</div>':''
}
function productInfo(p){
 return (p.price==null?'':'酷澎參考價，依售價與規格換算。')+(p.offer?'優惠資格與期限需另確認。':'')+(p.info?'<br><a class="ref" target="_blank" rel="noopener" href="'+p.info+'">酷澎商品說明 ↗</a>':'')
}
function concern(p){
 const keys=focusKeys(true)
 return `<section class="panel"><h2>${s.prefs.length?'你在意的條件':'使用前先了解'}</h2>${keys.map(k=>evidenceLine(p,k,true)).join('')}<p class="footnote">商品宣稱不等於使用效果；缺少資料不代表表現較差。</p><h3>商品介紹</h3><p class="sub">${esc(p.name)} · ${esc(p.spec)}</p></section>`
}
function feedback(p){
 return `<p class="sub">${p.rating==null?'評價數待核對。':'酷澎列有 '+p.rating.toLocaleString()+' 則評價。'}尚未取得可確認對應此商品規格的個別評論，星級與總數不能直接代表粉塵、凝結或除臭表現。${p.id==='c7'?' 先前 3,139 則評價的截圖尚無法與此 2.8 kg × 5 包規格核對，未引用該評論。':''}</p>`
}
const short=p=>p.brand
function priceRange(items,key,label){
 const known=items.filter(p=>p[key]!=null)
 if(!known.length)return `${label}：無可核對資料。`
 if(known.length===1)return `${label}：僅 ${short(known[0])} 有資料（${money(known[0][key])}），不作高低比較。`
 const lo=Math.min(...known.map(p=>p[key])),hi=Math.max(...known.map(p=>p[key]))
 return `${label}：${moneySpan(lo,hi)}，價差 ${money(+(hi-lo).toFixed(2))}。${known.length<items.length?'其餘資料不足。':''}`
}
function tradeoff(items){
 const label=p=>items.filter(x=>x.brand===p.brand).length>1?p.name:p.brand
 const condition=p=>conditionalPrice(p)?'（'+esc(offerLabel(p)||'需符合優惠資格')+'）':''
 function difference(key,context,unit=''){
  const known=items.filter(p=>p[key]!=null),ordered=[...known].sort((a,b)=>a[key]-b[key])
  if(known.length<2||ordered[0][key]===ordered.at(-1)[key])return ''
  const best=ordered.filter(p=>p[key]===ordered[0][key])
  return '<b>'+context+'：</b>'+(known.length<items.length?'在有此價格資料的商品中，':'')+best.map(p=>esc(label(p))+' '+money(p[key])+unit+condition(p)).join('、')+'較低。'
 }
 const total=difference('price','重視單次支出')
 const unit=[difference('unit','重視每公斤購入成本','/kg'),difference('liter','重視每公升購入成本','/L')].filter(Boolean)
 const bagFocus=s.showUnits&&s.metric==='bag'
 const bag=bagFocus&&items.every(p=>p.qty===items[0].qty)?difference('bag','重視每'+esc(items[0].qty)+'支出','/'+esc(items[0].qty)):''
 const bagLimit=bagFocus?'每份規格可能不同，均價不等於相同重量或實際使用成本。':''
 const keys=focusKeys()
 const relevant=keys.filter(k=>items.some(p=>claim(p,k)||experience(p,k)))
 const shared=relevant.filter(k=>items.every(p=>claim(p,k)||experience(p,k)))
 const partial=relevant.filter(k=>!shared.includes(k))
 const reviewMissing=relevant.some(k=>k!=='無香'&&items.some(p=>!experience(p,k)))
 const quality=[shared.length?'各款均有'+esc(shared.join('、'))+'相關說明。':'',partial.length?esc(partial.join('、'))+'資訊僅部分商品具備。':'',keys.some(k=>!relevant.includes(k))?'其餘品質資訊待核對。':'',reviewMissing?'尚無完整可核對的同規格使用心得，不能判定實際效果高低。':''].filter(Boolean).join('')
 const costs=bagFocus?[bag,total,...unit,bagLimit]:s.value||s.showUnits&&s.metric==='unit'?[...unit,total]:[total,...unit]
 const conditionNote=items.some(conditionalPrice)?'有條件的優惠價格須符合資格，未取得資格時的價格待確認。':''
 const costLimit=s.value?'實際使用成本仍需使用量與耐用資料。':''
 const qualityLine=quality?'<b>重視'+esc(s.prefs.length?s.prefs.join('、'):'使用特性')+'：</b>'+quality:''
 const summary=(s.prefs.length?[qualityLine,...costs]:[...costs,qualityLine]).filter(Boolean)
 summary.push(...[conditionNote,costLimit].filter(Boolean))
 return '<section class="compare-summary"><h3>'+iconMark('sparkles')+'差異摘要</h3>'+(summary.length?summary.map(x=>'<p>'+x+'</p>').join(''):'<p>可依商品規格與已知特性比較，部分資訊尚待核對。</p>')+'</section>'
}
function stars(n){
 if(sf)return sf.rating(n)
 return '<span class="five" aria-hidden="true" style="--fill:'+Math.max(0,Math.min(100,n*20))+'%">★★★★★</span>'
}
function ratingLine(p){if(p.stars==null)return p.rating==null?'<div class="unit">評價待核對</div>':'<div class="unit">'+p.rating.toLocaleString('zh-TW')+' 則評價</div>';return '<div class="unit"><b class="stars">'+stars(p.stars)+' '+p.stars.toFixed(1)+'</b>（'+p.rating.toLocaleString('zh-TW')+'）</div>'}
function offerNotes(p){return cardNotes(p)}
function ratingSource(p){return ratingLine(p)}
function card(p){
 const on=s.selected.includes(p.id)
 return `<article class="prod" data-act="open:${p.id}"><a href="#product/${p.id}" data-act="open:${p.id}">${picture(p)}<div><h3>${p.name}</h3><div class="unit">${p.spec}</div>${cardPrice(p)}${ratingLine(p)}</div>${offerNotes(p)}</a><div class="actions">${control(on?'已加入比較':'加入比較',{type:'button','data-act':'select:'+p.id,'aria-pressed':on,variant:on?'primary':'secondary',prefix:on?'check':'compare',className:'sf-select-product'})}${btn('open:'+p.id,'商品詳情 ›','ghost')}</div></article>`
}
function quote(items){
 if(!items.length||!s.showUnits)return ''
 if(s.metric==='bag')return [...new Set(items.filter(p=>p.bag!=null).map(p=>p.qty))].map(q=>priceRange(items.filter(p=>p.qty===q),'bag','每'+q)).join(' ')||'目前無每份價格可核對。'
 if(s.metric==='unit')return priceRange(items,'unit','每公斤')+' '+priceRange(items,'liter','每公升')+' 重量與容量不可直接比較。'
 return priceRange(items,'price','整組總價')+' 部分售價需符合優惠資格。'
}
function metrics(){
 return `<div class="priceToggle">${Object.keys(units).map(k=>`<button class="small" data-act="unit:${k}" aria-pressed="${s.metric===k}">${units[k]}</button>`).join('')}</div>`
}
function summary(){return s.q}
// Single entry. Focusing or editing does not mutate the current result state.
function begin(){el('query').focus()}

function resultHeader(){
 return `<div class="head">${btn('back','←','back')}${searchForm(summary())}</div>`
}
function resultCards(items){
 if(s.learn){
  const types=['豆腐砂','礦砂','混合砂','茶米砂']
  const picks=types.map(type=>items.filter(p=>p.type===type).sort((a,b)=>Object.keys(facts[b.id]||{}).length-Object.keys(facts[a.id]||{}).length||a.rank-b.rank)[0]).filter(Boolean)
  return '<div class="recommend">'+picks.map(p=>'<h3 class="group-heading">'+esc(p.type)+'</h3>'+card(p)).join('')+'</div>'
 }
 return '<div class="recommend '+(recommend()?'curated-grid':'catalog-grid')+'">'+items.map(card).join('')+'</div>'
}
function results(){
 const count=[s.brand,s.type,s.min||s.max,s.minStars,...(s.filterBrands||[]),...(s.filterTypes||[])].filter(Boolean).length
 const items=list(),tags=chips()
 const curated=recommend()
 bar.innerHTML=resultHeader()
 const sortField=sf?sf.select({'aria-label':'排序',id:'sort',defaultValue:s.sort,className:'sf-sort'},Object.entries(sortNames)):'<select aria-label="排序" id="sort">'+opt(sortNames,s.sort)+'</select>'
 const controls=curated||s.learn?'':'<div class="tools"><span class="sub" role="status">'+items.length+' 件商品</span>'+sortField+btn('filter',count?'篩選 ('+count+')':'篩選')+'</div>'+(tags?'<div class="chips">'+tags+'</div>':'')
 page.innerHTML='<section class="searchpanel toolbar">'+intro(items)+controls+'</section><div class="layout">'+(s.learn?learn():'')+(items.length?resultCards(items):'<section class="empty-state"><div class="empty-icon">'+iconMark('search')+'</div><h2>沒有找到合適的商品</h2>'+(curated?'':'<p class="sub">沒有符合條件的商品，請調整上方搜尋條件或篩選。</p>')+'</section>')+source+'</div>'
 dock.hidden=!s.selected.length
 dock.innerHTML='<div class="bottom-inner">'+(s.selected.length?control('清除',{type:'button',className:'compare-clear','data-act':'clearCompare','aria-label':'清除已選比較商品',variant:'secondary',size:'lg'})+control(s.selected.length<2?'已選 1 件，再選 1 件比較':'比較已選的 '+s.selected.length+' 件商品',{type:'button',className:'compare-action','data-act':'compare',disabled:s.selected.length<2,variant:'primary',prefix:'compare',size:'lg'}):'')+'</div>'
}
function show(title,html){
 sheet.innerHTML=`<div class="headrow"><h2 id="caption">${title}</h2>${btn('close','關閉')}</div>${html}`
 sheet.showModal();sheet.scrollTop=0
}
function readFilters(form){
 const data=new FormData(form)
 return {brand:'',type:'',filterBrands:data.getAll('brands'),filterTypes:data.getAll('types'),min:data.get('min')||'',max:data.get('max')||'',minStars:data.get('stars')||'',maxExclusive:false}
}
function filterCount(){
 const form=el('filters')
 const draft=readFilters(form)
 const invalid=draft.min!==''&&draft.max!==''&&Number(draft.min)>Number(draft.max)
 const count=invalid?0:Object.values(products).filter(p=>catalogMatch(p,draft)).length
 const button=el('filter-apply')
 button.textContent='查看 '+count+' 件商品'
 button.disabled=invalid
 el('filter-error').textContent=invalid?'最低價不得高於最高價。':''
}
function filter(){
 const choices=(name,values,active)=>values.map(v=>'<label class="filter-choice"><input type="checkbox" name="'+name+'" value="'+esc(v)+'" '+(active.includes(v)?'checked':'')+'><span>'+esc(v)+'</span></label>').join('')
 const types=s.filterTypes?.length?s.filterTypes:s.type?[s.type]:[]
 const selectedBrands=s.filterBrands?.length?s.filterBrands:s.brand?[s.brand]:[]
 const priceField=(name,label,value)=>'<label class="price-bound"><span>'+label+'</span><input name="'+name+'" type="number" min="0" step="1" inputmode="numeric" placeholder="不限" value="'+esc(value||'')+'"></label>'
 const ratingChoices=[['','不限'],['4','4 星以上'],['4.5','4.5 星以上'],['5','5 星']].map(([v,label])=>'<label class="filter-choice"><input type="radio" name="stars" value="'+v+'" '+((s.minStars||'')===v?'checked':'')+'><span>'+label+'</span></label>').join('')
 show('篩選商品','<form id="filters" class="filter-form"><fieldset><legend>價格區間（NT$）</legend><div class="filter-options">'+[['0:299','300 元以下'],['300:599','300–599 元'],['600:','600 元以上']].map(([range,label])=>btn('priceRange:'+range.replace(':','-'),label,'small')).join('')+'</div><div class="price-range">'+priceField('min','最低價',s.min)+'<span aria-hidden="true">–</span>'+priceField('max','最高價',s.max)+'</div><p id="filter-error" role="status"></p></fieldset><fieldset><legend>貓砂類型</legend><div class="filter-options">'+choices('types',['豆腐砂','礦砂','混合砂','茶米砂'],types)+'</div></fieldset><fieldset><legend>品牌</legend><div class="filter-brands">'+choices('brands',[...new Set(Object.values(brands))],selectedBrands)+'</div></fieldset><fieldset><legend>商品評價</legend><div class="filter-options">'+ratingChoices+'</div></fieldset><div class="filter-actions">'+btn('clearForm','清除條件')+'<button type="submit" class="sf-apply" id="filter-apply">查看商品</button></div></form>')
 filterCount()
}
function detail(p){
 bar.innerHTML='<div class="head">'+btn('back',s.q?'返回搜尋結果':'返回首頁','small')+'<b>商品詳情</b><span class="version">V0.8.4</span></div>'
 const keys=focusKeys(true).filter(k=>experience(p,k)||claim(p,k))
 const relevant=keys.length?'<section class="panel"><h2>'+ (s.prefs.length?'你在意的商品特性':'商品特性')+'</h2>'+keys.map(k=>evidenceLine(p,k,true)).join('')+'</section>':''
 const info='<section class="panel"><h2>商品資訊</h2><div class="metric"><strong>品牌</strong>'+esc(p.brand)+'</div><div class="metric"><strong>材質</strong>'+esc(p.type)+'</div><div class="metric"><strong>規格</strong>'+esc(p.spec)+'</div>'+(fragrance(p)?'<div class="metric"><strong>香味</strong>'+esc(fragrance(p))+'</div>':'')+(p.offer?'<p class="footnote">'+esc(offerLabel(p))+' '+(conditionalPrice(p)?'需符合優惠資格。':'')+'</p>':'')+'<h3>資料來源</h3><p class="footnote">'+productInfo(p)+(p.info?'':' 商品來源連結待核對。')+'</p></section>'
 page.innerHTML='<div class="layout detail-layout"><section class="panel detail-top"><button type="button" class="detail-image" data-act="zoom:'+p.id+'" aria-label="放大商品圖片">'+picture(p,true)+'<span class="zoom-label">'+iconMark('search')+' 放大</span></button><h1>'+esc(p.name)+'</h1>'+price(p)+ratingSource(p)+(p.info?'<a class="merchant-link" href="'+esc(p.info)+'" target="_blank" rel="noopener">前往商品頁 '+iconMark('next')+'</a>':'')+'</section>'+relevant+'<section class="panel"><h2>使用者心得</h2>'+feedback(p)+'</section>'+info+source+btn('back',s.q?'返回搜尋結果':'返回首頁','full')+'</div>'
}
function compare(){
 const items=s.selected.map(id=>products[id]).filter(Boolean)
 if(items.length<2)return
 const rows=[]
 const row=(label,cell)=>'<tr><th scope="row">'+label+'</th>'+items.map(p=>'<td>'+cell(p)+'</td>').join('')+'</tr>'
 rows.push(row('總價',p=>p.price==null?'待核對':money(p.price)+(conditionalPrice(p)?'<div class="unit">需符合優惠資格</div>':'')),row('規格',p=>esc(p.spec)))
 if(items.some(p=>p.unit!=null))rows.push(row('每公斤',p=>p.unit==null?'—':money(p.unit)))
 if(items.some(p=>p.liter!=null))rows.push(row('每公升',p=>p.liter==null?'—':money(p.liter)))
 if(items.some(p=>p.bag!=null))rows.push(row('每份',p=>p.bag==null?'—':money(p.bag)+' / '+esc(p.qty)))
 for(const k of focusKeys())rows.push(row(esc(k),p=>esc(displayEvidence(p,k)||'尚無資料')))
 rows.push(row('優惠',p=>esc(offerLabel(p)||'—')+(conditionalPrice(p)?'<div class="unit">需符合資格</div>':'')))
 const table='<div class="comparison-scroll" tabindex="0" aria-label="商品對照表"><table class="comparison-table" style="--columns:'+items.length+'"><thead><tr><th scope="col">商品</th>'+items.map(p=>'<th scope="col">'+picture(p)+'<strong>'+esc(p.name)+'</strong>'+btn('select:'+p.id,'移出比較','small')+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>'
 show('已選商品比較',tradeoff(items)+(items.length>2?'<p class="comparison-hint">共 '+items.length+' 件商品，若未完整顯示可左右滑動。</p>':'')+table+'<p class="footnote">價格為參考價，未含運。重量與容量分開比較；每份規格可能不同。商品說明及來源請見詳細頁。</p>')
}
function render(){
 sheet.close();dock.hidden=true;dock.innerHTML=''
 if(s.view==='home')home()
 else if(s.view==='results'||s.view==='all')results()
 else detail(products[s.id])
 document.title=(s.view==='home'?'貓砂選購助手':(s.view==='results'||s.view==='all')?s.q+' 搜尋結果':products[s.id].name)+'｜V0.8.4'
 window.scrollTo(0,s.y)
}
window.addEventListener('popstate',e=>{
 const prev=s;s=e.state||blank();
 const cleared=compareClearVersions.get(s.session)||0;
 if((s.compareClearVersion||0)<cleared){s.selected=[];s.compareClearVersion=cleared}
 else if(s.compareClearVersion)compareClearVersions.set(s.session,s.compareClearVersion)
 if(s.session===prev.session&&(prev.view!=='all'||s.view!=='results')&&(s.view!=='all'||prev.view!=='results'))s.selected=prev.selected;
 save();render()
})
document.addEventListener('focusin',e=>{
 if(e.target.id==='query'){const panel=el('suggestions');if(panel)panel.hidden=false}
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){const panel=el('suggestions');if(panel)panel.hidden=true}
})
document.addEventListener('input',e=>{if(e.target.closest('#filters'))filterCount()})
document.addEventListener('change',e=>{
 if(e.target.closest('#filters'))filterCount()
 if(e.target.id==='sort'){s.sort=e.target.value;if(s.priority==='總價')s.priority='';s.notice='';update()}
})
document.addEventListener('submit',e=>{
 e.preventDefault()
 const form=e.target
 if(form.id==='filters'){
  const data=new FormData(form)
  s.view='all'
  Object.assign(s,readFilters(form))
  s.prefs=[];s.types=null;s.priceSearch=false;s.conflict=null;s.dismissed='';s.notice='';update();return
 }
 const input=el('query'),q=input.value.trim()
 if(!q)return
 input.blur()
 return search(q)

})
document.addEventListener('click',e=>{
 const suggestions=el('suggestions');if(suggestions&&!suggestions.hidden&&!e.target.closest('.search-region'))suggestions.hidden=true
 if(e.target.id==='query'&&suggestions)suggestions.hidden=false
 const b=e.target.closest('[data-act]')
 if(!b)return
 e.preventDefault()
 const [a,k]=b.dataset.act.split(':')
 switch(a){
 case 'back':return history.back()
 case 'search':return search(k)
 case 'category':return go({...blank(),session:s.session,view:'all',q:k,type:k,selected:[...s.selected]},'#all')
 case 'hideSuggestions':{const panel=el('suggestions');if(panel)panel.hidden=true;el('query').focus();if(panel)panel.hidden=true;return}
 case 'zoom':return show('商品圖片','<div class="zoom-photo">'+picture(products[k],true)+'</div>')
 case 'open':return go({...s,view:'detail',id:k},'#product/'+k)
 case 'filter':return filter()
 case 'close':return sheet.close()
 case 'priceRange':{const [min,max]=k.split('-');const form=el('filters');form.elements.min.value=min;form.elements.max.value=max;filterCount();return}
 case 'clearForm':
  for(const field of el('filters').querySelectorAll('input,select')){
   if(field.type==='checkbox')field.checked=false
   else if(field.type==='radio')field.checked=field.value===''
   else field.value=''
  }
  filterCount();return
 case 'compare':return compare()
 case 'clearCompare':{
  if(!s.selected.length)return
  s.selected=[]
  s.compareClearVersion=(compareClearVersions.get(s.session)||s.compareClearVersion||0)+1
  compareClearVersions.set(s.session,s.compareClearVersion)
  s.y=scrollY;save();render();return
 }
 case 'select':{
  const modal=sheet.open
  s.selected=s.selected.includes(k)?s.selected.filter(id=>id!==k):[...s.selected,k]
  s.y=scrollY;save();render()
  if(modal&&s.selected.length>=2)compare()
  return
 }
 case 'priority':
  if(s.priority==='總價')s.sort=s.beforePrice||'default'
  s.priority=s.priority===k?'':k
  if(s.priority==='總價'){s.beforePrice=s.sort;s.sort='asc'}
  s.notice='';update();return
 case 'unit':s.metric=k;break
 case 'pref':s.prefs=s.prefs.filter(x=>x!==k);s.dismissed='';s.conflict=null;break
 case 'remove':s[k]='';s.conflict=null;s.dismissed='';if(k==='max'){s.priceSearch=false;s.maxExclusive=false;}break
 case 'all':return go({...blank(),session:s.session,view:'all',q:'貓砂',selected:[...s.selected]},'#all')
 case 'reset':return search('貓砂')
 default:return
 }
 s.notice='';update()
})
save();render()



