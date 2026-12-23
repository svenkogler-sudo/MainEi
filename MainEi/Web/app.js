'use strict';
const $=id=>document.getElementById(id), KEY='kogler-mainei-v1', keys=['stalls','animals','cash','customers','eggs','moves','health','feed','orders','subs','docs','profile'];
const blank=()=>Object.fromEntries(keys.map(k=>[k,[]]));const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>{let d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};const date=s=>s?String(s).split('-').reverse().join('.'):'–';const n=v=>Number(v)||0;const fmt=v=>new Intl.NumberFormat('de-DE',{maximumFractionDigits:2}).format(v);const euro=v=>new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'}).format(v/100);const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);const entry=(x)=>({...x,id:uid(),created:Date.now()});
function migrate(p){if(!p||!['stalls','animals','cash','customers'].every(k=>Array.isArray(p[k])))throw Error('Keine gültigen MainEi-Daten');let out=blank();for(let k of keys){if(p[k]!==undefined){if(!Array.isArray(p[k])||p[k].some(x=>!x||typeof x.id!=='string')||new Set(p[k].map(x=>x.id)).size!==p[k].length)throw Error('Ungültige Einträge: '+k);out[k]=p[k]}}for(let r of out.stalls)if(typeof r.name!=='string')throw Error('Ungültiger Stall');for(let r of out.animals)if(typeof r.name!=='string'||!Number.isInteger(r.count)||r.count<0)throw Error('Ungültiger Tierbestand');for(let r of out.cash)if(typeof r.title!=='string'||typeof r.date!=='string'||!Number.isSafeInteger(r.cents)||r.cents<=0||!['Einnahme','Ausgabe'].includes(r.type))throw Error('Ungültige Kassenbuchung');for(let r of out.customers)if(typeof r.name!=='string')throw Error('Ungültiger Kunde');for(let r of out.eggs)if(typeof r.date!=='string'||!Number.isInteger(r.qty)||r.qty<0||!Number.isInteger(r.hens)||r.hens<0)throw Error('Ungültige Eiererfassung');for(let r of out.feed)if(typeof r.product!=='string'||!Number.isFinite(r.kg)||r.kg<=0||!['Zugang','Verbrauch'].includes(r.type))throw Error('Ungültige Futterbuchung');for(let r of [...out.orders,...out.subs])if(!Number.isSafeInteger(r.qty)||r.qty<=0||!Number.isSafeInteger(r.unitCents)||r.unitCents<=0)throw Error('Ungültige Bestellung / Abo');return out}
let syncMeta=null;let db=blank(),storageOK=true,blocked=false,view='home',editing=null,search='',period=today().slice(0,7),yearMode=false,theme='system',busy=false,orderTab='active';try{let raw=window.__mainEiSaved!==undefined?window.__mainEiSaved:localStorage.getItem(KEY);if(raw){let parsed=JSON.parse(raw);db=migrate(parsed);syncMeta=parsed._sync||null}}catch(e){blocked=true;storageOK=false}try{theme=localStorage.getItem('mainei-theme')||'system'}catch(e){}
const find=(k,id)=>db[k].find(r=>r.id===id);const name=(k,id)=>find(k,id)?.name||'–';const countStall=id=>db.animals.filter(a=>a.stall===id).reduce((s,a)=>s+n(a.count),0);const hens=id=>db.animals.filter(a=>a.stall===id&&/legehenn|huhn|hühner|henne/i.test(a.species||'')).reduce((s,a)=>s+n(a.count),0);const cashTotal=a=>a.reduce((s,x)=>{s[x.type==='Einnahme'?'in':'out']+=n(x.cents);return s},{in:0,out:0});const orderTotal=o=>n(o.qty)*n(o.unitCents);const due=o=>!o.cashId&&o.status!=='Storniert';const feedStock=product=>db.feed.filter(x=>x.product.trim().toLowerCase()===product.trim().toLowerCase()).reduce((s,x)=>s+(x.type==='Zugang'?1:-1)*n(x.kg),0);const eggRate=a=>{let h=a.reduce((s,x)=>s+n(x.hens),0);return h?fmt(a.reduce((s,x)=>s+n(x.qty),0)/h*100)+' %':'–'};const eggSum=a=>a.reduce((s,x)=>s+n(x.qty),0);const profile=()=>db.profile[0]||{};
async function persist(next, meta=syncMeta?{...syncMeta,dirty:true}:null){if(blocked)throw Error('Vorhandene Daten konnten nicht gelesen werden. Keine Änderungen möglich.');let raw=JSON.stringify({...next,_sync:meta});if(window.webkit?.messageHandlers?.maineiSave)await window.webkit.messageHandlers.maineiSave.postMessage(raw);else localStorage.setItem(KEY,raw);db=next;syncMeta=meta;storageOK=true;window.mainEiCloud?.paint()}async function change(fn){if(busy){toast("Synchronisierung läuft – bitte erneut versuchen.");return false}busy=true;try{let next=JSON.parse(JSON.stringify(db));fn(next);await persist(next);render();toast('Gespeichert');window.mainEiCloud?.schedule();return true}catch(e){storageOK=false;alert(e.message||'Speichern fehlgeschlagen.');return false}finally{busy=false}}let timeout;function toast(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(timeout);timeout=setTimeout(()=>$('toast').hidden=true,2400)}
const paths={home:'<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-6h6v6"/>',stalls:'<path d="M3 21V9l9-6 9 6v12zM8 21V11h8v10M8 15h8"/>',animals:'<path d="M12 2C7 2 4 12 4 15a8 8 0 0 0 16 0c0-3-3-13-8-13Z"/>',cash:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18m-5 5h2"/>',customers:'<circle cx="9" cy="7" r="3"/><path d="M2 21v-3a7 7 0 0 1 14 0v3M17 4a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 5v2"/>',more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',chart:'<path d="M3 3v18h18M7 16l5-6 4 3 5-7"/>',feed:'<path d="M8 3h8l-1 5 5 8v5H4v-5l5-8zM9 8h6"/>',health:'<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',doc:'<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/>'};const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${paths[k]||paths.doc}</svg>`;
const labels={home:'Übersicht',stalls:'Ställe',animals:'Tiere',cash:'Kasse',customers:'Kunden',eggs:'Eierproduktion',moves:'Tierbewegungen',health:'Gesundheit',feed:'Futter',orders:'Bestellungen & Verkauf',subs:'Eier-Abos',docs:'Rechnungen & Lieferscheine',reports:'Auswertungen',settings:'Einstellungen & Daten',more:'Weitere Bereiche',profile:'Betriebsdaten',farmActions:'Ställe & Tiere',cashActions:'Kasse & Verkauf',tomorrowMenu:'Abos für morgen',dueSubMenu:'Heute fällige Abos',weekSubMenu:'Eier-Abos kommende Woche',openPayments:'Offene Zahlungen'};
const singular={stalls:'Stall',animals:'Tiergruppe',cash:'Buchung',customers:'Kunde',eggs:'Eiererfassung',moves:'Tierbewegung',health:'Gesundheitseintrag',feed:'Futterbuchung',orders:'Bestellung / Verkauf',subs:'Eier-Abo',profile:'Betriebsdaten'};
const add=k=>`<button class="primary" data-add="${k}">+ Erfassen</button>`;const heading=(k,sub='',action='')=>`<div class="heading"><div><h1>${labels[k]}</h1><p class="muted">${esc(sub)}</p></div>${action}</div>`;const button=(k,text=labels[k])=>`<button data-view="${k}">${esc(text)}</button>`;const metric=(k,value,label)=>`<div class="metric">${icon(k)}<b>${esc(value)}</b><small>${esc(label)}</small></div>`;const cards=(...x)=>`<div class="cards">${x.join('')}</div>`;
const group={stalls:['stalls','eggs','feed'],animals:['animals','moves','health'],cash:['cash','orders','docs','reports'],customers:['customers','orders','subs','docs']};function chips(k){let g=Object.values(group).find(a=>a.includes(k));return g?`<div class="chips">${g.map(x=>`<button data-view="${x}" class="${x===k?'active':''}">${esc(labels[x])}</button>`).join('')}</div>`:''}function nav(){let parent=Object.keys(group).find(k=>group[k].includes(view));if(['customers','cash','stalls','animals'].includes(view))parent=view;if(['farmActions','cashActions','dueSubMenu','tomorrowMenu','weekSubMenu','openPayments'].includes(view))parent='home';$('nav').innerHTML=['home','stalls','animals','cash','customers'].map(k=>`<button class="${view===k||parent===k?'active':''}" data-view="${k}">${icon(k)}${labels[k]}</button>`).join('')}
function setView(k){if(k!==view)orderTab='active';view=k;search='';render();window.scrollTo(0,0)}function empty(){return '<div class="panel empty">Noch keine passenden Einträge vorhanden.</div>'}function record(title,sub,body='',buttons='',amount=''){return `<article class="record"><div class="recordhead"><div><b>${esc(title)}</b><br><small>${esc(sub)}</small></div>${amount?`<strong class="amount">${esc(amount)}</strong>`:''}</div>${body}${buttons?`<div class="actions">${buttons}</div>`:''}</article>`}const edit=(k,x)=>`<button data-edit="${k}" data-id="${esc(x.id)}">Bearbeiten</button>`;const del=(k,x)=>`<button class="danger" data-del="${k}" data-id="${esc(x.id)}">Löschen</button>`;const act=(a,x,t)=>`<button data-action="${a}" data-id="${esc(x.id)}">${esc(t)}</button>`;const notes=x=>x.notes?`<p class="muted">${esc(x.notes)}</p>`:'';const searchbar=()=>`<div class="toolbar"><input type="search" id="search" placeholder="Einträge suchen …" value="${esc(search)}" aria-label="Suchen"></div>`;
// Ein Abo-Termin zählt erst als erledigt, wenn eine zugehörige Bestellung existiert.
function validSubDay(day){if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))return false;let d=new Date(day+'T12:00:00');return !Number.isNaN(d.getTime())&&d.getFullYear()===Number(day.slice(0,4))&&d.getMonth()+1===Number(day.slice(5,7))&&d.getDate()===Number(day.slice(8,10))}
function nextSubDay(sub,orders){
  if(!validSubDay(sub.next)||!['Wöchentlich','Alle 2 Wochen','Monatlich'].includes(sub.interval))return '';
  const booked=new Set(orders.filter(o=>o.subId===sub.id&&o.status!=='Storniert').map(o=>o.subDue||o.delivery));
  let day=sub.next;
  // Auch bereits archivierte/gelieferte Bestellungen zählen. Alte Einträge nutzen das Lieferdatum.
  while(booked.has(day)){let following=advance({...sub,next:day});if(!validSubDay(following)||following<=day)return '';day=following}
  return day;
}
function dueSubs(state=db,now=today()){
  return state.subs.filter(s=>s.active==='Aktiv').map(sub=>({sub,day:nextSubDay(sub,state.orders)})).filter(x=>x.day&&x.day<=now).sort((a,b)=>a.day.localeCompare(b.day));
}
function subOrderButton(sub,day,onlyDue=false){return day?`<button class="primary" data-action="suborder" data-id="${esc(sub.id)}" data-sub-day="${esc(day)}"${onlyDue?' data-only-due="1"':''}>Bestellung erzeugen</button>`:''}
function dueSubsPanel(now=today()){
  const rows=dueSubs(db,now),overdue=rows.filter(x=>x.day<now).length;
  return `<section class="panel" aria-label="Heute fällige Abos"><h2>Heute fällige Abos</h2>${rows.length?`<p><b>${fmt(rows.length)} ${rows.length===1?'Abo fällig':'Abos fällig'}</b> · ${fmt(rows.reduce((sum,x)=>sum+n(x.sub.qty),0))} Eier für die jeweils nächste Lieferung${overdue?` · ${fmt(overdue)} überfällig`:''}</p>${rows.map(({sub,day})=>record(name('customers',sub.customer),`${day<now?'Überfällig seit':'Heute fällig'} · ${date(day)} · ${sub.interval}`,`<p>${fmt(sub.qty)} Eier · ${euro(sub.qty*sub.unitCents)} · ${esc(subPayment(sub)||unknownPayment)}</p>`,subOrderButton(sub,day,true))).join('')}<p class="muted"><small>Nach dem Erzeugen wird der nächste Termin nach dem Abo-Rhythmus berechnet. Bei Rückstand erscheint der nächste noch offene Termin.</small></p>`:'<p>✓ Keine fälligen Abos ohne Bestellung.</p>'}${button('subs','Alle Abos anzeigen')}</section>`;
}
// Kommende Kalenderwoche: Montag bis Sonntag, unabhängig vom heutigen Wochentag.
function nextWeekRange(now=today()){
  const d=new Date(now+'T12:00:00');
  d.setDate(d.getDate()+7-(d.getDay()+6)%7);
  const localDay=x=>[x.getFullYear(),String(x.getMonth()+1).padStart(2,'0'),String(x.getDate()).padStart(2,'0')].join('-');
  const start=localDay(d);d.setDate(d.getDate()+6);
  return {start,end:localDay(d)};
}
function missingWeekSubs(state=db,now=today()){
  const {start,end}=nextWeekRange(now),rows=[];
  for(const sub of state.subs){
    if(sub.active!=='Aktiv'||!validSubDay(sub.next)||!['Wöchentlich','Alle 2 Wochen','Monatlich'].includes(sub.interval))continue;
    const booked=new Set(state.orders.filter(o=>o.subId===sub.id&&o.status!=='Storniert').map(o=>o.subDue||o.delivery));
    // Auch bei Rückstand die Termine der kommenden Woche anzeigen.
    for(let day=sub.next;day<=end;){
      if(day>=start&&!booked.has(day))rows.push({sub,day});
      const following=advance({...sub,next:day});
      if(!validSubDay(following)||following<=day)break;
      day=following;
    }
  }
  return rows.sort((a,b)=>a.day.localeCompare(b.day)||a.sub.id.localeCompare(b.sub.id));
}
function weekSubsPanel(now=today()){
  const {start,end}=nextWeekRange(now),rows=missingWeekSubs(db,now);
  return `<section class="panel" aria-label="Abos kommende Woche"><h2>Eier-Abos kommende Woche</h2><p class="muted">${date(start)} – ${date(end)}</p>${rows.length?`<p><b>${fmt(rows.length)} ${rows.length===1?'Bestellung fehlt':'Bestellungen fehlen'}</b> · ${fmt(rows.reduce((sum,x)=>sum+n(x.sub.qty),0))} Eier</p>${rows.map(({sub,day})=>record(name('customers',sub.customer),date(day)+' · '+sub.interval,`<p>${fmt(sub.qty)} Eier · ${euro(sub.qty*sub.unitCents)} · ${esc(subPayment(sub)||unknownPayment)}</p>`,`<button data-action="weekSubOrder" data-id="${esc(sub.id)}" data-sub-day="${esc(day)}" data-week-start="${esc(start)}">Bestellung erzeugen</button>`)).join('')}<button class="primary" data-action="weekSubOrders" data-week-start="${esc(start)}">Alle für diese Woche erstellen</button>`:'<p>✓ Keine fehlenden Abo-Bestellungen für die kommende Woche.</p>'}</section>`;
}
// Die Kennzahlen behalten ihr Karten-Layout, sind aber echte, bedienbare Buttons.
function actionMetric(k,value,label,kind,target,actionLabel){
  const attr=kind==='add'?'data-add':'data-view';
  return `<button type="button" class="metric" ${attr}="${esc(target)}" aria-label="${esc(label+': '+value+'. '+actionLabel)}" style="width:100%;min-width:0;text-align:left;font:inherit;cursor:pointer;position:relative;white-space:normal;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start">${icon(k)}<span aria-hidden="true" style="position:absolute;top:10px;right:13px;font-size:1.35rem;opacity:.65">›</span><b>${esc(value)}</b><small>${esc(label)}</small></button>`;
}
function subNotice(k,text){
  return `<button type="button" data-view="${esc(k)}" style="display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;text-align:left;white-space:normal;min-height:44px;font-size:14px;padding:10px 12px"><span>${esc(text)}</span><span aria-hidden="true">›</span></button>`;
}
function homeSubNotices(now=today()){
  const due=dueSubs(db,now).length,week=missingWeekSubs(db,now).length;
  return due||week?`<div style="display:grid;gap:8px;margin-top:12px">${due?subNotice('dueSubMenu',due+' '+(due===1?'Abo fällig':'Abos fällig')+' – heute / überfällig'):''}${week?subNotice('weekSubMenu',week+' '+(week===1?'Bestellung fehlt':'Bestellungen fehlen')+' – kommende Woche'):''}</div>`:'';
}
function overviewBack(){return '<button type="button" data-view="home">‹ Übersicht</button>'}
function farmActions(){
  return heading('farmActions','',overviewBack())+`<div class="panel quick">${button('stalls','Ställe anzeigen')}${button('animals','Tiere anzeigen')}<button data-add="moves">${icon('animals')}Tierbewegung erfassen</button><button data-add="feed">${icon('feed')}Futter buchen</button><button data-add="health">${icon('health')}Impfung / Medikament</button></div>`;
}
function cashActions(){
  return heading('cashActions','',overviewBack())+`<div class="panel quick">${button('cash','Kassenbuch anzeigen')}<button data-add="cash">${icon('cash')}Zahlung erfassen</button><button data-add="orders">${icon('animals')}Eier verkaufen / Bestellung</button>${button('orders','Bestellungen anzeigen')}${button('reports','Auswertungen')}</div>`;
}
function dueSubMenu(){return '<div class="actions">'+overviewBack()+'</div>'+dueSubsPanel()}
function weekSubMenu(){return '<div class="actions">'+overviewBack()+'</div>'+weekSubsPanel()}
function openPayments(){
  const rows=db.orders.filter(due),groups=unpaidCustomerGroups(rows);
  return heading('openPayments',fmt(groups.length)+' Kundengruppen · '+fmt(rows.length)+' offene Aufträge · '+euro(rows.reduce((sum,o)=>sum+orderTotal(o),0)),overviewBack())+
    '<p class="muted">Alle offenen Zahlungen pro Kunde zusammengefasst. Antippen für die einzelnen Lieferungen.</p>'+unpaidCustomerList(rows,false,'all');
}
function tomorrowPlan(now=today(),state=db){
  const d=new Date(now+'T12:00:00');
  d.setDate(d.getDate()+1);
  const day=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  // Bereits erstellte Abo-Bestellungen haben Vorrang vor der Termin-Vorschau.
  // Das tatsächliche Lieferdatum kann vom ursprünglichen Abo-Termin abweichen.
  const rows=new Map(),covered=new Set();
  const subsById=new Map(state.subs.map(s=>[s.id,s]));
  const customerKey=(customer,subId)=>customer?'customer:'+customer:'sub:'+subId;
  for(const o of state.orders){
    if(!o.subId)continue;
    const sub=subsById.get(o.subId),customer=o.customer||sub?.customer;
    const key=customerKey(customer,o.subId);
    const delivery=o.delivery||o.subDue;
    if(delivery===day||o.subDue===day)covered.add(key);
    if(o.status!=='Offen'||delivery!==day)continue;
    const row=rows.get(key)||{customer,qty:0,info:'Bestellung offen'};
    row.qty+=n(o.qty);
    rows.set(key,row);
  }
  for(const sub of state.subs){
    if(sub.active!=='Aktiv')continue;
    const key=customerKey(sub.customer,sub.id);
    // Pro Kunde gibt es laut Abo-Verwaltung nur ein Abo.
    if(covered.has(key)||rows.has(key))continue;
    if(!validSubDay(sub.next)||!['Wöchentlich','Alle 2 Wochen','Monatlich'].includes(sub.interval))continue;
    let next=sub.next;
    while(next<day){
      const after=advance({...sub,next});
      if(!validSubDay(after)||after<=next)break;
      next=after;
    }
    if(next===day)rows.set(key,{customer:sub.customer,qty:sub.qty,info:'Noch keine Bestellung'});
  }
  const list=[...rows.values()];
  return {day,rows:list,qty:eggSum(list)};
}
function tomorrowSummary({rows,qty}){
  return rows.length?fmt(rows.length)+(rows.length===1?' Abo':' Abos')+' · '+fmt(qty)+(qty===1?' Ei':' Eier')+' vorbereiten':'Morgen keine Abos fällig';
}
function tomorrowCard(){
  const plan=tomorrowPlan();
  return `<button type="button" class="hero" data-view="tomorrowMenu" style="width:100%;display:flex;align-items:center;justify-content:space-between;text-align:left;white-space:normal;color:inherit;font:inherit;cursor:pointer;gap:12px">
  <span><strong style="display:block;font-size:1.35rem;margin-bottom:6px">Abos für morgen</strong><span class="muted">${date(plan.day)}</span><strong style="display:block;margin-top:8px">${tomorrowSummary(plan)}</strong></span>
  <span aria-hidden="true" style="font-size:1.6rem">›</span></button>`;
}
function tomorrowMenu(){
  const plan=tomorrowPlan();
  const customerName=r=>name('customers',r.customer);
  return '<div class="actions">'+overviewBack()+'</div>'+heading('tomorrowMenu',date(plan.day))+
    '<div class="panel"><strong>'+tomorrowSummary(plan)+'</strong></div>'+
    plan.rows.sort((a,b)=>customerName(a).localeCompare(customerName(b),'de')).map(r=>
      record(customerName(r),r.info,'','',fmt(r.qty)+(r.qty===1?' Ei':' Eier'))).join('')+
    '<div class="actions">'+button('subs')+button('orders','Bestellungen')+'</div>';
}
let overviewDay=today();
function refreshOverviewDay(){
  if(overviewDay!==today()&&['home','tomorrowMenu'].includes(view))render();
}
document.addEventListener('visibilitychange',refreshOverviewDay);
window.addEventListener('pageshow',refreshOverviewDay);
setInterval(refreshOverviewDay,30000);

