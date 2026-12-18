const bar=el('bar'),page=el('page'),dock=el('dock'),sheet=el('sheet')
const brands={}
const sortNames={default:'預設順序',asc:'價格低到高',desc:'價格高到低'}
const units={price:'總價',bag:'每份',unit:'每公斤'}
const topics={'低粉塵':/粉塵|粉尘/,'凝結力':/凝結|凝结|結團/,'除臭':/除臭|臭味(?!滾|滚)/}
for(const p of additions)brands[p.id]=p.brand
const blank=()=>({session:crypto.randomUUID(),priority:'',view:'home',q:'',brand:'',type:'',max:'',sort:'default',prefs:[],metric:'price',showUnits:false,selected:[],notice:'',learn:false,unknown:false,y:0})
let s=history.state||blank()
history.scrollRestoration='manual'
const btn=(a,t,c='small')=>`<button type="button" class="${c}" data-act="${esc(a)}">${esc(t)}</button>`
const source='<p class="source-footer">V0.6.6 · 酷澎商品資料，價格與評價非即時。</p>'
function recommend(){return !s.unknown&&!s.learn&&(s.prefs.length>0||s.value||s.advice||s.showUnits||s.priceSearch&&s.max!==''||s.priceIntent)}
function score(p){
 let n=0
 for(const k of s.prefs){
  const weight=s.priority===k?4:1
  const note=experience(p,k)
  if(note){
   const mixed=p.id==='tofu'||(p.id==='best'&&k==='低粉塵')
   n+=weight*(mixed?1:3)
  }else if(claim(p,k))n+=weight*1.5
 }
 return n
}
function intro(items){
 if(!recommend())return s.unknown?'':`<div class="headrow"><h1>${s.brand||s.type||s.max!==''?'搜尋結果':'全部貓砂'}</h1>${s.brand||s.type||s.max!==''?allLink():''}</div>`
 const msg=items.length?'根據你的搜尋，我們為你找到 '+items.length+' 款相關貓砂。':'目前找不到符合你需求的貓砂。'
 return `<div class="intro"><h1>為你挑選</h1><p role="status">${msg}</p><div style="text-align:right">${allLink()}</div></div>`
}
function allLink(){return `<a href="#all" data-act="all" class="see">查看全部貓砂 ›</a>`}
function criteria(){return JSON.stringify([s.brand,s.type,s.max,s.prefs])}

