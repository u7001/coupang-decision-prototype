const bar=el('bar'),page=el('page'),dock=el('dock'),sheet=el('sheet')
const brands={}
const sortNames={default:'預設順序',asc:'價格低到高',desc:'價格高到低'}
const units={price:'總價',bag:'每份',unit:'每公斤'}
const topics={'低粉塵':/粉塵|粉尘/,'凝結力':/凝結|凝结|結團/,'除臭':/除臭|臭味(?!滾|滚)/}
for(const p of additions)brands[p.id]=p.brand
const blank=()=>({session:crypto.randomUUID(),priority:'',view:'home',q:'',brand:'',type:'',max:'',sort:'default',prefs:[],conflict:null,dismissed:'',value:false,advice:false,priceIntent:false,priceSearch:false,metric:'price',showUnits:false,selected:[],notice:'',learn:false,unknown:false,y:0})
let s=history.state?{...blank(),...history.state}:blank()
history.scrollRestoration='manual'
const btn=(a,t,c='small')=>`<button type="button" class="${c}" data-act="${esc(a)}">${esc(t)}</button>`
const source='<p class="source-footer">V0.7.0 · 酷澎商品資料，價格與評價非即時。</p>'
function recommend(){return !s.unknown&&!s.learn&&(s.prefs.length>0||s.value||s.advice||s.showUnits||s.priceSearch&&s.max!==''||s.priceIntent)}
// Coverage is a count of available relevant evidence, NOT a quality score.
function coverage(p){return s.prefs.filter(k=>Boolean(claim(p,k)||experience(p,k))).length}
function evidenceGroup(p){const n=coverage(p);return n===s.prefs.length?'各項皆有資料':n?'部分條件有資料':'目前缺少相關資料'}
function scopeName(){return [s.brand,s.type,s.max!==''?money(+s.max)+' 以下':''].filter(Boolean).join('・')||'貓砂'}
function summaryContent(items){
 const lines=[]
 if(s.advice){
   const brand=s.brand||'目前商品';const named=s.brand?items:[]
   const known=named.length&&named.flatMap(p=>Object.keys(topics).filter(k=>claim(p,k)||experience(p,k)))||[]
   lines.push(`<b>${esc(brand)}使用評估：</b>${named.length?`已知資訊涵蓋${[...new Set(known)].join('、')||'規格與價格'}；`:'可依品質與價格比較；'}目前缺少經確認對應這些規格的個別使用心得，無法直接判定好壞。`)
 }
 if(s.prefs.length){const complete=items.filter(p=>coverage(p)===s.prefs.length).length,partial=items.filter(p=>coverage(p)>0&&coverage(p)<s.prefs.length).length,missing=items.length-complete-partial
   lines.push(`你在意的是<b>${esc(s.prefs.join('、'))}</b>。各項皆有資料 ${complete} 款；部分有資料 ${partial} 款；目前缺少相關資料 ${missing} 款。資料完整度不等於使用表現，仍可查看其他候選。${s.priority&&s.prefs.includes(s.priority)?' 已將「'+esc(s.priority)+'」放在前面。':''}`)
 }
 if(s.value)lines.push('<b>CP 值：</b>可以比較已知價格、組合規格與商品特性；實際使用量、耐用時間與品質心得不足，無法聲稱哪一款 CP 值最高。')
 if(s.priceIntent||s.priceSearch||s.showUnits){const known=items.filter(p=>p.price!=null).map(p=>p.price);lines.push(`<b>價值與價格：</b>${known.length?'已知整組總價 '+money(Math.min(...known))+'～'+money(Math.max(...known))+'。':'尚無可核對的價格。'}部分價格需會員、優惠券或首購資格，未含運；重量與容量分開。${s.max!==''?'預算依已知標示總價篩選，不代表未取得價格的商品超出預算。':''}`)}
 if(!lines.length)lines.push('依你目前的需求呈現可探索候選，商品資料與優惠非即時。')
 return lines.map(x=>'<p>'+x+'</p>').join('')
}
function intro(items){
 if(!recommend())return s.unknown?'':`<div class="headrow"><h1>${s.brand||s.type||s.max!==''?'搜尋結果':'全部貓砂'}</h1>${s.brand||s.type||s.max!==''?allLink():''}</div>`
 return `<div class="intro"><h1>為你挑選</h1><p role="status">${items.length?'為你整理 '+items.length+' 款同一平台的候選。':'目前沒有符合明確限制的商品。'}</p><div class="decision-overview" aria-label="決策摘要">${summaryContent(items)}</div><div style="text-align:right">${allLink()}</div></div>`
}
function allLink(){return `<a href="#all" data-act="all" class="see">查看全部貓砂 ›</a>`}
function criteria(){return JSON.stringify([s.brand,s.type,s.max,s.prefs])}