function home(){
  let a=db.eggs.filter(x=>x.date===today()),t=cashTotal(db.cash),open=db.orders.filter(due);
  return heading('home',date(today()))+tomorrowCard()+
  cards(actionMetric('animals',fmt(eggSum(a)),'Eier heute','add','eggs','Eier erfassen'),actionMetric('chart',eggRate(a),'Legeleistung heute','view','eggs','Eierproduktion anzeigen'),actionMetric('stalls',db.stalls.length+' / '+fmt(db.animals.reduce((s,x)=>s+n(x.count),0)),'Ställe / Tiere','view','farmActions','Aktionen öffnen'),actionMetric('cash',euro(t.in-t.out),'Kassenstand','view','cashActions','Kasse und Verkauf öffnen'),actionMetric('customers',db.customers.length,'Kunden','view','customers','Kunden anzeigen'),actionMetric('doc',euro(open.reduce((s,x)=>s+orderTotal(x),0)),'Offene Zahlungen','view','openPayments','Offene Zahlungen anzeigen'))+homeSubNotices();
}
function more(){return heading('more','Alle Funktionen auf einen Blick.')+`<div class="panel quick">${['eggs','moves','health','feed','orders','subs','docs','reports','settings'].map(k=>button(k)).join('')}</div>`}
// Lieferbedarf wird nur aus den Bestellungen berechnet; Zahlungen bleiben unabhängig.
function dailyEggDemand(orders){
  const days=new Map();
  for(const order of orders){
    if(!['Offen','Geliefert'].includes(order.status))continue;
    const day=orderDay(order);
    if(!day)continue;
    if(!days.has(day))days.set(day,{day,planned:0,delivered:0,open:0,customers:new Map()});
    const row=days.get(day),qty=n(order.qty);
    row.planned+=qty;
    if(order.status==='Geliefert')row.delivered+=qty;else row.open+=qty;
    const customer=order.customer||'';
    if(!row.customers.has(customer))row.customers.set(customer,{customer,planned:0,delivered:0,open:0});
    const person=row.customers.get(customer);
    person.planned+=qty;
    if(order.status==='Geliefert')person.delivered+=qty;else person.open+=qty;
  }
  return [...days.values()].sort((a,b)=>a.day.localeCompare(b.day));
}
function eggDemandPanel(orders,now=today()){
  const days=dailyEggDemand(orders),open=days.reduce((sum,d)=>sum+d.open,0),todayOpen=days.find(d=>d.day===now)?.open||0,overdue=days.filter(d=>d.day<now).reduce((sum,d)=>sum+d.open,0);
  const customerName=c=>c.customer?(find('customers',c.customer)?.name||'Unbekannter Kunde'):'Barverkauf';
  const customerRows=d=>[...d.customers.values()].sort((a,b)=>customerName(a).localeCompare(customerName(b),'de')).map(c=>
    `<div style="padding:12px 0;border-top:1px solid currentColor;border-color:rgba(128,128,128,.25)"><div class="recordhead"><div><b>${esc(customerName(c))}</b><br><small>${fmt(c.open)} offen · ${fmt(c.delivered)} geliefert</small></div><strong class="amount">${fmt(c.planned)} ${c.planned===1?'Ei':'Eier'}</strong></div></div>`).join('');
  const line=d=>`<details class="record"><summary style="cursor:pointer;list-style:none"><div class="recordhead"><div><b>${esc(date(d.day))}</b> ${d.day===now?'<span class="pill">Heute</span>':d.day<now&&d.open?'<span class="pill negative">Überfällig</span>':''}<br><small>${fmt(d.planned)} bestellt · ${fmt(d.delivered)} geliefert</small></div><strong class="amount">${fmt(d.open)} Eier</strong></div><div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><small>${d.open?'Noch benötigt':'Alles geliefert'}</small><small>Kundenübersicht <span aria-hidden="true">▾</span></small></div></summary><div style="margin-top:12px" aria-label="Kunden und Eiermengen am ${esc(date(d.day))}">${customerRows(d)}</div></details>`;
  const current=days.filter(d=>d.day>=now||d.open>0),past=days.filter(d=>d.day<now&&d.open===0);
  return `<section class="panel" aria-label="Täglicher Eierbedarf"><h2>Eierbedarf nach Liefertag</h2><p class="muted">Noch benötigte Eier für alle offenen Lieferungen – unabhängig vom Zahlungsstatus.</p>${cards(metric('animals',fmt(todayOpen),'Heute noch benötigt'),metric('animals',fmt(open),'Insgesamt noch offen'))}${overdue?`<div class="notice warn">${fmt(overdue)} Eier aus vergangenen Liefertagen sind noch offen.</div>`:''}${current.map(line).join('')||'<p class="muted">Keine offenen oder bevorstehenden Liefertage.</p>'}${past.length?`<details><summary>Vergangene, erledigte Liefertage (${fmt(past.length)})</summary>${past.slice().reverse().map(line).join('')}</details>`:''}<p class="muted"><small>Ohne Liefertermin zählt das Bestelldatum. Stornierungen zählen nicht. Eier-Abos werden berücksichtigt, sobald daraus eine Bestellung erzeugt wurde.</small></p></section>`;
}
function orderCompleted(o){return o.status==='Geliefert'&&!!o.cashId}
// Das Archiv ist eine dynamische Ansicht. Dadurch erscheinen auch bisherige
// vollständige Aufträge sofort dort, ohne Daten oder Kassenbuch zu verändern.
function orderArchived(o){return orderCompleted(o)}
function orderUnpaidDelivered(o){return o.status==='Geliefert'&&due(o)}
function orderTabFor(o){return orderArchived(o)?'archive':orderUnpaidDelivered(o)?'unpaid':'active'}
function normalizedOrderDate(value){
  const v=String(value||'').trim();
  let day='';
  if(/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(v))day=v.slice(0,10);
  else{const match=/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(v);if(match)day=match[3]+'-'+match[2].padStart(2,'0')+'-'+match[1].padStart(2,'0')}
  return validSubDay(day)?day:'';
}
const orderDay=o=>normalizedOrderDate(o.delivery)||normalizedOrderDate(o.date);
function newestDeliveryFirst(a,b){return orderDay(b).localeCompare(orderDay(a))||normalizedOrderDate(b.date).localeCompare(normalizedOrderDate(a.date))||n(b.created)-n(a.created)||String(a.id||'').localeCompare(String(b.id||''))}
function nextDeliveryFirst(a,b){
  const first=orderDay(a),second=orderDay(b);
  if(!first&&second)return 1;
  if(first&&!second)return -1;
  return first.localeCompare(second)||newestDeliveryFirst(a,b);
}
function orderActions(x,b){
  const erase=`<button class="danger" data-del="orders" data-id="${esc(x.id)}">Fehleingabe löschen</button>`;
  if(orderArchived(x))return act('invoice',x,'Rechnung')+act('delivery',x,'Lieferschein')+erase;
  return (due(x)?act('pay',x,'Zahlung buchen'):'')+(x.status==='Offen'?act('deliver',x,'Als geliefert markieren'):'')+(!x.cashId&&!db.docs.some(d=>d.orderId===x.id)?edit('orders',x):'')+(x.status!=='Storniert'?act('invoice',x,'Rechnung')+act('delivery',x,'Lieferschein'):'')+erase;
}
function unpaidCustomerGroups(rows){
  const groups=new Map();
  for(const o of rows){
    const key=o.customer||'';
    if(!groups.has(key))groups.set(key,{customer:key,name:orderCustomerLabel(o),orders:[],cents:0});
    const group=groups.get(key);
    group.orders.push(o);group.cents+=orderTotal(o);
  }
  return [...groups.values()].sort((a,b)=>a.name.localeCompare(b.name,'de')).map(g=>({...g,orders:g.orders.sort(nextDeliveryFirst)}));
}
function unpaidCustomerList(rows,expanded=false,scope='delivered'){
  if(!rows.length)return '<div class="panel empty">'+(scope==='all'?'Keine offenen Zahlungen.':'Keine gelieferten, unbezahlten Aufträge.')+'</div>';
  return unpaidCustomerGroups(rows).map(g=>{
    const delivered=g.orders.filter(orderUnpaidDelivered),notDelivered=g.orders.length-delivered.length;
    const split=scope==='all'?'<br><small>'+fmt(delivered.length)+' geliefert · '+fmt(notDelivered)+' noch nicht geliefert</small>':'';
    const batch=!expanded&&g.customer&&g.orders.length>1?`<div class="actions"><button type="button" class="primary" data-action="payCustomer" data-id="${esc(g.customer)}" data-scope="${scope}">Alle ${fmt(g.orders.length)} Zahlungen buchen</button></div>`:'';
    return `<details class="panel"${expanded?' open':''}><summary style="cursor:pointer;list-style:none"><div class="recordhead"><div><b style="overflow-wrap:anywhere">${esc(g.name)}</b><br><small>${fmt(g.orders.length)} ${g.orders.length===1?'Auftrag':'Aufträge'} · Zahlung offen</small>${split}</div><strong class="amount">${euro(g.cents)} ▾</strong></div></summary><div style="margin-top:12px">${batch}${g.orders.map(o=>rowFor('orders',o)).join('')}</div></details>`;
  }).join('');
}
function orderTabs(){
  const tabs=[['active','Aktuell','ordersActive'],['unpaid','Geliefert · unbezahlt','ordersUnpaid'],['archive','Archiv','ordersArchive']];
  return `<div class="chips" style="flex-wrap:wrap">${tabs.map(([key,label,action])=>`<button type="button" data-action="${action}" class="${orderTab===key?'active':''}" aria-pressed="${orderTab===key}">${label} (${fmt(db.orders.filter(o=>orderTabFor(o)===key).length)})</button>`).join('')}</div>`;
}
function orderOverviewPanel(){
  const unpaid=db.orders.filter(orderUnpaidDelivered),other=db.orders.filter(o=>due(o)&&!orderUnpaidDelivered(o));
  return orderTabs()+(orderTab==='unpaid'?
    cards(metric('customers',fmt(unpaidCustomerGroups(unpaid).length),'Kunden mit offenen Zahlungen'),metric('cash',euro(unpaid.reduce((s,o)=>s+orderTotal(o),0)),'Geliefert · noch unbezahlt'))+'<p class="muted">Nach Kunden sortiert. Kunden antippen, um Aufträge zu sehen und Zahlungen zu buchen.</p>':
    orderTab==='archive'?'<p class="muted">Gelieferte und bezahlte Aufträge werden automatisch hier angezeigt. Sortiert nach Lieferdatum (neueste zuerst).</p>':
    '<p class="muted">Nach Lieferdatum: frühester Termin zuerst. Ohne Liefertermin zählt das Bestelldatum.</p>'+
    `<button type="button" data-action="ordersUnpaid" style="width:100%;margin-bottom:12px;text-align:left;white-space:normal">${fmt(unpaid.length)} geliefert · unbezahlt: ${euro(unpaid.reduce((s,o)=>s+orderTotal(o),0))} ›</button>`+
    cards(metric('doc',fmt(other.length),'Weitere unbezahlte Aufträge'),metric('cash',euro(other.reduce((s,o)=>s+orderTotal(o),0)),'Weitere offene Zahlungen'))+
    `<details class="panel"><summary style="cursor:pointer"><b>Eierbedarf nach Liefertag</b></summary><div style="margin-top:12px">${eggDemandPanel(db.orders)}</div></details>`
  );
}
// Kundenname und Liefertermin sind die primären Angaben der Bestellkarte.
function orderCustomerLabel(o){return o.customer?(find('customers',o.customer)?.name||'Unbekannter Kunde'):'Direktverkauf / ohne Kunde'}
function orderDeliveryLabel(o){const delivery=normalizedOrderDate(o.delivery);return delivery?'Liefertermin: '+date(delivery):'Ohne Liefertermin · Bestelldatum: '+date(normalizedOrderDate(o.date))}
function rowFor(k,x){let b=edit(k,x)+del(k,x);switch(k){case'stalls':return record(x.name,x.location||'Kein Standort',`<p>${fmt(countStall(x.id))} Tiere${x.capacity!==''&&x.capacity!=null?' / '+fmt(x.capacity)+' Plätze':''}</p>${notes(x)}`,b);case'animals':return record(x.name,`${x.species||''} · ${x.breed||''}`,`<p>${esc(name('stalls',x.stall))} · Seit ${date(x.since)}</p>${notes(x)}`,b,fmt(x.count));case'eggs':return record(name('stalls',x.stall),date(x.date),`<p>${fmt(x.hens)} Legehennen · ${eggRate([x])} Legeleistung</p>${notes(x)}`,b,fmt(x.qty)+' Eier');case'moves':return record(x.type,date(x.date)+' · '+(x.groupName||name('animals',x.group)),notes(x),b,fmt(x.qty)+' Tiere');case'health':return record(x.title,x.type+' · '+date(x.date),`<p>${esc(x.groupName||name('animals',x.group))}<br>${esc(x.dose||'')} ${x.withdrawal?'· Wartezeit bis '+date(x.withdrawal):''}</p>${notes(x)}`,b);case'feed':return record(x.product,x.type+' · '+date(x.date),`<p>${esc(name('stalls',x.stall))}</p>${notes(x)}`,b,fmt(x.kg)+' kg');case'cash':return record(x.title,date(x.date)+' · '+x.category+' · '+paymentLabel(x),`<p>${esc(x.receipt||'')}${x.customer?' · '+esc(name('customers',x.customer)):''}</p>${notes(x)}${safePhoto(x.photo)?`<img class="receipt" src="${x.photo}" alt="Belegfoto">`:''}`,(x.orderId||db.orders.some(o=>o.cashId===x.id))?act('editPayment',x,'Zahlungsart ändern'):b,(x.type==='Einnahme'?'+':'−')+euro(x.cents));case'customers':return record(x.name,[x.phone,x.email].filter(Boolean).join(' · '),`<p>${esc(x.address||'')}</p>${notes(x)}`,b);case'orders':return record(orderCustomerLabel(x),orderDeliveryLabel(x),`<p>${fmt(x.qty)} Eier × ${euro(x.unitCents)}<br><span class="pill">${esc(x.status)}</span> <span class="pill${orderUnpaidDelivered(x)?' negative':''}">${x.cashId?'Bezahlt · '+esc(paymentLabel(find('cash',x.cashId))):x.status==='Storniert'?'Storniert':'Zahlung offen'}</span>${due(x)&&preferredOrderPayment(x)?'<br>Vorgesehene Zahlungsart: '+esc(preferredOrderPayment(x)):''}</p>${notes(x)}`,orderActions(x,b),euro(orderTotal(x)));case'subs':{let day=nextSubDay(x,db.orders);return record(name('customers',x.customer),x.active+' · '+x.interval,`<p>${fmt(x.qty)} Eier × ${euro(x.unitCents)} · Nächster Termin: ${date(day)}<br>Zahlungsart: ${esc(subPayment(x)||unknownPayment)}</p>${notes(x)}`,b+(x.active==='Aktiv'?subOrderButton(x,day):''))}case'docs':return record(x.kind+' '+x.number,date(x.date)+' · '+x.customerName,`<p>${fmt(x.qty)} Eier${x.kind==='Rechnung'?' · '+euro(x.total):''}</p>${x.orderDeletedAt?'<p class="negative"><b>Fehleingabe – zugehörige Bestellung gelöscht.</b><br>Originalbeleg bleibt unverändert; nicht als gültige neue Rechnung verwenden.</p>':''}`,act('pdf',x,x.orderDeletedAt?'Original-PDF ansehen / speichern':'PDF teilen / speichern'));default:return ''}}
function records(k){
  let a=db[k].filter(x=>(k!=='orders'||orderTabFor(x)===orderTab)&&(JSON.stringify({...x,photo:undefined})+(k==='orders'?' '+orderCustomerLabel(x)+' '+date(orderDay(x)):'')).toLowerCase().includes(search.toLowerCase()));
  if(k==='orders'){
    if(orderTab==='unpaid')return unpaidCustomerList(a,!!search);
    a.sort(orderTab==='archive'?newestDeliveryFirst:nextDeliveryFirst);
  }else a.sort((a,b)=>(b.date||b.next||'').localeCompare(a.date||a.next||'')||n(b.created)-n(a.created));
  return a.length?a.map(x=>rowFor(k,x)).join(''):empty();
}
const paymentMethods=['Bar','PayPal','Sonstiges'];
const subPaymentMethods=['Bar','PayPal'];
const unknownPayment='Nicht angegeben';
const paymentLabel=x=>x?.paymentMethod==='Hofladen (bar)'?'Bar':paymentMethods.includes(x?.paymentMethod)?x.paymentMethod:unknownPayment;
const subPayment=s=>subPaymentMethods.includes(paymentLabel(s))?paymentLabel(s):'';
const preferredOrderPayment=(o,state=db)=>subPayment(o)||subPayment(state.subs.find(s=>s.id===o?.subId));
const paymentOptions=(current='')=>{current=paymentLabel({paymentMethod:current});return `<option value="" ${!paymentMethods.includes(current)?'selected':''} disabled>Bitte auswählen</option>`+paymentMethods.map(m=>`<option value="${esc(m)}" ${m===current?'selected':''}>${esc(m)}</option>`).join('');};
function paymentPanel(rows){return `<section class="panel"><h2>Einnahmen nach Zahlungsart</h2>${[...paymentMethods,...(rows.some(x=>x.type==='Einnahme'&&paymentLabel(x)===unknownPayment)?[unknownPayment]:[])].map(m=>`<div class="row"><span>${esc(m)}</span><b>${euro(cashTotal(rows.filter(x=>paymentLabel(x)===m)).in)}</b></div>`).join('')}<p class="muted"><small>Frühere Hofladen-Barzahlungen zählen zu Bar. PayPal ist kein Bargeld. Der Gesamtsaldo umfasst alle Zahlungsarten.</small></p></section>`}
function list(k){let extra='';if(k==='eggs'){let a=db.eggs.filter(x=>x.date===today());extra=cards(metric('animals',fmt(eggSum(a)),'Heute'),metric('chart',eggRate(a),'Heute · erfasste Ställe'))+'<div class="notice">Je Stall und Tag eine Erfassung. Legeleistung = Eier ÷ erfasste Legehennen × 100.</div>'}if(k==='feed'){let products=[...new Map(db.feed.map(x=>[x.product.trim().toLowerCase(),x.product])).values()];extra='<div class="panel"><h2>Futterbestand</h2>'+(products.map(p=>`<div class="row"><span>${esc(p)}</span><b class="${feedStock(p)<0?'negative':''}">${fmt(feedStock(p))} kg</b></div>`).join('')||'<p class="muted">Anfangsbestand als Zugang buchen.</p>')+'</div>'}if(k==='cash'){let t=cashTotal(db.cash);extra=cards(metric('cash',euro(t.in),'Einnahmen'),metric('cash',euro(t.out),'Ausgaben'),metric('cash',euro(t.in-t.out),'Saldo'))+paymentPanel(db.cash)+'<div class="actions"><button data-action="csv">CSV exportieren</button>'+button('reports')+'</div>'+cashExportPanel()}if(k==='orders')extra=orderOverviewPanel();if(k==='moves')extra='<div class="notice">Zugänge und Verluste ändern den Tierbestand automatisch. Beim Bearbeiten oder Löschen wird der aktuelle Tierbestand automatisch korrigiert. Bereits erfasste Legeleistungen bleiben unverändert.</div>';if(k==='docs')extra='<div class="notice">Rechnungen und Lieferscheine aus Bestellungen erstellen. Belege bleiben als unveränderte Momentaufnahme gespeichert.</div>';return heading(k,k==='orders'?'Verkauf, Lieferungen und Zahlungseingänge':k==='cash'?'Interne Einnahmen- und Ausgabenübersicht':'Verwalten und dokumentieren',k==='docs'?'':add(k))+chips(k)+extra+searchbar()+`<div id="results">${records(k)}</div>`}
function productionByStall(eggs,feed,state=db){
  const groups=new Map(state.stalls.map(s=>[s.id,{id:s.id,title:s.name,eggs:[],feed:[]}]));
  function group(id){
    const key=id||'';
    if(!groups.has(key))groups.set(key,{id:key,title:key?'Unbekannter Stall':'Ohne Stallzuordnung',eggs:[],feed:[]});
    return groups.get(key);
  }
  for(const row of eggs)group(row.stall).eggs.push(row);
  for(const row of feed)if(row.type==='Verbrauch')group(row.stall).feed.push(row);
  return [...groups.values()];
}
const feedKg=rows=>rows.reduce((sum,r)=>sum+(r.type==='Verbrauch'?n(r.kg):0),0);
function feedByProduct(rows){
  const products=new Map();
  for(const r of rows){
    if(r.type!=='Verbrauch')continue;
    const label=String(r.product||'Unbekannt').trim()||'Unbekannt',key=label.toLowerCase();
    if(!products.has(key))products.set(key,{label,kg:0});
    products.get(key).kg+=n(r.kg);
  }
  return [...products.values()].sort((a,b)=>a.label.localeCompare(b.label,'de'));
}
function reportBreakdown(title,value,k,groups,getValue,getDetail){
  const rows=groups.map(g=>`<div style="padding:12px 0;border-top:1px solid rgba(128,128,128,.25)"><div class="recordhead"><div><b>${esc(g.title)}</b>${getDetail(g)}</div><strong class="amount">${esc(getValue(g))}</strong></div></div>`).join('');
  return `<details class="record"><summary style="cursor:pointer;list-style:none"><div class="recordhead"><div style="display:flex;align-items:center;gap:8px">${icon(k).replace('<svg','<svg style="width:24px;height:24px;flex-shrink:0"')}<b>${esc(title)}</b></div><strong class="amount">${esc(value)}</strong></div><small>Aufschlüsselung nach Ställen <span aria-hidden="true">▾</span></small></summary><div style="margin-top:12px">${rows||'<p class="muted">Keine Stallbuchungen vorhanden.</p>'}</div></details>`;
}
function productionReport(eggs,feed){
  const groups=productionByStall(eggs,feed);
  return '<section class="panel"><h2>Produktion &amp; Futterverbrauch</h2>'+
    reportBreakdown('Eierproduktion',fmt(eggSum(eggs))+' Eier','animals',groups,g=>fmt(eggSum(g.eggs))+' Eier',g=>g.eggs.length?'':'<br><small>Keine Erfassung</small>')+
    reportBreakdown('Legeleistung',eggRate(eggs),'chart',groups,g=>eggRate(g.eggs),g=>'<br><small>'+fmt(eggSum(g.eggs))+' Eier · '+fmt(g.eggs.reduce((s,x)=>s+n(x.hens),0))+' Hennentage</small>')+
    reportBreakdown('Futterverbrauch',fmt(feedKg(feed))+' kg','feed',groups,g=>fmt(feedKg(g.feed))+' kg',g=>feedByProduct(g.feed).map(p=>'<br><small>'+esc(p.label)+': '+fmt(p.kg)+' kg</small>').join(''))+
    '<p class="muted"><small>Legeleistung = Eier pro erfasstem Hennentag. Futter: Nur Verbrauchsbuchungen zählen. Ohne Stallzuordnung wird separat ausgewiesen.</small></p></section>';
}
let cashPdfMonth=today().slice(0,7);
function validCashMonth(v){return typeof v==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(v)}
function cashExportPanel(){
  return `<section class="panel"><h2>Monatliches Kassenbuch</h2><label>Monat <input type="month" id="cashPdfMonth" value="${esc(cashPdfMonth)}"></label><div class="actions"><button type="button" class="primary" data-action="cashPdf">Kassenbuch als PDF</button></div><small class="muted">Alle Einnahmen und Ausgaben des ausgewählten Monats mit Buchungsdetails.</small></section>`;
}