function list(){
 const items=Object.values(products).filter(p=>!s.unknown&&(!s.brand||(s.brand==='輕植系'?p.name.includes('輕植系'):brands[p.id]===s.brand))&&(!s.type||s.type===p.type)&&(s.max===''||p.price!=null&&p.price<=Number(s.max)))

 if(recommend()&&s.prefs.length){
  const matched=items.filter(p=>score(p)>0)
  if(s.sort==='default')matched.sort((a,b)=>score(b)-score(a))
  items.splice(0,items.length,...matched)
 }else if(s.sort==='default'&&s.value)items.sort((a,b)=>(a.unit??Infinity)-(b.unit??Infinity))

 if(s.sort!=='default')items.sort((a,b)=>a.price==null?Number(b.price!=null):b.price==null?-1:(a.price-b.price)*(s.sort==='asc'?1:-1))
 return items
}
function save(){history.replaceState(s,'')}
function go(next,url){
 s.y=scrollY;save();s={...next,y:0};history.pushState(s,'',url);render()
}
function update(){s.y=0;save();render()}
function parse(q){
 if(/飼料|饲料|罐頭|罐头/.test(q))return false
 const pref=Object.keys(topics).filter(k=>topics[k].test(q))
 if(/揚塵|粉末|灰塵|飛粉/.test(q)&&!pref.includes('低粉塵'))pref.push('低粉塵')
 if(/散開|散掉|不結塊|結塊/.test(q)&&!pref.includes('凝結力'))pref.push('凝結力')
 if(/異味|好臭|尿味|很臭|太臭|消臭/.test(q)&&!pref.includes('除臭'))pref.push('除臭')
 const brand=/輕植系|植系/.test(q)&&!/doter|plant/i.test(q)?'輕植系':/鐵鎚|鐵槌|arm.*hammer/i.test(q)?'ARM & HAMMER':/lion|獅王/i.test(q)?'獅王':/feed storehouse|飼糧倉/i.test(q)?'飼糧倉':/kaojing/i.test(q)?'高精寵物':/odout|臭味滚/i.test(q)?'臭味滾':Object.values(brands).find(b=>q.toLowerCase().replace(/\s/g,'').includes(b.toLowerCase().replace(/\s/g,'')))||''
 const budget=q.match(/(?:預算|预算|低於|不超過|最多)\s*[$＄]?\s*(\d+)/)||q.match(/(\d+)\s*元?\s*(?:以下|以內|以内)/)
 const learn=/種類|材質|矿砂.*豆腐|礦砂.*豆腐|豆腐.*[礦矿]砂/.test(q)
 const type=learn?'':/茶米砂|茶葉砂/.test(q)?'茶米砂':/混合|三合一/.test(q)?'混合砂':/豆腐/.test(q)?'豆腐砂':/[礦矿]砂|球砂/.test(q)?'礦砂':''
 const clear=/不用管價格|不限價格|取消預算|不限預算|移除預算|不限制價格/.test(q)
 const sort=/高到低|貴.*便宜|降序/.test(q)?'desc':/低到高|便宜|升序|低價/.test(q)?'asc':/綜合排序/.test(q)?'default':''
 const metric=/每份|每包|單包|一包/.test(q)?'bag':/每公斤|每kg|單位價/i.test(q)?'unit':/總價|多少錢|價格|价格/.test(q)?'price':''
 if(/藍鑽|凱優|汪喵星球|木屑砂/.test(q))return false
 const cp=/cp\s*值|性價比/i.test(q)
 if(!(pref.length||brand||budget||learn||type||clear||sort||metric||cp||/推薦|好嗎|怎麼選|哪款好|使用心得|貓砂|猫砂|不限品牌|所有品牌|不限材質|所有材質/.test(q)))return false
 if(/不限品牌|所有品牌/.test(q))s.brand=''
 if(/不限材質|所有材質/.test(q))s.type=''
 if(/推薦|好嗎|怎麼選|哪款好|使用心得/.test(q))s.advice=true
 if(cp)s.value=true; if(budget)s.priceSearch=true
 if(sort)s.priceIntent=sort==='asc'
 if(clear)s.priceIntent=false
 if(brand)s.brand=brand
 if(type)s.type=type
 if(budget)s.max=String(Number(budget[1]))
 if(sort){s.sort=sort;s.priority=''}
 if(metric){s.metric=metric;s.showUnits=true}
 if(clear){s.max='';s.sort='default';s.metric='price';s.showUnits=false}
 s.learn=learn
 s.prefs=/移除|不用考慮|不在意|不用管/.test(q)?s.prefs.filter(k=>!pref.includes(k)):[...new Set([...s.prefs,...pref])]
 if(clear&&s.priority==='總價')s.priority=''
 if(pref.length===1&&/最在意|優先|最重要/.test(q))s.priority=pref[0]
 s.notice=cp?'品質證據不足，無法判定哪款 CP 值最高。可選取商品比較。':clear?'已取消預算及價格排序。':sort?'已切換為'+sortNames[sort]+'。':''
 return true
}
function search(q){
 const prev=s
 s={...blank(),view:'results',q}
 s.unknown=!parse(q);s.original=criteria()
 const next=s;s=prev
 go(next,'#results')
}
function searchForm(q=''){
 return `<form id="search" class="searchform"><label class="inputbox"><input type="search" id="query" aria-label="搜尋商品" placeholder="搜尋貓砂、品牌或需求" value="${esc(q)}" required></label><button class="primary">搜尋</button></form>`
}
function home(){
 bar.innerHTML='<div class="head"><div class="brand"><span class="mark">選</span>貓砂選購助手</div><span class="version">V0.6.6</span></div>'
 page.innerHTML=`<div class="layout"><section class="panel"><h1>想找哪種貓砂？</h1><br>${searchForm()}<h3>試試這些搜尋</h3><div class="row">${['貓砂','低粉塵、凝結力好的貓砂','貓砂盆的尿味很重','低粉塵貓砂','臭味滾','豆腐砂','500 元以下的貓砂','混合砂','貓砂王','貓砂種類差異'].map(q=>btn('search:'+q,q,'chip')).join('')}</div></section>${source}</div>`
}
const opt=(map,value)=>Object.entries(map).map(([k,v])=>`<option value="${k}" ${value===k?'selected':''}>${v}</option>`).join('')
function chips(){
 const fields={brand:s.brand,type:s.type,max:s.max!==''?money(+s.max)+' 以下':''}
 return Object.entries(fields).filter(([,v])=>v).map(([k,v])=>btn('remove:'+k,v+' ×','chip')).join('')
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


function cardPrice(p){if(p.price==null)return ''
 return '<div class="pair"><span class="price">'+money(p.price)+'</span><span class="unit">'+(p.unit==null?money(p.liter)+'/L':money(p.unit)+'/kg')+'</span></div>'+(p.offer?'<span class="tag warn">'+p.offer+'</span>':'')
}
function price(p){return p.price==null?'': cardPrice(p)+'<div class="unit">'+money(p.bag)+' / '+p.qty+'</div>'}
function focusKeys(all=false){
 const keys=all||!s.prefs.length?[...new Set([...s.prefs,...Object.keys(topics)])]:[...s.prefs]
 return keys.sort((a,b)=>Number(b===s.priority)-Number(a===s.priority))
}
function priorityBox(){
 if(s.prefs.length<2)return ''
 const opts=[...s.prefs,'總價','都重要']
 return `<div class="priority"><b>最在意哪一項？</b> <span class="tiny muted">可略過</span><div class="chips">${opts.map(k=>`<button class="chip" data-act="priority:${k}" aria-pressed="${s.priority===k}">${k}</button>`).join('')}</div><div class="unit">${s.priority==='總價'?'依標示總價排序，未含運費。':s.priority&&s.priority!=='都重要'?s.sort==='default'?'優先考量相關心得與商品說明。':'保留手動排序，先顯示你在意的資訊。':'優先項目會顯示在商品卡和比較摘要。'}</div></div>`
}
function experience(p,k){return p.evidence?facts[p.id][k]:p.notes?.[k]}
function claim(p,k){return p.evidence?null:facts[p.id]?.[k]}
function evidenceLine(p,k,full=false){
 const user=experience(p,k),ad=claim(p,k)
 if(!user&&!ad)return ''
 if(!full){const brief=user||(ad?(/^(商品|通路|品牌|標示)/.test(ad)?ad:'商品標示'+ad):'缺少相關資料');return '<div class="finding"><b>'+k+'</b> '+brief+'</div>'}
 const text=user?`<span class="tag">${p.year?p.year+' 心得':'個別評論'}</span> ${user}`:''
 const spec=ad?`<span class="tag">商品宣稱</span> ${ad}`:''
 return `<div class="finding"><b>${k}</b> ${text||spec||'缺少相關資料'}${full&&user&&ad?'<br>'+spec:''}${full&&!user&&ad?' 尚無個別心得。':''}</div>`
}
function cardNotes(p){
 if(!s.prefs.length){
  if(!recommend())return ''
  const k=Object.keys(topics).find(k=>experience(p,k)||claim(p,k))
  const line=k?evidenceLine(p,k):'<div class="finding"><b>組合規格</b>'+p.spec+(p.bag==null?'':'，每'+p.qty+' '+money(p.bag))+'。</div>'
  return '<div class="decision-note">'+line+'</div>'
 }
 return `<div class="decision-note">${focusKeys().map(k=>evidenceLine(p,k)).join('')}</div>`
}
function productInfo(p){
 return (p.price==null?'':'酷澎參考價，依售價與規格換算。')+(p.offer?'優惠資格與期限需另確認。':'')+(p.info?'<br><a class="ref" target="_blank" rel="noopener" href="'+p.info+'">酷澎商品說明 ↗</a>':'')
}
function concern(p){
 const keys=focusKeys(true)
 const missing=keys.filter(k=>!experience(p,k))
 const caution=p.caution||(p.evidence?'凝結與除臭的回饋有分歧，使用一段時間後也有人觀察到粉末。':'')
 return `<section class="panel"><h2>${s.prefs.length?'你在意的條件':'使用前先了解'}</h2>${keys.map(k=>evidenceLine(p,k,true)).join('')}${caution||missing.length?`<div class="callout"><b>購買前留意</b><br>${caution}${missing.length?'缺少「'+missing.join('、')+'」的個別使用心得。':''}</div>`:''}<h3>商品介紹</h3><p class="sub">${p.name} · ${p.spec}</p></section>`
}
function feedback(p){return p.rating==null?'': p.evidence?reviewContent():'<p class="sub">酷澎列有 '+p.rating.toLocaleString()+' 則評價，未附個別評論內文。</p>'}
const short=p=>'第 '+p.rank+' 款 '+p.brand
function tradeoff(items){
 const sorted=k=>[...items].sort((a,b)=>a[k]-b[k])
 const byPrice=sorted('price').filter(p=>p.price!=null),byKg=sorted('unit').filter(p=>p.unit!=null)
 const low=byPrice[0],other=byPrice.at(-1),kg=byKg[0]
 const diff=other.price-low.price
 const cash=byPrice.length<items.length?'部分商品未提供價格，無法完整比較。':diff?short(low)+' 總價最低，比 '+short(other)+' 少 '+money(diff)+'。':'各款總價相同。'
 const range=kg?+(byKg.at(-1).unit-kg.unit).toFixed(2):0
 const weight=byKg.length<2?'不足兩款有重量，無法比較每公斤價格。':(range?short(kg)+' 每公斤最低，價差 '+money(range)+'。':'每公斤價格相同。')+(byKg.length<items.length?'容量規格另列。':'')
 const keys=focusKeys()
 const chosen=keys[0]
 const supported=items.filter(p=>experience(p,chosen))
 const insight=s.prefs.length&&s.priority!=='總價'&&supported.length===1?('只有'+short(supported[0])+' 有「'+chosen+'」的個別心得，其他商品無法據此判定優劣。'):s.prefs.length&&s.priority!=='總價'&&!supported.length?'這幾款都缺少「'+chosen+'」的使用心得，無法核對實際表現。':''
 const lines=keys.map(k=>{
  const withNotes=items.filter(p=>experience(p,k)),only=items.filter(p=>claim(p,k)&&!experience(p,k)),missing=items.filter(p=>!claim(p,k)&&!experience(p,k))
  return `<div class="finding"><b>${k}</b>${withNotes.map(p=>`<div>${short(p)} · ${p.year||'個別'}心得：${experience(p,k)}</div>`).join('')}${only.length?`<div>${only.map(short).join('、')} 僅有商品宣稱。</div>`:''}${missing.length?`<div>${missing.map(short).join('、')} 缺少資料。</div>`:''}</div>`
 })
 const prices=`<div class="finding"><b>價格</b> ${cash}${weight}</div>`
 if(s.priority==='總價'||!s.prefs.length)lines.unshift(prices)
 else lines.splice(1,0,prices)
 return `<section class="panel intentbox"><h2>差異與取捨</h2>${insight?`<p class="summary">${insight}</p>`:""}${lines.join('')}<p class="footnote">酷澎參考價，未含運，部分需會員或優惠券。每公斤價格不代表使用天數。心得可能來自不同年份與配方。</p></section>`
}

function stars(n){
 return '<span class="five" aria-hidden="true" style="--fill:'+Math.max(0,Math.min(100,n*20))+'%">★★★★★</span>'
}
function ratingLine(p){if(p.stars==null)return p.rating==null?'':'<div class="unit">'+p.rating.toLocaleString('zh-TW')+' 則評價</div>';return '<div class="unit"><b class="stars">'+stars(p.stars)+' '+p.stars.toFixed(1)+'</b>（'+p.rating.toLocaleString('zh-TW')+'）</div>'}
function offerNotes(p){return cardNotes(p)}
function ratingSource(p){return ratingLine(p)}
function card(p){
 const on=s.selected.includes(p.id)
 return `<article class="prod" data-act="open:${p.id}"><a href="#product/${p.id}" data-act="open:${p.id}">${picture(p)}<div><h3>${p.name}</h3><div class="unit">${p.spec}</div>${cardPrice(p)}${s.metric!=='price'&&p[s.metric]!=null?`<strong class="tag">${units[s.metric]} ${money(p[s.metric])}</strong>`:''}${ratingLine(p)}</div>${offerNotes(p)}</a><div class="actions"><button data-act="select:${p.id}" aria-pressed="${on}">${on?'已加入比較 ✓':'加入比較'}</button>${btn('open:'+p.id,'商品詳情 ›','ghost')}</div></article>`
}
function quote(items){
 if(!items.length||s.metric==='price')return ''
 const known=items.filter(p=>p[s.metric]!=null).sort((a,b)=>a[s.metric]-b[s.metric])
 const p=known[0],u=units[s.metric]
 if(!p)return '這些商品僅標容量，無法換算每公斤價格。'
 return `${p.name} ${u} ${money(p[s.metric])}${p.member?'（WOW 會員價）':''}。`+(known.length===1?'只有這款已確認，無法比較高低。':known.length<items.length?`在 ${known.length} 款已確認的價格中最低。`:'清單中最低。')
}
function metrics(){
 return `<div class="priceToggle">${Object.keys(units).map(k=>`<button class="small" data-act="unit:${k}" aria-pressed="${s.metric===k}">${units[k]}</button>`).join('')}</div>`
}
let manual=''
function summary(){
 if(s.unknown||s.learn||s.original===criteria())return s.q
 const type=s.type||'貓砂'
 return [...s.prefs,(s.brand||'')+type,s.max!==''?s.max+' 元以下':''].filter(Boolean).join('、')
}
function infer(q){
 if(s.unknown)return 'new'
 if(/^(只看|再|幫我|加上|換成|改成|也要|不限|所有|移除|取消|不用)|也要|也想/.test(q))return 'add'
 if(/貓砂|猫砂|飼料|饲料|罐頭|罐头|豆腐砂|混合砂|礦砂|矿砂|臭味滾|貓砂王|獅王|lion|茶米砂|飼糧倉|高精寵物|pidan|doter/i.test(q))return 'new'
 return 'add'
}
function mode(){return manual||infer(el('query').value.trim())}
function refreshMode(){
 const m=mode(),append=m==='add'
 for(const b of bar.querySelectorAll('[data-act^="mode:"]'))b.setAttribute('aria-pressed',String(b.dataset.act==='mode:'+m))
 el('action').textContent=append?'追加':'搜尋'
 el('query').placeholder=append?'例如 500 元以下':'搜尋商品或品牌'
 el('hint').textContent=append?'延續「'+summary()+'」，保留已選商品。':'開新清單，清除原條件與比較選取。'
 el('ideas').hidden=!!el('query').value.trim()
 el('ideas').innerHTML=(append?['低粉塵','凝結力也要好','500 元以下','只看豆腐砂','每包多少錢']:['貓砂','臭味滾','混合砂','貓砂王']).filter(q=>!append||!(s.prefs.some(k=>q.startsWith(k))||(q==='500 元以下'&&s.max==='500')||(q==='只看豆腐砂'&&s.type==='豆腐砂')||(q==='每包多少錢'&&s.metric==='bag'))).map(q=>btn('idea:'+q,q,'chip')).join('')
}
function begin(){
 if(s.view!=='results'||!el('choices').hidden)return
 manual=''
 el('query').value=''
 el('choices').hidden=false
 el('query').setAttribute('aria-expanded','true')
 refreshMode()
}
function cancel(){
 el('choices').hidden=true
 el('query').value=summary()
 el('query').setAttribute('aria-expanded','false')
 el('query').blur()
 el('action').textContent='搜尋'
}
bar.addEventListener('focusin',e=>{if(e.target.id==='query')begin()})
bar.addEventListener('input',e=>{if(e.target.id==='query')refreshMode()})
bar.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!e.isComposing&&el('choices')&&!el('choices').hidden){e.preventDefault();cancel()}
})
document.addEventListener('pointerdown',e=>{
 if(el('choices')&&!el('choices').hidden&&!bar.contains(e.target))cancel()
})
function resultHeader(){
 return `<div class="head">${btn('back','←','back')}<form id="search" class="searchform"><label class="inputbox"><input type="search" id="query" aria-label="搜尋商品或追加需求" autocomplete="off" aria-controls="choices" aria-expanded="false" value="${esc(summary())}"></label><button id="action" class="primary">搜尋</button></form></div>
 <div id="choices" hidden><div class="switch">${btn('mode:add','追加需求')}${btn('mode:new','重新搜尋')}${btn('cancel','取消','ghost small')}</div><p id="hint" role="status" class="sub"></p><div id="ideas" class="chips"></div></div>`
}