function list(){
 const items=Object.values(products).filter(p=>!s.unknown&&(!s.brand||(s.brand==='輕植系'?p.name.includes('輕植系'):brands[p.id]===s.brand))&&(!s.type||s.type===p.type)&&(s.max===''||p.price!=null&&p.price<=Number(s.max)))
 if(s.sort!=='default')items.sort((a,b)=>a.price==null?Number(b.price!=null):b.price==null?-1:(a.price-b.price)*(s.sort==='asc'?1:-1)||a.rank-b.rank)
 else if(recommend()&&s.prefs.length)items.sort((a,b)=>{
   // Only an explicitly requested priority may alter the ordering of evidence.
   const priority=s.prefs.includes(s.priority)?Number(Boolean(claim(b,s.priority)||experience(b,s.priority)))-Number(Boolean(claim(a,s.priority)||experience(a,s.priority))):0
   return coverage(b)-coverage(a)||priority||a.rank-b.rank
 })
 // CP value alone never imposes a price or quality ranking.
 return items
}
function save(){history.replaceState(s,'')}
function go(next,url){
 s.y=scrollY;save();s={...next,y:0};history.pushState(s,'',url);render()
}
function update(){s.y=0;save();render()}
const topicMatch=(q,k)=>k==='低粉塵'?/粉塵|粉尘|揚塵|粉末|灰塵|飛粉/.test(q):k==='凝結力'?/凝結|凝结|結團|散開|散掉|不結塊|結塊/.test(q):/除臭|臭味(?![滾滚])|異味|好臭|尿味|很臭|太臭|消臭/.test(q)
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
 if(/飼料|饲料|罐頭|罐头|藍鑽|凱優|汪喵星球|木屑砂/.test(q))return false
 const brand=/輕植系|植系/.test(q)&&!/doter|plant/i.test(q)?'輕植系':/鐵鎚|鐵槌|arm.*hammer/i.test(q)?'ARM & HAMMER':/lion|獅王/i.test(q)?'獅王':/feed storehouse|飼糧倉/i.test(q)?'飼糧倉':/kaojing/i.test(q)?'高精寵物':/odout|臭味滚/i.test(q)?'臭味滾':Object.values(brands).find(b=>q.toLowerCase().replace(/\s/g,'').includes(b.toLowerCase().replace(/\s/g,'')))||''
 const budget=q.match(/(?:預算|预算|低於|不超過|最多)\s*[$＄]?\s*(\d+)/)||q.match(/(\d+)\s*元?\s*(?:以下|以內|以内)/)
 const lower=q.match(/(?:至少|最低|高於)\s*[$＄]?\s*(\d+)/)||q.match(/(\d+)\s*元?\s*以上/)
 const learn=/種類|材質差異|材質比較|矿砂.*豆腐|礦砂.*豆腐|豆腐.*[礦矿]砂/.test(q)&&!/只看|只要|不要|改成|換成/.test(q)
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
 if(!(pref.length||brand||budget||lower||learn||type||clear||clearPrefs||clearType||clearBrand||sort||metric||cp||advice||/貓砂|猫砂/.test(q)))return false
 // Do not turn a contradictory instruction into a silently changed hard limit.
 if((types.length>1&&!learn&&!/改成|換成/.test(q))||(lower&&budget&&+lower[1]>+budget[1])){
   s.conflict={kind:'limits',text:'你指定的材質或價格範圍互相衝突，請選擇要保留的單一限制。原需求未改動。',options:types.map(t=>'只看'+t).concat(budget?['預算 '+budget[1]+' 元以下']:[])};s.dismissed='';return true
 }
 if(lower){s.conflict={kind:'price',text:'此原型只支援總價上限；請直接設定上限或清除預算。原需求未改動。',options:['取消預算','500 元以下']};s.dismissed='';return true}
 s.conflict=null;s.dismissed=''
 if(clearBrand)s.brand='';else if(brand){
   if(/(?:不要|移除|取消|不看)\s*(?:臭味滾|臭味滚|pidan|doter|貓砂王|獅王|飼糧倉|高精寵物|鐵鎚)/i.test(q)){
     if(s.brand===brand)s.brand='';else{s.conflict={kind:'brand',text:'此原型支援指定品牌，不會以排除指定品牌的要求反向套用品牌限制。可選擇不限品牌或指定其他品牌。',options:['不限品牌']};return true}
   }else s.brand=brand
 }
 if(clearType)s.type='';else if(type){
   if(/(?:不要|移除|取消|不看)\s*(?:豆腐砂|礦砂|混合砂|茶米砂)/.test(q)){
      if(s.type===type)s.type='';else{s.conflict={kind:'type',text:'此原型支援指定材質，不會將排除材質反向當成指定材質。請選擇想看的材質。',options:['不限材質',...['豆腐砂','礦砂','混合砂','茶米砂'].filter(x=>x!==type).map(x=>'只看'+x)]};return true}
   }else s.type=/改成|換成/.test(q)?prefKeys(q).length?type:types.at(-1):type
 }
 if(advice)s.advice=true
 if(cp)s.value=true
 if(budget){s.max=String(Number(budget[1]));s.priceSearch=true}
 if(sort){s.sort=sort;s.priceIntent=sort==='asc';s.priority=''}
 if(metric&&!clear){s.metric=metric;s.showUnits=true}
 if(clear){s.max='';s.priceSearch=false;s.priceIntent=false;s.sort='default';if(s.priority==='總價')s.priority=''}
 s.learn=learn
 if(clearPrefs)s.prefs=[]
 // Parse clauses separately. A negative clause must not negate a subsequent positive clause.
 const clauses=q.split(/[，,、。；;]|但是|但|而是/).map(x=>x.trim()).filter(Boolean)
 const requested=new Map()
 const mark=(k,add)=>{
   if(requested.has(k)&&requested.get(k)!==add){
     s.conflict={kind:'quality',text:'你同時提出要與不要「'+k+'」，請確認；原需求未改動。',options:['加上'+k,'移除'+k]};return false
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
       else if(s.prefs.length>1){s.conflict={kind:'replace',text:'你想將哪一項品質需求改成「'+after.join('、')+'」？我先保留原條件。',options:s.prefs.map(k=>'把'+k+'改成'+after.join('、'))};return true}
       for(const k of after)if(!mark(k,true))return true
       continue
     }
   }
   // Match removal only in the current clause. "不結塊" is a product pain point, not a cancellation.
   const remove=/移除|取消|不必|不需要|不用考慮|不在意|不用管|不要|不要求/.test(c)
   for(const k of prefKeys(c))if(!mark(k,!remove))return true
 }
 for(const [k,add] of requested){if(add&&!s.prefs.includes(k))s.prefs.push(k);else if(!add)s.prefs=s.prefs.filter(x=>x!==k)}
 // Clear explicit priority when the corresponding preference was removed.
 if(s.priority&&!s.prefs.includes(s.priority)&&s.priority!=='總價')s.priority=''
 if(pref.length===1&&/最在意|優先|最重要/.test(q)&&s.prefs.includes(pref[0])){s.priority=pref[0];s.sort='default';s.priceIntent=false}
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
function searchForm(q=''){
 return `<form id="search" class="searchform"><label class="inputbox"><input type="search" id="query" aria-label="搜尋商品" placeholder="搜尋貓砂、品牌或需求" value="${esc(q)}" required></label>${speechButton()}<button class="primary">搜尋</button></form><p id="speech-status" role="status" class="tiny muted" hidden></p>`
}
function home(){
 bar.innerHTML='<div class="head"><div class="brand"><span class="mark">選</span>貓砂選購助手</div><span class="version">V0.7.0</span></div>'
 page.innerHTML=`<div class="layout"><section class="panel"><h1>想找哪種貓砂？</h1><br>${searchForm()}<h3>試試這些搜尋</h3><div class="row">${['貓砂','低粉塵、凝結力好的貓砂','貓砂盆的尿味很重','低粉塵貓砂','臭味滾','豆腐砂','500 元以下的貓砂','混合砂','貓砂王','貓砂種類差異'].map(q=>btn('search:'+q,q,'chip')).join('')}</div></section>${source}</div>`
}
const opt=(map,value)=>Object.entries(map).map(([k,v])=>`<option value="${k}" ${value===k?'selected':''}>${v}</option>`).join('')
function chips(){
 const fields={brand:s.brand,type:s.type,max:s.max!==''?money(+s.max)+' 以下':''}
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


function cardPrice(p){if(p.price==null)return '<div class="unit">價格待核對</div>'
 const unit=p.unit!=null?money(p.unit)+'/kg':p.liter!=null?money(p.liter)+'/L':'單位價格待核對'
 return '<div class="pair"><span class="price">'+money(p.price)+'</span><span class="unit">'+unit+'</span></div>'+(p.offer?'<span class="tag warn">'+esc(p.offer)+'</span>':'')+(conditionalPrice(p)?'<div class="unit">優惠資格需確認</div>':'')
}
function price(p){return cardPrice(p)+'<div class="unit">'+(p.bag==null?'每份價格待核對':money(p.bag)+' / '+esc(p.qty))+'</div>'}
function focusKeys(all=false){
 const keys=all||!s.prefs.length?[...new Set([...s.prefs,...Object.keys(topics)])]:[...s.prefs]
 return keys.sort((a,b)=>Number(b===s.priority)-Number(a===s.priority))
}
// All 12 product snapshots lack an independently matched individual review.
// The prior 3,139-count ODOUT screenshot is not verified for the current SKU.
function experience(p,k){return p.verifiedReviews===true?p.notes?.[k]:null}
function claim(p,k){return facts[p.id]?.[k]||null}
function evidenceLine(p,k,full=false){
 const user=experience(p,k),ad=claim(p,k)
 const text=user?`<span class="tag">個別使用心得</span> ${esc(user)}`:''
 const spec=ad?`<span class="tag">商品宣稱</span> ${esc(ad)}`:''
 return `<div class="finding"><b>${esc(k)}</b> ${text||spec||'目前缺少相關資料'}${full&&user&&ad?'<br>'+spec:''}${full&&!user&&ad?'；尚無核對到此規格的個別心得。':''}</div>`
}
function conditionalPrice(p){return Boolean(p.member||/首購|會員|優惠券/.test(p.offer||''))}
function priceContext(p){return `${money(p.price)}${conditionalPrice(p)?'（需符合優惠資格）':''}`}
function cardNotes(p){
 if(!recommend())return ''
 const keys=s.prefs.length?focusKeys():s.advice||s.value?Object.keys(topics):[]
 const quality=keys.map(k=>evidenceLine(p,k)).join('')
 const pricing=s.value||s.priceIntent||s.priceSearch||s.showUnits?`<div class="finding"><b>組合成本</b> ${p.bag==null?'每份價格待核對':money(p.bag)+'／'+esc(p.qty)}；${p.unit!=null?money(p.unit)+'／kg':p.liter!=null?money(p.liter)+'／L':'單位價格待核對'}。${conditionalPrice(p)?'需符合優惠資格。':''}</div>`:''
 return `<div class="decision-note">${s.prefs.length?`<span class="tag match-status">${evidenceGroup(p)} (${coverage(p)}/${s.prefs.length})</span>`:''}${quality}${pricing}</div>`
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
const short=p=>'第 '+p.rank+' 款 '+p.brand
function priceRange(items,key,label){
 const known=items.filter(p=>p[key]!=null)
 if(!known.length)return `${label}：無可核對資料。`
 if(known.length===1)return `${label}：僅 ${esc(short(known[0]))} 有資料（${money(known[0][key])}），不作高低比較。`
 const lo=Math.min(...known.map(p=>p[key])),hi=Math.max(...known.map(p=>p[key]))
 return `${label}：${money(lo)}～${money(hi)}，價差 ${money(+(hi-lo).toFixed(2))}。${known.length<items.length?'其餘資料不足。':''}`
}
function tradeoff(items){
 const keys=focusKeys()
 const lines=keys.map(k=>{
 const content=items.map(p=>`<div>${esc(short(p))}：${claim(p,k)?'商品宣稱：'+esc(claim(p,k)):'目前缺少資料'}${experience(p,k)?'；心得：'+esc(experience(p,k)):''}</div>`).join('')
 return `<div class="finding"><b>${esc(k)}</b>${content}</div>`
 })
 const priceLines=[priceRange(items,'price','整組總價'),priceRange(items,'unit','每公斤'),priceRange(items,'liter','每公升')]
 const quantities=[...new Set(items.filter(p=>p.bag!=null).map(p=>p.qty))]
 for(const qty of quantities){const group=items.filter(p=>p.qty===qty);priceLines.push(priceRange(group,'bag','每'+qty)+'（組合份量可能不同）')}
 const prices=`<div class="finding"><b>價格與規格</b>${priceLines.map(x=>'<div>'+x+'</div>').join('')}<p class="sub">重量與容量不可混比；每份可能不同重量。部分優惠須會員、優惠券或首購資格。</p></div>`
 if(!s.prefs.length)lines.unshift(prices);else lines.push(prices)
 return `<section class="panel intentbox"><h2>差異與取捨</h2><p class="summary">以下比較由你選取的商品；數值與宣稱並非實測品質，沒有自動排名或勝出商品。${s.value?' CP 值仍需實際耐用與品質經驗，不能只看價差。':''}</p>${lines.join('')}<p class="footnote">酷澎參考價非即時，未含運。不同商品的價格不等於每次使用成本。</p></section>`
}
function stars(n){
 return '<span class="five" aria-hidden="true" style="--fill:'+Math.max(0,Math.min(100,n*20))+'%">★★★★★</span>'
}
function ratingLine(p){if(p.stars==null)return p.rating==null?'<div class="unit">評價待核對</div>':'<div class="unit">'+p.rating.toLocaleString('zh-TW')+' 則評價</div>';return '<div class="unit"><b class="stars">'+stars(p.stars)+' '+p.stars.toFixed(1)+'</b>（'+p.rating.toLocaleString('zh-TW')+'）</div>'}
function offerNotes(p){return cardNotes(p)}
function ratingSource(p){return ratingLine(p)}
function card(p){
 const on=s.selected.includes(p.id)
 return `<article class="prod" data-act="open:${p.id}"><a href="#product/${p.id}" data-act="open:${p.id}">${picture(p)}<div><h3>${p.name}</h3><div class="unit">${p.spec}</div>${cardPrice(p)}${s.metric!=='price'?`<strong class="tag">${s.metric==='bag'?'每'+p.qty:units[s.metric]} ${money(p[s.metric])}</strong>`:''}${ratingLine(p)}</div>${offerNotes(p)}</a><div class="actions"><button data-act="select:${p.id}" aria-pressed="${on}">${on?'已加入比較 ✓':'加入比較'}</button>${btn('open:'+p.id,'商品詳情 ›','ghost')}</div></article>`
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
let manual=''
function summary(){
 if(s.unknown||s.learn||s.original===criteria())return s.q
 const type=s.type||'貓砂'
 return [...s.prefs,(s.brand||'')+type,s.max!==''?s.max+' 元以下':''].filter(Boolean).join('、')
}
function infer(q){
 if(s.unknown)return 'new'
 if(/^(只看|再|幫我|加上|換成|改成|也要|不限|所有|移除|取消|不用|不要|不需要|不在意|把|將|清除)|也要|也想/.test(q))return 'add'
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
function speechButton(){return `<button type="button" data-act="voice" aria-label="語音輸入" class="speech">語音</button>`}
let activeSpeech=null
function voice(){
 if(s.view==='results'){begin();refreshMode()}
 const status=el('speech-status'),input=el('query')
 const inform=m=>{if(status){status.hidden=false;status.textContent=m}}
 if(activeSpeech){activeSpeech.stop?.();activeSpeech=null;inform('已停止語音輸入，請檢查文字後送出。');return}
 const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!Recognition){inform('這個瀏覽器不支援語音辨識，請使用文字或情境快捷選項。');input.focus();return}
 try{
  const r=new Recognition();activeSpeech=r;r.lang='zh-TW';r.interimResults=false;r.maxAlternatives=1
  const startState=s
  r.onstart=()=>inform('正在聆聽，完成後可先修改辨識文字。')
  r.onresult=e=>{if(s!==startState||!input.isConnected)return;input.value=e.results[0][0].transcript;if(s.view==='results')refreshMode();inform('請確認或修改文字，再送出。');input.focus()}
  r.onerror=e=>{inform(e.error==='not-allowed'||e.error==='service-not-allowed'?'未取得麥克風權限，可繼續使用文字。':'語音無法辨識，可繼續使用文字或快捷選項。')}
  r.onend=()=>{if(activeSpeech===r)activeSpeech=null; if(status&&!status.textContent)inform('未辨識文字，請手動輸入。')}
  r.start();inform('等待瀏覽器的麥克風權限。')
 }catch(e){activeSpeech=null;inform('語音未能啟動，請使用文字或快捷選項。');input.focus()}
}
function resultHeader(){
 return `<div class="head">${btn('back','←','back')}<form id="search" class="searchform"><label class="inputbox"><input type="search" id="query" aria-label="搜尋商品或追加需求" autocomplete="off" aria-controls="choices" aria-expanded="false" value="${esc(summary())}"></label>${speechButton()}<button id="action" class="primary">搜尋</button></form></div>
 <div id="choices" hidden><div class="switch">${btn('mode:add','追加需求')}${btn('mode:new','重新搜尋')}${btn('cancel','取消','ghost small')}</div><p id="hint" role="status" class="sub"></p><div id="ideas" class="chips"></div><p id="speech-status" role="status" class="tiny muted" hidden></p></div>`
}
function clarification(items){
 const related=s.prefs.length?items.filter(p=>coverage(p)>0).length:items.length
 const reason=s.conflict?'conflict':items.length===0?'empty':related<=1?'few':''
 if(!reason||s.dismissed===reason||s.dismissed==='all')return ''
 const text=s.conflict?s.conflict.text:reason==='empty'?`目前沒有符合「${scopeName()}」的已知商品。${s.max!==''?'未核對價格的商品不列入預算結果。':''} 你要調整哪個條件？`:'相關證據較少，你可以調整需求，或直接繼續查看目前候選。'
 const opts=s.conflict?s.conflict.options||[]:[...(s.max!==''?['取消預算']:[]),...(s.brand?['不限品牌']:[]),...(s.type?['不限材質']:[]),...s.prefs.map(k=>'移除'+k)]
 return `<section class="panel clarification" aria-label="情境追問"><h2>${reason==='conflict'?'需要確認需求':'要調整需求嗎？'}</h2><p class="sub">${esc(text)}</p><div class="row">${opts.map(q=>btn('clarify:'+q,q,'chip')).join('')}${btn('editIntent','自行輸入')}${btn('voice','語音輸入')}${btn('dismiss:'+reason,'略過','ghost')}</div></section>`
}
function results(){
 if(s.priority!=='總價'&&!s.prefs.includes(s.priority))s.priority=''
 const count=[s.brand,s.type,s.max,...s.prefs].filter(Boolean).length
 const items=list(),tags=chips(),note=[s.notice,quote(items)].filter(Boolean).join(' ')
 bar.innerHTML=resultHeader()
 page.innerHTML=`<section class="searchpanel toolbar"><div class="source-meta">酷澎商品 · 共 12 款 · 優惠及評價非即時</div>${intro(items)}${recommend()?'':`<div class="tools"><span class="sub" role="status">${items.length} 件商品</span><select aria-label="排序" id="sort">${opt(sortNames,s.sort)}</select>${btn('filter',count?'篩選 ('+count+')':'篩選')}</div>`}${tags?`<div class="chips">${tags}</div>`:''}${recommend()?`<div class="row">${btn('filter','調整需求','ghost small')}</div>`:''}${note?`<div role="status" class="summary">${note}</div>`:''}${s.showUnits?metrics():''}</section>
 <div class="layout">${s.learn?learn():''}${clarification(items)}${items.length?`<div class="recommend">${items.map(card).join('')}</div>`:`<section class="panel empty"><h2>${s.unknown?'目前只支援貓砂搜尋':recommend()?'試試放寬條件':'沒有符合條件的商品'}</h2>${s.max!==''?btn('remove:max','移除預算限制'):''}${recommend()?btn('filter','調整篩選','primary'):btn('all','查看全部貓砂','primary')}</section>`}${source}</div>`
 dock.hidden=!s.selected.length
 dock.innerHTML=`<div class="bottom-inner">${s.selected.length?`<button class="compare-action" data-act="compare" ${s.selected.length<2?'disabled':''}>${s.selected.length<2?'已選 1 件，再選 1 件比較':'比較已選的 '+s.selected.length+' 件商品'}</button>`:''}</div>`
}
function show(title,html){
 sheet.innerHTML=`<div class="headrow"><h2 id="caption">${title}</h2>${btn('close','關閉')}</div>${html}`
 sheet.showModal();sheet.scrollTop=0
}
function filter(){
 const select=(name,title,values)=>`<label>${title}<select name="${name}">${opt({'':'不限',...Object.fromEntries(values.map(v=>[v,v]))},s[name])}</select></label>`
 show('篩選商品',`<form id="filters">${select('brand','品牌',[...new Set([...Object.values(brands),'輕植系'])])}${select('type','材質',['豆腐砂','礦砂','混合砂','茶米砂'])}
 <label>總價上限（NT$）<input class="field" name="max" type="number" inputmode="numeric" min="0" placeholder="不限" value="${s.max}"></label>
 <strong>品質偏好</strong><p class="sub">標示依據，不排除缺少資料的商品。</p><div class="row">${Object.keys(topics).map(k=>`<label><input name="pref" type="checkbox" value="${k}" ${s.prefs.includes(k)?'checked':''}> ${k}</label>`).join('')}</div>
 <div class="headrow">${btn('clearForm','清除條件')}<button class="primary">套用篩選</button></div></form>`)
}
function detail(p){
 bar.innerHTML=`<div class="head">${btn('back','← 搜尋結果','small')}<b>商品詳情</b><span class="version">V0.7.0</span></div>`
 
 page.innerHTML=`<div class="layout"><section class="panel">${picture(p,true)}<h1>${p.name}</h1>${price(p)}${ratingSource(p)}
 <div class="metric"><strong>品牌</strong>${brands[p.id]}</div><div class="metric"><strong>材質</strong>${p.type}</div><div class="metric"><strong>規格</strong>${p.spec}</div>
 <p class="footnote">${productInfo(p)}${p.member?'此為 WOW 會員價，需確認資格。':''}</p></section>
 ${concern(p)}<section class="panel"><h2>使用者心得</h2>${feedback(p)}</section>${source}${btn('back','返回搜尋結果','full')}</div>`
}
function compare(){
 const items=s.selected.map(id=>products[id]).filter(Boolean)
 if(items.length<2)return
 show('已選商品比較',tradeoff(items)+items.map(p=>`<section class="panel"><h3>${p.name}</h3>${price(p)}<p class="sub">${p.spec}</p>${btn('select:'+p.id,'移出比較')}</section>`).join(''))
}
function render(){
 if(activeSpeech){activeSpeech.abort?.();activeSpeech=null}
 sheet.close();dock.hidden=true;dock.innerHTML=''
 if(s.view==='home')home()
 else if(s.view==='results')results()
 else detail(products[s.id])
 document.title=(s.view==='home'?'貓砂選購助手':s.view==='results'?s.q+' 搜尋結果':products[s.id].name)+'｜V0.7.0'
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
  s.prefs=data.getAll('pref');if(s.max!=='')s.priceSearch=true;s.conflict=null;s.dismissed='';s.notice='';update();return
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
 case 'voice':return voice()
 case 'editIntent':begin();manual='add';refreshMode();el('query').focus();return
 case 'clarify':if(!parse(k))s.notice='請調整需求。';return update()
 case 'dismiss':s.conflict=null;s.dismissed=k==='conflict'?'all':k;return update()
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
 case 'pref':s.prefs=s.prefs.filter(x=>x!==k);s.dismissed='';s.conflict=null;break
 case 'remove':s[k]='';s.conflict=null;s.dismissed='';if(k==='max')s.priceSearch=false;break
 case 'all':return go({...blank(),session:s.session,view:'results',q:'貓砂',selected:s.selected},'#all')
 case 'reset':s={...blank(),view:'results',q:'貓砂',selected:s.selected};break
 default:return
 }
 s.notice='';update()
})
save();render()