function reports(){let prefix=yearMode?period.slice(0,4):period;let a=db.cash.filter(x=>x.date.startsWith(prefix)), e=db.eggs.filter(x=>x.date.startsWith(prefix)),f=db.feed.filter(x=>x.date.startsWith(prefix)&&x.type==='Verbrauch'),o=db.orders.filter(x=>x.date.startsWith(prefix)&&x.status!=='Storniert'),t=cashTotal(a);let yr=period.slice(0,4),months=Array.from({length:12},(_,i)=>yr+'-'+String(i+1).padStart(2,'0')), m=months.map(p=>eggSum(db.eggs.filter(x=>x.date.startsWith(p)))),max=Math.max(1,...m);return heading('reports','Zeitraum auswählen')+`<div class="toolbar"><select id="mode"><option value="month" ${!yearMode?'selected':''}>Monat</option><option value="year" ${yearMode?'selected':''}>Jahr</option></select><input id="period" type="${yearMode?'number':'month'}" ${yearMode?'min="1900" max="2200"':''} value="${esc(yearMode?yr:period)}"></div>`+productionReport(e,f)+cards(metric('cash',euro(t.in),'Einnahmen'),metric('cash',euro(t.out),'Ausgaben'),metric('cash',euro(t.in-t.out),'Saldo'),metric('doc',euro(o.reduce((s,x)=>s+orderTotal(x),0)),'Verkaufswert (Bestelldatum)'))+paymentPanel(a)+`<div class="panel"><h2>Eierproduktion ${yr}</h2><div class="bars">${m.map((v,i)=>`<div><div class="row"><small>${String(i+1).padStart(2,'0')}/${yr}</small><b>${fmt(v)}</b></div><div class="bar"><i style="width:${v/max*100}%"></i></div></div>`).join('')}</div></div>`}
function settings(){let p=profile();return heading('settings','Gemeinsame Hofdaten, Anzeige und Betrieb')+`<div id="cloudPanel" class="panel"></div>`+`<div class="panel"><h2>Darstellung</h2><label>Farbschema<select id="theme"><option value="system" ${theme==='system'?'selected':''}>Wie System</option><option value="light" ${theme==='light'?'selected':''}>Hell</option><option value="dark" ${theme==='dark'?'selected':''}>Dunkel</option></select></label></div><div class="panel"><h2>Betriebsdaten für PDFs</h2><p>${esc(p.name||"Kogler's MainEi")}<br>${esc(p.address||'Adresse fehlt')}</p><button data-add="profile">Betriebsdaten bearbeiten</button></div><div class="panel"><h2>Datensicherung</h2><p>Daten bleiben lokal verfügbar und werden bei aktivierter Hof-Synchronisierung mit Supabase abgeglichen. Sichere sie vor App-Updates oder Neuinstallation. Belegfotos werden in der Sicherung mitgespeichert.</p><div class="actions"><button data-action="backup">Sicherung exportieren</button><button data-action="import">Sicherung importieren</button><button data-action="csv">Kassenbuch CSV</button></div></div><div class="notice">Version 3.0 · Optionale Hof-Synchronisierung. Interne Hofverwaltung; keine geprüfte rechtskonforme Kassenbuchführung oder Steuerberatung.</div>`}
function applyTheme(){document.documentElement.dataset.theme=theme==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):theme;try{window.webkit?.messageHandlers?.maineiTheme?.postMessage({mode:theme,resolved:document.documentElement.dataset.theme})}catch(e){}}function render(){overviewDay=today();applyTheme();nav();$('main').innerHTML=(blocked?'<div class="notice warn">Alte Daten konnten nicht gelesen werden. Änderungen gesperrt. Bitte Sicherung wiederherstellen.</div>':!storageOK?'<div class="notice warn">Letzter Speichervorgang fehlgeschlagen. Daten prüfen.</div>':'')+({home,more,reports,settings,farmActions,cashActions,dueSubMenu,tomorrowMenu,weekSubMenu,openPayments}[view]?.()??list(view))}
const f=(key,label,type='text',required=false,def='',options=[])=>({key,label,type,required,def,options});const d=f('date','Datum','date',true,today), nt=f('notes','Notizen','textarea');const defs={stalls:[f('name','Stallname','text',true),f('location','Standort'),f('capacity','Kapazität','int'),nt],animals:[f('name','Gruppenname','text',true),f('species','Tierart','text',true,'Legehennen'),f('breed','Rasse'),f('count','Anzahl','int',true,1),f('stall','Stall','stalls'),f('since','Einstalldatum','date',false,today),nt],cash:[d,f('type','Buchungsart','select',true,'Einnahme',['Einnahme','Ausgabe']),f('title','Beschreibung','text',true),f('cents','Betrag (€)','money',true),f('paymentMethod','Zahlungsart','select',true,'',['',...paymentMethods]),f('category','Kategorie','select',true,'Eierverkauf',['Eierverkauf','Tierverkauf','Futter','Tierarzt','Stall / Ausstattung','Betriebskosten','Anfangsbestand / Einlage','Entnahme','Sonstiges']),f('receipt','Belegnummer'),f('customer','Kunde','customers'),f('photo','Beleg fotografieren / auswählen','photo'),nt],customers:[f('name','Name / Firma','text',true),f('phone','Telefon','tel'),f('email','E-Mail','email'),f('address','Adresse','textarea'),nt],eggs:[d,f('stall','Stall','stalls',true),f('qty','Gesammelte Eier','int',true,0),f('hens','Legehennen an diesem Tag','int',true),nt],moves:[d,f('group','Tiergruppe','animals',true),f('type','Bewegung','select',true,'Zugang',['Zugang','Verlust','Abgang']),f('qty','Anzahl','positive',true,1),nt],health:[d,f('group','Tiergruppe','animals',true),f('type','Art','select',true,'Impfung',['Impfung','Medikament','Untersuchung']),f('title','Präparat / Maßnahme','text',true),f('dose','Dosis / Anwendung'),f('withdrawal','Wartezeit bis','date'),f('notes','Tierarzt, Charge, Dauer und Hinweise','textarea')],feed:[d,f('product','Futtersorte','text',true),f('type','Buchung','select',true,'Zugang',['Zugang','Verbrauch']),f('kg','Menge (kg)','decimal',true),f('stall','Stall (optional)','stalls'),nt],orders:[d,f('customer','Kunde (optional bei Direktverkauf)','customers'),f('qty','Eier (Stück)','positive',true,10),f('unitCents','Preis pro Ei (€)','money',true,'0,35'),f('delivery','Liefertermin','date'),f('status','Lieferstatus','select',true,'Offen',['Offen','Geliefert','Storniert']),nt],subs:[f('customer','Kunde','customers',true),f('qty','Eier je Lieferung','positive',true,10),f('unitCents','Preis pro Ei (€)','money',true,'0,35'),f('paymentMethod','Zahlungsart','select',true,'',['',...subPaymentMethods]),f('interval','Rhythmus','select',true,'Wöchentlich',['Wöchentlich','Alle 2 Wochen','Monatlich']),f('next','Nächster Liefertermin','date',true,today),f('active','Status','select',true,'Aktiv',['Aktiv','Pausiert']),nt],profile:[f('name','Betriebsname','text',true,"Kogler's MainEi"),f('address','Vollständige Betriebsadresse','textarea',true),f('tax','Steuernummer / USt-IdNr. (falls erforderlich)'),f('contact','Kontakt'),f('bank','Bankverbindung / Zahlungsinformationen','textarea'),f('taxNote','Steuerhinweis (selbst festlegen)','textarea')]};
function safePhoto(s){return typeof s==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s)}
// Je Kunde ist nur ein Eier-Abo vorgesehen (auch pausierte Abos zählen).
// Beim Bearbeiten bleibt der bisherige Kunde auswählbar.
function availableSubCustomers(state=db,id){
  const current=id?state.subs.find(s=>s.id===id):null;
  const assigned=new Set(state.subs.filter(s=>s.id!==id).map(s=>s.customer));
  return state.customers.filter(c=>c.id===current?.customer||!assigned.has(c.id));
}
function validateSubCustomer(state,customer,id){
  if(id&&!state.subs.some(s=>s.id===id))throw Error('Dieses Abo existiert nicht mehr. Bitte die Liste neu öffnen.');
  if(!state.customers.some(c=>c.id===customer))throw Error('Bitte einen vorhandenen Kunden auswählen.');
  if(!availableSubCustomers(state,id).some(c=>c.id===customer))throw Error('Dieser Kunde hat bereits ein Eier-Abo. Bitte das vorhandene Abo bearbeiten.');
}
function openEditor(k,id){if(blocked){alert('Bitte zuerst eine Sicherung wiederherstellen.');return}if(k==='profile')id=profile().id;let x=id?find(k,id):null;if(id&&!x)return;if(k==='eggs'&&!db.stalls.length){alert('Bitte zuerst einen Stall anlegen.');setView('stalls');return}if(['moves','health'].includes(k)&&!db.animals.length){alert('Bitte zuerst eine Tiergruppe anlegen.');setView('animals');return}if(k==='subs'&&!db.customers.length){alert('Bitte zuerst einen Kunden anlegen.');setView('customers');return}if(k==='subs'&&!availableSubCustomers(db,id).length){alert('Alle Kunden haben bereits ein Eier-Abo. Bitte ein bestehendes Abo bearbeiten oder einen neuen Kunden anlegen.');return}editing={k,id};$('modal-title').textContent=singular[k]+(id?' bearbeiten':' erfassen');$('fields').innerHTML=defs[k].map(a=>{let v=x?(x[a.key]??''):(typeof a.def==='function'?a.def():a.def);if(a.type==='money'&&x)v=(n(v)/100).toFixed(2).replace('.',',');if(a.key==='paymentMethod'&&x){if(k==='cash')v=paymentMethods.includes(paymentLabel(x))?paymentLabel(x):'';if(k==='subs')v=subPayment(x);}let attr=`id="field_${a.key}" name="${a.key}" ${a.required?'required':''}`;let control;if(a.type==='textarea')control=`<textarea ${attr}>${esc(v)}</textarea>`;else if(['select','stalls','animals','customers'].includes(a.type)){let choices=a.type==='select'?a.options.map(o=>[o,o||'Bitte auswählen']):[['','Bitte auswählen'],...(k==='subs'&&a.type==='customers'?availableSubCustomers(db,id):db[a.type]).map(o=>[o.id,o.name])];control=`<select ${attr}>${choices.map(([val,label])=>`<option value="${esc(val)}" ${String(v)===val?'selected':''}>${esc(label)}</option>`).join('')}</select>`}else if(a.type==='photo')control=`${safePhoto(v)?'<img class="receipt" src="'+v+'" alt="Vorhandener Beleg"><label><input name="removePhoto" type="checkbox" style="width:auto;min-height:auto;display:inline"> Vorhandenes Foto entfernen</label>':''}<input ${attr} type="file" accept="image/*" capture="environment"><small>Foto wird für die lokale Speicherung verkleinert.</small>`;else if(['int','positive','decimal'].includes(a.type))control=`<input ${attr} type="number" min="${a.type==='positive'?1:a.type==='decimal'?0.01:0}" max="100000000" step="${a.type==='decimal'?'0.01':'1'}" value="${esc(v)}">`;else control=`<input ${attr} type="${a.type==='money'?'text':a.type}" ${a.type==='money'?'inputmode="decimal" placeholder="0,00"':''} value="${esc(v)}">`;return `<label for="field_${a.key}">${esc(a.label)}${a.required?' *':''}${control}</label>`}).join('');if(k==='eggs'&&!id){$('field_stall').onchange=()=>{$('field_hens').value=hens($('field_stall').value)}}$('modal').showModal()}
function closeEditor(){if(busy)return;$('modal').close();editing=null}function photoData(file){return new Promise((resolve,reject)=>{let url=URL.createObjectURL(file),img=new Image();img.onload=()=>{try{let scale=Math.min(1,1400/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));let ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);resolve(c.toDataURL('image/jpeg',.72))}catch(e){reject(e)}finally{URL.revokeObjectURL(url)}};img.onerror=()=>{URL.revokeObjectURL(url);reject(Error('Foto konnte nicht gelesen werden. Bitte JPEG oder PNG auswählen.'))};img.src=url})}
function movementCounts(state,old,replacement){
  const deltas=new Map();
  for(const [movement,direction] of [[old,-1],[replacement,1]]){
    if(!movement)continue;
    if(!['Zugang','Verlust','Abgang'].includes(movement.type)||!Number.isSafeInteger(movement.qty)||movement.qty<=0)throw Error('Ungültige Tierbewegung. Bitte eine positive ganze Anzahl eingeben.');
    const delta=direction*(movement.type==='Zugang'?1:-1)*movement.qty;
    deltas.set(movement.group,(deltas.get(movement.group)||0)+delta);
  }
  return [...deltas].map(([id,delta])=>{
    const animal=state.animals.find(a=>a.id===id);
    if(!animal)throw Error('Die zugehörige Tiergruppe fehlt. Änderung nicht möglich.');
    const count=animal.count+delta;
    if(!Number.isSafeInteger(animal.count)||animal.count<0||!Number.isSafeInteger(count)||count<0)throw Error('Der Tierbestand von '+animal.name+' würde ungültig oder negativ. Änderung nicht möglich.');
    return [animal,count];
  });
}
function applyMovement(state,old,replacement){for(const [animal,count] of movementCounts(state,old,replacement))animal.count=count;}
function validateEdit(k,x,id){if(k==='subs')validateSubCustomer(db,x.customer,id);if(['orders','subs'].includes(k)&&(!Number.isSafeInteger(x.qty*x.unitCents)||x.qty*x.unitCents>10000000000))throw Error('Gesamtbetrag zu hoch.');if(k==='eggs'&&db.eggs.some(r=>r.id!==id&&r.stall===x.stall&&r.date===x.date))throw Error('Für diesen Stall und Tag gibt es bereits eine Erfassung. Bitte bearbeiten.');if(k==='moves')movementCounts(db,id?find('moves',id):null,x);if(k==='feed'){let all=db.feed.filter(r=>r.id!==id).concat(x);let products=[...new Set(all.map(r=>r.product.trim().toLowerCase()))];for(let p of products){let balance=all.filter(r=>r.product.trim().toLowerCase()===p).reduce((s,r)=>s+(r.type==='Zugang'?1:-1)*n(r.kg),0);if(balance<-.00001)throw Error('Der Futterbestand darf nicht negativ werden.')}}}
$('editor').addEventListener('submit',async e=>{e.preventDefault();if(!editing||busy)return;if(['payment','editPayment','batchPayment'].includes(editing.k)){await savePaymentEditor();return}let {k,id}=editing,x={},old=id?find(k,id):null;try{for(let a of defs[k]){let el=$('field_'+a.key);if(a.type==='photo'){let file=el.files[0];x[a.key]=file?await photoData(file):$('editor').querySelector('[name=removePhoto]')?.checked?'':old?.photo||'';continue}let v=el.value.trim();if(a.required&&v==='')throw Error(a.label+' ist erforderlich.');if(a.type==='money'){let raw=v.replace(',','.');if(!/^\d+(\.\d{1,2})?$/.test(raw)||n(raw)>1000000||n(raw)<=0)throw Error('Positiven Eurobetrag mit maximal zwei Nachkommastellen eingeben.');v=Math.round(n(raw)*100)}if(['int','positive','decimal'].includes(a.type)&&v!==''){v=Number(v);if(!Number.isFinite(v)||v<0||(a.type!=='decimal'&&!Number.isInteger(v)))throw Error('Ungültige Menge.')}x[a.key]=v}validateEdit(k,x,id);let ok=await change(next=>{if(k==='subs')validateSubCustomer(next,x.customer,id);let r={...old,...x,id:id||uid(),created:old?.created||Date.now()};if(k==='cash'&&!paymentMethods.includes(r.paymentMethod))throw Error('Bitte eine Zahlungsart auswählen.');if(k==='subs'&&!subPaymentMethods.includes(r.paymentMethod))throw Error('Bitte Bar oder PayPal auswählen.');if(k==='cash'&&id&&(r.orderId||next.orders.some(o=>o.cashId===id)))throw Error('Verknüpfte Buchung: bitte nur die Zahlungsart ändern.');if(k==='orders'&&!id)r.number=nextOrderNumber(next);if(k==='moves'){applyMovement(next,id?next.moves.find(m=>m.id===id):null,r);r.groupName=next.animals.find(a=>a.id===r.group).name}if(k==='health')r.groupName=name('animals',x.group);if(id)next[k]=next[k].map(a=>a.id===id?r:a);else next[k].push(r)});if(ok)closeEditor()}catch(err){alert(err.message)}});$('close').onclick=closeEditor;$('cancel').onclick=closeEditor;$('modal').addEventListener('close',()=>{if(!$('modal').open)editing=null});
function nextNumber(a,prefix){let y=today().slice(0,4),p=prefix+'-'+y+'-',max=a.reduce((s,x)=>x.number?.startsWith(p)?Math.max(s,n(x.number.slice(p.length))):s,0);return p+String(max+1).padStart(4,'0')}
async function remove(k,id){if(k==='orders')return deleteOrder(id);let x=find(k,id);if(!x)return;if(k==='stalls'&&['animals','eggs','feed'].some(t=>db[t].some(r=>r.stall===id))||k==='animals'&&['moves','health'].some(t=>db[t].some(r=>r.group===id))||k==='customers'&&['orders','subs','cash'].some(t=>db[t].some(r=>r.customer===id))||k==='cash'&&x.orderId){alert('Dieser Eintrag ist mit anderen Daten verknüpft und kann nicht gelöscht werden.');return}if(k==='feed'){let remain=db.feed.filter(r=>r.id!==id&&r.product.trim().toLowerCase()===x.product.trim().toLowerCase()).reduce((s,r)=>s+(r.type==='Zugang'?1:-1)*n(r.kg),0);if(remain<-.00001){alert('Der Futterbestand würde negativ.');return}}if(k==='moves'){try{movementCounts(db,x,null)}catch(err){alert(err.message);return}}if(confirm(k==='moves'?'Tierbewegung wirklich löschen? Der Tierbestand wird entsprechend korrigiert.':'Eintrag wirklich löschen?'))await change(next=>{if(k==='moves')applyMovement(next,next.moves.find(r=>r.id===id),null);next[k]=next[k].filter(r=>r.id!==id)})}
// Nur eindeutig verknüpfte Kassenbuchungen entfernen, niemals nach Betrag oder Name raten.
function orderDeletePlan(state,id){
  const order=state.orders.find(o=>o.id===id);
  if(!order)throw Error('Bestellung wurde bereits gelöscht.');
  const cash=state.cash.filter(c=>c.orderId===id||(order.cashId&&c.id===order.cashId));
  if(cash.some(c=>c.type!=='Einnahme'||(c.orderId&&c.orderId!==id)||state.orders.some(o=>o.id!==id&&o.cashId===c.id)))throw Error('Widersprüchliche Kassenbuch-Verknüpfung. Keine Daten gelöscht.');
  if(order.cashId&&!cash.some(c=>c.id===order.cashId))throw Error('Die verknüpfte Zahlung fehlt. Bitte zuerst die Daten prüfen. Keine Daten gelöscht.');
  const docs=state.docs.filter(d=>d.orderId===id);
  const sub=order.subId?state.subs.find(s=>s.id===order.subId):null;
  const day=order.subDue||order.delivery;
  const reopen=!!(sub&&order.status!=='Storniert'&&validSubDay(day)&&validSubDay(sub.next)&&day<sub.next&&!state.orders.some(o=>o.id!==id&&o.subId===sub.id&&o.status!=='Storniert'&&(o.subDue||o.delivery)===day));
  return {order,cash,docs,sub,day,reopen};
}
function applyOrderDeletion(state,id){
  const p=orderDeletePlan(state,id),cashIds=new Set(p.cash.map(c=>c.id));
  state.orders=state.orders.filter(o=>o.id!==id);
  state.cash=state.cash.filter(c=>!cashIds.has(c.id));
  for(const d of p.docs)d.orderDeletedAt=new Date().toISOString();
  if(p.reopen)p.sub.next=p.day;
}
async function deleteOrder(id){
  if(busy){toast('Synchronisierung läuft – bitte erneut versuchen.');return false}
  let p;try{p=orderDeletePlan(db,id)}catch(e){alert(e.message);return false}
  const payment=p.cash.length?'\n'+p.cash.length+' zugehörige Kassenbuchung(en) ('+euro(p.cash.reduce((s,c)=>s+c.cents,0))+') werden ebenfalls gelöscht.':'\nKeine verknüpfte Kassenbuchung vorhanden.';
  const docs=p.docs.length?'\n'+p.docs.length+' Rechnung(en) / Lieferschein(e) bleiben als Original erhalten und werden als Fehleingabe gekennzeichnet.':' ';
  const abo=p.reopen?'\nDer Abo-Termin '+date(p.day)+' wird wieder offen.':'';
  if(!confirm(orderCustomerLabel(p.order)+' · '+orderDeliveryLabel(p.order)+' – '+fmt(p.order.qty)+' Eier wirklich endgültig löschen?'+payment+docs+abo+'\n\nNur bei Testdaten oder Fehleingaben verwenden. Echte Geschäftsvorfälle nachvollziehbar stornieren. Diese Löschung lässt sich in der App nicht rückgängig machen.'))return false;
  return await change(next=>applyOrderDeletion(next,id));
}
function openPaymentEditor(k,id){
  if(blocked||busy)return;
  const o=k==='payment'?find('orders',id):find('cash',id);
  if(!o||(k==='payment'&&!due(o)))return;
  editing={k,id};
  $('modal-title').textContent=k==='payment'?'Zahlung buchen':'Zahlungsart ändern';
  const current=k==='payment'?preferredOrderPayment(o):paymentLabel(o);
  $('fields').innerHTML=`<p><b>${esc(euro(k==='payment'?orderTotal(o):o.cents))}</b> · ${esc(k==='payment'?(orderCustomerLabel(o)+' · '+orderDeliveryLabel(o)):o.title)}</p><label for="field_paymentMethod">Zahlungsart *<select id="field_paymentMethod" required>${paymentOptions(current)}</select></label><p class="muted">${k==='payment'?'Der Zahlungseingang wird heute einmalig ins Kassenbuch übernommen.':'Nur die Zahlungsart wird geändert. Betrag und Datum bleiben erhalten.'}</p>`;
  $('modal').showModal();
}
function pay(id){openPaymentEditor('payment',id)}
function applyOrderPayment(state,id,method){
  if(!paymentMethods.includes(method))throw Error('Bitte eine Zahlungsart auswählen.');
  const r=state.orders.find(x=>x.id===id);
  if(!r||!due(r)||state.cash.some(c=>c.orderId===id))throw Error('Bestellung wurde bereits bezahlt, storniert oder geändert.');
  const cents=orderTotal(r);if(!Number.isSafeInteger(cents)||cents<=0)throw Error('Ungültiger Zahlungsbetrag.');
  const c=entry({date:today(),type:'Einnahme',title:'Eierverkauf '+r.number,category:'Eierverkauf',cents,receipt:r.number,customer:r.customer,orderId:id,paymentMethod:method,notes:''});
  state.cash.push(c);r.cashId=c.id;
}
function batchPaymentRows(state,customer,scope){
  if(!customer||!['all','delivered'].includes(scope))return [];
  return state.orders.filter(o=>o.customer===customer&&due(o)&&(scope==='all'||orderUnpaidDelivered(o))).sort(nextDeliveryFirst);
}
function openBatchPaymentEditor(customer,scope){
  if(blocked||busy)return;
  const rows=batchPaymentRows(db,customer,scope);
  if(!rows.length)return;
  const selected=rows.map(o=>({id:o.id,cents:orderTotal(o)}));
  editing={k:'batchPayment',customer,scope,selected};
  const methods=[...new Set(rows.map(o=>preferredOrderPayment(o)))],method=methods.length===1?methods[0]:'';
  $('modal-title').textContent='Zahlungen zusammen buchen';
  $('fields').innerHTML=`<p><b>${esc(name('customers',customer))} · ${euro(selected.reduce((total,x)=>total+x.cents,0))}</b></p><p>${fmt(rows.length)} offene Aufträge</p>${rows.map(o=>`<div class="row"><small>${esc(orderDeliveryLabel(o))} · ${esc(o.number||'')}</small><b>${euro(orderTotal(o))}</b></div>`).join('')}<label for="field_paymentMethod">Zahlungsart *<select id="field_paymentMethod" required>${paymentOptions(method)}</select></label><p class="muted">Nur buchen, wenn der gesamte Betrag eingegangen ist. Jede Bestellung behält ihre eigene verknüpfte Kassenbuchung.</p>`;
  $('modal').showModal();
}
function applyBatchPayment(state,selection,method){
  const current=batchPaymentRows(state,selection.customer,selection.scope);
  const expected=new Map(selection.selected.map(x=>[x.id,x.cents]));
  if(!current.length||current.length!==expected.size||current.some(o=>expected.get(o.id)!==orderTotal(o)))throw Error('Offene Aufträge wurden inzwischen geändert. Bitte erneut öffnen.');
  if(!paymentMethods.includes(method))throw Error('Bitte eine Zahlungsart auswählen.');
  for(const o of current){if(!due(o)||state.cash.some(c=>c.orderId===o.id))throw Error('Eine Bestellung wurde bereits bezahlt. Bitte erneut öffnen.');if(!Number.isSafeInteger(orderTotal(o))||orderTotal(o)<=0)throw Error('Ungültiger Zahlungsbetrag.')}
  for(const o of current)applyOrderPayment(state,o.id,method);
}
async function savePaymentEditor(){
  const selection=editing,{k,id}=selection, method=$('field_paymentMethod').value;
  if(!paymentMethods.includes(method)){alert('Bitte eine Zahlungsart auswählen.');return;}
  const ok=await change(next=>{if(k==='batchPayment')applyBatchPayment(next,selection,method);else if(k==='payment')applyOrderPayment(next,id,method);else{const c=next.cash.find(x=>x.id===id);if(!c)throw Error('Buchung nicht mehr vorhanden.');c.paymentMethod=method;}});
  if(ok)closeEditor();
}
function nextOrderNumber(state){return nextNumber([...state.orders,...state.docs.map(d=>({number:d.orderNumber}))],'B')}
function advance(s){let d=new Date(s.next+'T12:00:00');if(s.interval==='Monatlich'){let day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+1);let end=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(day,end))}else d.setDate(d.getDate()+(s.interval==='Wöchentlich'?7:14));return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
// Dieselbe Bestellstruktur wie bei der bisherigen Abo-Erzeugung.
function addSubOrder(state,sub,day){
  let following=advance({...sub,next:day});
  if(!validSubDay(following)||following<=day)throw Error('Ungültiger nächster Abo-Termin.');
  if(state.orders.some(o=>o.subId===sub.id&&o.status!=='Storniert'&&(o.subDue||o.delivery)===day))throw Error('Für diesen Abo-Termin existiert bereits eine Bestellung.');
  const earliest=nextSubDay(sub,state.orders);
  state.orders.push(entry({number:nextOrderNumber(state),date:today(),customer:sub.customer,qty:sub.qty,unitCents:sub.unitCents,delivery:day,status:'Offen',notes:'Aus Eier-Abo',subId:sub.id,subDue:day,paymentMethod:subPayment(sub)}));
  // Eine vorgezogene Bestellung darf frühere, noch fehlende Termine nicht überspringen.
  if(day===earliest)sub.next=following;
}
async function createWeekSubOrders(expectedStart,id,expectedDay){
  if(blocked||busy)return false;
  const now=today(),{start,end}=nextWeekRange(now);
  if(start!==expectedStart){render();toast('Die Kalenderwoche hat sich geändert.');return false}
  const select=state=>missingWeekSubs(state,now).filter(r=>!id||(r.sub.id===id&&r.day===expectedDay));
  const rows=select(db);
  if(!rows.length){render();toast('Keine fehlenden Bestellungen mehr.');return false}
  const signature=xs=>JSON.stringify(xs.map(({sub,day})=>[sub.id,day,sub.customer,sub.qty,sub.unitCents,subPayment(sub)]));
  const eggs=rows.reduce((sum,x)=>sum+n(x.sub.qty),0);
  if(!confirm(fmt(rows.length)+' '+(rows.length===1?'Abo-Bestellung':'Abo-Bestellungen')+' für '+date(start)+' – '+date(end)+' mit insgesamt '+fmt(eggs)+' Eiern erzeugen?'))return false;
  return await change(next=>{
    const fresh=select(next);
    if(nextWeekRange().start!==start||signature(fresh)!==signature(rows))throw Error('Die Abo-Termine wurden geändert. Bitte erneut prüfen.');
    for(const {sub,day} of fresh)addSubOrder(next,sub,day);
  });
}
async function suborder(id,expectedDay,onlyDue=false){
  let s=find('subs',id);if(!s||s.active!=='Aktiv'||busy)return false;
  let day=nextSubDay(s,db.orders);if(!day||day!==expectedDay||(onlyDue&&day>today())){render();toast('Der Abo-Termin wurde bereits geändert.');return false}
  if(!confirm('Bestellung für '+date(day)+' erzeugen und nächsten Termin berechnen?'))return false;
  return await change(next=>{
    let sub=next.subs.find(x=>x.id===id);
    if(!sub||sub.active!=='Aktiv'||nextSubDay(sub,next.orders)!==day||(onlyDue&&day>today()))throw Error('Der Abo-Termin wurde inzwischen geändert.');
    addSubOrder(next,sub,day);
  });
}
async function makeDoc(id,kind){let o=find('orders',id);if(!o||o.status==='Storniert')return;let existing=db.docs.find(x=>x.orderId===id&&x.kind===kind);if(existing){pdf(existing);return}let p=profile(),customer=find('customers',o.customer);if(!p.name||!p.address){alert('Bitte zunächst die Betriebsdaten für PDFs ausfüllen.');openEditor('profile');return}if(kind==='Rechnung'&&(!customer?.name||!customer?.address)){alert('Für die Rechnung bitte einen Kunden mit vollständiger Adresse hinterlegen.');return}let doc=entry({kind,number:nextNumber(db.docs,kind==='Rechnung'?'R':'L'),date:today(),orderId:id,orderNumber:o.number,customerName:customer?.name||'Barverkauf',customerAddress:customer?.address||'',qty:o.qty,unitCents:o.unitCents,total:orderTotal(o),delivery:o.delivery||'',seller:{...p},paid:!!o.cashId});if(await change(next=>next.docs.push(doc)))pdf(doc)}
function exportFile(name,content,type,base64=false){if(window.webkit?.messageHandlers?.maineiExport){window.webkit.messageHandlers.maineiExport.postMessage({name,content,type,base64});return}let bytes=base64?Uint8Array.from(atob(content),c=>c.charCodeAt(0)):content;let url=URL.createObjectURL(new Blob([bytes],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function pdfString(v){return Array.from(String(v??'')).map(c=>{let code=c==='€'?128:c==='–'?150:c==='—'?151:c.charCodeAt(0);return code<32||code>255?'?':code>126?'\\'+code.toString(8).padStart(3,'0'):'\\()'.includes(c)?'\\'+c:c}).join('')}
function wrap(s,width=78){return String(s??'').split(/\r?\n/).flatMap(line=>{let out=[],row='';for(let word of line.split(/\s+/)){while(word.length>width){if(row){out.push(row);row=''}out.push(word.slice(0,width));word=word.slice(width)}if(row&&row.length+word.length+1>width){out.push(row);row=''}row+=(row?' ':'')+word}out.push(row);return out})}
function pdfBytes(doc){let p=doc.seller,invoice=doc.kind==='Rechnung';let lines=[{t:p.name,size:20,b:true},{t:p.address},{t:p.contact||''},{t:p.tax||''},{t:''},{t:doc.kind+' '+doc.number,size:24,b:true},{t:'Datum: '+date(doc.date)},{t:'Bestellung: '+doc.orderNumber},{t:'Lieferdatum: '+(doc.delivery?date(doc.delivery):'nicht angegeben')},{t:''},{t:'Empfänger',b:true},{t:doc.customerName},{t:doc.customerAddress},{t:''},{t:'Position: Eier',b:true},{t:'Menge: '+fmt(doc.qty)+' Stück'},...(invoice?[{t:'Einzelpreis: '+euro(doc.unitCents)},{t:'Gesamtbetrag: '+euro(doc.total),size:18,b:true},{t:'Zahlungsstatus bei Erstellung: '+(doc.paid?'Bezahlt':'Offen')},{t:''},{t:p.taxNote||'Steuerliche Behandlung nicht angegeben – bitte vor Verwendung prüfen.'},{t:p.bank||''}]:[]),{t:''},{t:'Vielen Dank!'}];let pages=[],cmd='',y=790;function flush(){if(cmd){pages.push(cmd);cmd='';y=790}}for(let l of lines){let size=l.size||12;for(let t of wrap(l.t,Math.max(28,Math.floor(72*12/size)))){if(y<52)flush();if(t)cmd+=`BT /${l.b?'F2':'F1'} ${size} Tf 0.13 0.24 0.17 rg 48 ${y} Td (${pdfString(t)}) Tj ET\n`;y-=size+7}}flush();return pdfPagesBytes(pages)}
function pdfPagesBytes(pages){let objects=['<< /Type /Catalog /Pages 2 0 R >>','', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'],kids=[];for(let stream of pages){let page=objects.length+1,content=page+1;kids.push(page+' 0 R');objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${content} 0 R >>`,`<< /Length ${stream.length} >>\nstream\n${stream}endstream`)}objects[1]=`<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;let out='%PDF-1.4\n',offset=[0];objects.forEach((v,i)=>{offset.push(out.length);out+=`${i+1} 0 obj\n${v}\nendobj\n`});let pos=out.length;out+=`xref\n0 ${offset.length}\n0000000000 65535 f \n`+offset.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${offset.length} /Root 1 0 R >>\nstartxref\n${pos}\n%%EOF\n`;return out}
// Monatliches Kassenbuch; nutzt dieselbe lokale PDF-Ausgabe wie Rechnungen.
function cashMonthData(month,state=db){
  if(!validCashMonth(month))throw Error('Bitte einen gültigen Monat auswählen.');
  const rows=state.cash.filter(x=>x.date.slice(0,7)===month).slice().sort((a,b)=>a.date.localeCompare(b.date)||n(a.created)-n(b.created)||a.id.localeCompare(b.id));
  const previous=cashTotal(state.cash.filter(x=>x.date<month+'-01'));
  const opening=previous.in-previous.out,totals=cashTotal(rows);
  return {rows,opening,closing:opening+totals.in-totals.out,...totals};
}
function cashBookPdfBytes(month,state=db){
  const data=cashMonthData(month,state),p=state.profile[0]||{},pages=[];
  let cmd='',y=0;
  // Standardbreite der Helvetica-Zeichen annähern, mit Sicherheitsabstand umbrechen.
  const textWidth=(s,size)=>Array.from(String(s)).reduce((sum,c)=>sum+size*(' ilI.,:;!|\'' .includes(c)?.28:'MW@%ÄÖÜ'.includes(c)?.94:/[A-Z]/.test(c)?.72:.58),0);
  function lines(value,width,size=9){
    const out=[];
    for(const paragraph of String(value??'').split(/\r?\n/)){
      let line='';
      for(const token of paragraph.trim().split(/\s+/)){
        const word=line?line+' '+token:token;
        if(textWidth(word,size)<=width){line=word;continue}
        if(line){out.push(line);line=''}
        for(const c of token){if(line&&textWidth(line+c,size)>width){out.push(line);line=''}line+=c}
      }
      out.push(line);
    }
    return out;
  }
  const txt=(value,x,at,size=9,bold=false,right=false)=>{
    if(!value)return;
    const start=right?x-textWidth(value,size):x;
    cmd+=`BT /${bold?'F2':'F1'} ${size} Tf 0.13 0.24 0.17 rg ${start.toFixed(2)} ${at} Td (${pdfString(value)}) Tj ET\n`;
  };
  const rule=at=>{cmd+=`0.75 0.81 0.77 RG 0.5 w 36 ${at} m 559 ${at} l S\n`};
  const label=month.slice(5)+'/'+month.slice(0,4);
  function startPage(){
    cmd='';
    txt('Kassenbuch · '+label,36,804,19,true);
    txt(p.name||"Kogler's MainEi",36,782,11,true);
    txt('Seite '+(pages.length+1),559,804,10,false,true);
    let at=765;
    if(p.address){for(const line of lines(p.address,505,9).slice(0,3)){txt(line,36,at,9);at-=12}}
    txt('Anfangssaldo: '+euro(data.opening),36,at-8,10);
    txt('Endsaldo: '+euro(data.closing),559,at-8,10,true,true);
    txt('Einnahmen: '+euro(data.in),36,at-26,10);
    txt('Ausgaben: '+euro(data.out),559,at-26,10,false,true);
    txt('Alle erfassten Zahlungsarten · '+fmt(data.rows.length)+' Buchungen',36,at-44,9);
    y=at-67;
    cmd+=`0.90 0.94 0.91 rg 36 ${y-6} 523 19 re f\n`;
    txt('Datum',40,y,9,true);txt('Beschreibung / Beleg',112,y,9,true);txt('Zahlungsart',330,y,9,true);txt('Einnahme',480,y,9,true,true);txt('Ausgabe',555,y,9,true,true);
    y-=20;
  }
  function finishPage(){
    rule(42);
    txt('MainEi · Kassenbuch '+label,36,28,8);
    pages.push(cmd);
  }
  startPage();
  if(!data.rows.length){txt('Keine Buchungen in diesem Monat.',40,y,10);y-=20}
  for(const r of data.rows){
    const customer=state.customers.find(c=>c.id===r.customer)?.name;
    const desc=[r.title,[r.category,r.receipt?'Beleg '+r.receipt:'',customer||''].filter(Boolean).join(' · '),r.notes||''].filter(Boolean).flatMap(s=>lines(s,207,9));
    const method=lines(paymentLabel(r),78,9);
    const count=Math.max(1,desc.length,method.length);
    let i=0;
    while(i<count){
      if(y<75){finishPage();startPage()}
      const available=Math.max(1,Math.floor((y-63)/12));
      const last=Math.min(count,i+available);
      if(i===0){
        txt(date(r.date),40,y);
        txt(euro(r.cents),r.type==='Einnahme'?480:555,y,9,true,true);
      }else if(i>0){txt('Fortsetzung',40,y,8)}
      while(i<last){
        txt(desc[i]||'',112,y,9,i===0);
        txt(method[i]||'',330,y);
        i++;y-=12;
      }
      if(i<count){finishPage();startPage()}
      else{rule(y+4);y-=8}
    }
  }
  finishPage();
  return pdfPagesBytes(pages);
}
function exportCashBook(month=cashPdfMonth){
  if(blocked){alert('Keine lesbaren Daten zum Exportieren.');return}
  try{
    if(!validCashMonth(month))throw Error('Bitte einen gültigen Monat auswählen.');
    exportFile('MainEi_Kassenbuch_'+month+'.pdf',btoa(cashBookPdfBytes(month)),'application/pdf',true);
  }catch(e){alert('PDF konnte nicht erstellt werden: '+e.message)}
}

function pdf(doc){exportFile('MainEi_'+doc.number+'.pdf',btoa(pdfBytes(doc)),'application/pdf',true)}function csv(){let cell=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"';let rows=[['Datum','Art','Beschreibung','Kategorie','Zahlungsart','Betrag EUR','Beleg','Kunde'],...db.cash.map(x=>[x.date,x.type,x.title,x.category,paymentLabel(x),(x.cents/100).toFixed(2).replace('.',','),x.receipt,name('customers',x.customer)])];exportFile('MainEi_Kassenbuch_'+today()+'.csv','\uFEFF'+rows.map(a=>a.map(cell).join(';')).join('\r\n'),'text/csv')}
document.addEventListener('click',async e=>{let b=e.target.closest('button');if(!b)return;let d=b.dataset;if(d.view)setView(d.view);else if(d.add)openEditor(d.add);else if(d.edit)openEditor(d.edit,d.id);else if(d.del)remove(d.del,d.id);else if(d.action){let a=d.action,id=d.id;if(a==='pay')pay(id);if(a==='payCustomer')openBatchPaymentEditor(id,d.scope);if(a==='editPayment')openPaymentEditor('editPayment',id);if(['ordersActive','ordersUnpaid','ordersArchive'].includes(a)){orderTab=a==='ordersArchive'?'archive':a==='ordersUnpaid'?'unpaid':'active';search='';render()}if(a==='suborder')await suborder(id,d.subDay,d.onlyDue==='1');if(a==='weekSubOrder')await createWeekSubOrders(d.weekStart,id,d.subDay);if(a==='weekSubOrders')await createWeekSubOrders(d.weekStart);if(a==='deliver')change(next=>{let o=next.orders.find(x=>x.id===id);o.status='Geliefert';if(!o.delivery)o.delivery=today()});if(a==='invoice'||a==='delivery')makeDoc(id,a==='invoice'?'Rechnung':'Lieferschein');if(a==='pdf'){let x=find('docs',id);if(x)pdf(x)}if(a==='csv')csv();if(a==='cashPdf')exportCashBook($('cashPdfMonth')?.value||cashPdfMonth);if(a==='backup'){if(blocked){alert('Keine lesbaren Daten zum Exportieren.');return}exportFile('MainEi_Sicherung_'+today()+'.json',JSON.stringify({version:2,data:db},null,2),'application/json')}if(a==='import')$('importFile').click()}});$('more').onclick=()=>setView('more');$('main').addEventListener('input',e=>{if(e.target.id==='search'){search=e.target.value;$('results').innerHTML=records(view)}});$('main').addEventListener('change',e=>{if(e.target.id==='cashPdfMonth'){if(validCashMonth(e.target.value))cashPdfMonth=e.target.value}if(e.target.id==='mode'){yearMode=e.target.value==='year';render()}if(e.target.id==='period'){let v=e.target.value;if(yearMode&&/^\d{4}$/.test(v))period=v+'-'+period.slice(5);else if(/^\d{4}-\d{2}$/.test(v))period=v;render()}if(e.target.id==='theme'){theme=e.target.value;try{localStorage.setItem('mainei-theme',theme)}catch(e){}applyTheme()}});matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme);$('importFile').addEventListener('change',async e=>{let file=e.target.files[0];if(!file)return;try{let p=JSON.parse(await file.text());if(![1,2].includes(p.version))throw Error('Unbekannte Sicherungsversion');let next=migrate(p.data);if(syncMeta){alert('Import bei verbundenem Hof gesperrt. Bitte zuerst eine separate lokale Installation für die Wiederherstellung verwenden.');return}if(busy||!confirm('Alle aktuellen Daten durch diese Sicherung ersetzen?'))return;let wasBlocked=blocked;blocked=false;try{await persist(next);render();toast('Sicherung eingespielt')}catch(err){blocked=wasBlocked;throw err}}catch(err){alert('Import fehlgeschlagen: '+err.message)}finally{e.target.value=''}});render();