function results(){
 if(s.prefs.length<2||s.priority!=='總價'&&s.priority!=='都重要'&&!s.prefs.includes(s.priority))s.priority=''
 const count=[s.brand,s.type,s.max,...s.prefs].filter(Boolean).length
 const items=list(),tags=chips(),note=[s.notice,quote(items)].filter(Boolean).join(' ')
 bar.innerHTML=resultHeader()
 page.innerHTML=`<section class="searchpanel toolbar"><div class="source-meta">酷澎商品 · 共 12 款 · 優惠及評價非即時</div>${intro(items)}${recommend()?'':`<div class="tools"><span class="sub" role="status">${items.length} 件商品</span><select aria-label="排序" id="sort">${opt(sortNames,s.sort)}</select>${btn('filter',count?'篩選 ('+count+')':'篩選')}</div>`}${tags?`<div class="chips">${tags}</div>`:''}${note?`<div role="status" class="summary">${note}</div>`:''}${s.showUnits?metrics():''}</section>
 <div class="layout">${s.learn?learn():''}${items.length?`<div class="recommend">${items.map(card).join('')}</div>`:`<section class="panel empty"><h2>${s.unknown?'目前只支援貓砂搜尋':recommend()?'試試放寬條件':'沒有符合條件的商品'}</h2>${s.max!==''?btn('remove:max','移除預算限制'):''}${recommend()?btn('filter','調整篩選','primary'):btn('all','查看全部貓砂','primary')}</section>`}${source}</div>`
 dock.hidden=!s.selected.length
 dock.innerHTML=`<div class="bottom-inner">${s.selected.length?`<button class="compare-action" data-act="compare" ${s.selected.length<2?'disabled':''}>${s.selected.length<2?'已選 1 件，再選 1 件比較':'比較已選的 '+s.selected.length+' 件商品'}</button>`:''}</div>`
}
function show(title,html){
 sheet.innerHTML=`<div class="headrow"><h2 id="caption">${title}</h2>${btn('close','關閉')}</div>${html}`
 sheet.showModal();sheet.scrollTop=0
}
function filter(){
 const select=(name,title,values)=>`<label>${title}<select name="${name}">${opt({'':'不限',...Object.fromEntries(values.map(v=>[v,v]))},s[name])}</select></label>`
 show('篩選商品',`<form id="filters">${select('brand','品牌',[...new Set(Object.values(brands))])}${select('type','材質',['豆腐砂','礦砂','混合砂','茶米砂'])}
 <label>總價上限（NT$）<input class="field" name="max" type="number" inputmode="numeric" min="0" placeholder="不限" value="${s.max}"></label>
 <strong>品質偏好</strong><p class="sub">標示依據，不排除缺少資料的商品。</p><div class="row">${Object.keys(topics).map(k=>`<label><input name="pref" type="checkbox" value="${k}" ${s.prefs.includes(k)?'checked':''}> ${k}</label>`).join('')}</div>
 <div class="headrow">${btn('clearForm','清除條件')}<button class="primary">套用篩選</button></div></form>`)
}
function detail(p){
 bar.innerHTML=`<div class="head">${btn('back','← 搜尋結果','small')}<b>商品詳情</b><span class="version">V0.6.6</span></div>`
 
 page.innerHTML=`<div class="layout"><section class="panel">${picture(p,true)}<h1>${p.name}</h1>${price(p)}${ratingSource(p)}
 <div class="metric"><strong>品牌</strong>${brands[p.id]}</div><div class="metric"><strong>材質</strong>${p.type}</div><div class="metric"><strong>規格</strong>${p.spec}</div>
 <p class="footnote">${productInfo(p)}${p.member?'此為 WOW 會員價，需確認資格。':''}</p></section>
 ${concern(p)}<section class="panel"><h2>使用者心得</h2>${feedback(p)}</section>${source}${btn('back','返回搜尋結果','full')}</div>`
}
function compare(){
 const items=s.selected.map(id=>products[id])
 show('已選商品比較',tradeoff(items)+items.map(p=>`<section class="panel"><h3>${p.name}</h3>${price(p)}<p class="sub">${p.spec}</p>${btn('select:'+p.id,'移出比較')}</section>`).join(''))
}
function render(){
 sheet.close();dock.hidden=true;dock.innerHTML=''
 if(s.view==='home')home()
 else if(s.view==='results')results()
 else detail(products[s.id])
 document.title=(s.view==='home'?'貓砂選購助手':s.view==='results'?s.q+' 搜尋結果':products[s.id].name)+'｜V0.6.6'
 window.scrollTo(0,s.y)
}
window.addEventListener('popstate',e=>{const prev=s;s=e.state||blank();if(s.session===prev.session)s.selected=prev.selected;save();render()})
document.addEventListener('change',e=>{
 if(e.target.id==='sort'){s.sort=e.target.value;if(s.priority==='總價')s.priority='';s.notice='';update()}
})
document.addEventListener('submit',e=>{
 e.preventDefault()
 const form=e.target
 if(form.id==='filters'){
  const data=new FormData(form)
  for(const k of ['brand','type','max'])s[k]=data.get(k)
  s.prefs=data.getAll('pref');s.notice='';update();return
 }
 const input=el('query'),q=input.value.trim()
 if(s.view==='results'&&(el('choices').hidden||!q)){input.focus();return}
 if(!q)return
 input.blur()
 if(s.view==='home'||mode()==='new')return search(q)
 if(!parse(q))s.notice='未辨識需求，已保留清單。試試「只看豆腐砂」、「每包多少錢」或「價格低到高」。'
 update()
})
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]')
 if(!b)return
 e.preventDefault()
 const [a,k]=b.dataset.act.split(':')
 switch(a){
 case 'mode':manual=k;refreshMode();el('query').focus();return
 case 'cancel':return cancel()
 case 'idea':el('query').value=k;el('search').requestSubmit();return
 case 'back':if(el('choices')&&!el('choices').hidden)return cancel();return history.back()
 case 'search':return search(k)
 case 'open':return go({...s,view:'detail',id:k},'#product/'+k)
 case 'filter':return filter()
 case 'close':return sheet.close()
 case 'clearForm':
  for(const field of el('filters').querySelectorAll('input,select')){
   if(field.type==='checkbox')field.checked=false
   else field.value=''
  }
  return
 case 'compare':return compare()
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
 case 'pref':s.prefs=s.prefs.filter(x=>x!==k);break
 case 'remove':s[k]='';break
 case 'all':return go({...blank(),session:s.session,view:'results',q:'貓砂',selected:s.selected},'#all')
 case 'reset':s={...blank(),view:'results',q:'貓砂',selected:s.selected};break
 default:return
 }
 s.notice='';update()
})
save();render()
