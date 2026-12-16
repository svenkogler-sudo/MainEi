'use strict';
// One shared snapshot, optimistic revision checks, no silent remote overwrites.
(()=>{
const fixedConfig={url:'https://syxmnkssxdljnwlfvkjh.supabase.co',key:'sb_publishable_T87Uguh8YSVkMid3JLlVNQ_VBmCYkWC'};
let session=null, working=false, conflict=false, message='', timer=null, retryAfter=0, remembered=false;
const SESSION_KEY='mainei.auth.session.v1';
// Only the HTTPS web app persists tokens. Passwords are never stored here.
const canRemember=location.protocol==='https:';
function savedSession(c){
 if(!canRemember||!c)return null;
 try{const x=JSON.parse(localStorage.getItem(SESSION_KEY));if(x?.url===c.url&&x.key===c.key&&typeof x.session?.access==='string'&&typeof x.session?.refresh==='string'&&typeof x.session?.id==='string'&&x.session.id&&Number.isFinite(x.session.until))return x.session;}catch(e){}return null;
}
function saveSession(c){
 if(!canRemember||!session?.id)return false;
 try{localStorage.setItem(SESSION_KEY,JSON.stringify({url:c.url,key:c.key,session}));return true;}catch(e){return false;}
}
function forgetSession(){
 const old=session;session=null;remembered=false;
 try{const x=JSON.parse(localStorage.getItem(SESSION_KEY));if(!old||x?.session?.id===old.id)localStorage.removeItem(SESSION_KEY);}catch(e){}
}
function authLock(fn){return navigator.locks?.request?navigator.locks.request('mainei-auth-session',fn):fn();}

const badge=$('cloudBadge');
const canonical=v=>Array.isArray(v)?'['+v.map(canonical).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}':JSON.stringify(v);
const equal=(a,b)=>canonical(a)===canonical(b);
const isEmpty=()=>keys.every(k=>db[k].length===0);
const configOK=c=>!!c&&/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(c.url)&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(c.key);
const validRemote=r=>{if(!r||!Number.isSafeInteger(r.revision)||r.revision<0||(r.data===null&&r.revision!==0))throw Error('Ungültige Serverantwort.');return {...r,data:r.data===null?null:migrate(r.data)}};
async function request(c,action,body={},token=''){
 if(!configOK(c))throw Error('Projekt-URL oder öffentlicher Schlüssel ungültig.');
 const paths={login:'/auth/v1/token?grant_type=password',refresh:'/auth/v1/token?grant_type=refresh_token',read:'/rest/v1/rpc/mainei_read',write:'/rest/v1/rpc/mainei_write'};
 let r;
 if(window.webkit?.messageHandlers?.maineiCloud){r=await window.webkit.messageHandlers.maineiCloud.postMessage({url:c.url,key:c.key,action,body:JSON.stringify(body),token});}
 else {let ctrl=new AbortController(),t=setTimeout(()=>ctrl.abort(),12000);try{const headers={apikey:c.key,'Content-Type':'application/json'};if(token)headers.Authorization='Bearer '+token;let res=await fetch(c.url+paths[action],{method:'POST',headers,body:JSON.stringify(body),signal:ctrl.signal,redirect:'error'});r={status:res.status,text:await res.text()}}finally{clearTimeout(t)}}
 if(r.status<200||r.status>=300){let err=Error(action==='login'?'Anmeldung fehlgeschlagen (HTTP '+r.status+'). E-Mail, Passwort und Projekt prüfen.':r.status===403?'Kein Hofzugriff. Benutzerfreigabe prüfen.':'Serverfehler (HTTP '+r.status+').');err.status=r.status;throw err}return JSON.parse(r.text);
}
function acceptSession(r){if(!r.access_token||!r.refresh_token)throw Error('Keine gültige Anmeldung.');session={access:r.access_token,refresh:r.refresh_token,until:Date.now()+Number(r.expires_in||3600)*1000,email:r.user?.email||session?.email||'',id:r.user?.id||session?.id||''};}
async function access(c){
 if(!session)throw Error('Bitte anmelden.');
 return authLock(async()=>{
  if(!session)throw Error('Bitte anmelden.');
  if(remembered){const latest=savedSession(c);if(!latest||latest.id!==session.id){session=null;remembered=false;throw Error('Bitte erneut anmelden.');}session=latest;}
  if(session.until-Date.now()<90000){
   try{acceptSession(await request(c,'refresh',{refresh_token:session.refresh}));if(remembered)remembered=saveSession(c);}
   catch(e){if(e.status===400||e.status===401){forgetSession();throw Error('Sitzung abgelaufen. Bitte erneut anmelden.');}throw e;}
  }
  return session.access;
 });
}
async function logout(){
 if(!session)return;
 await lock(async()=>{
  const c=syncMeta||fixedConfig;
  let token;try{token=await access(c);}catch(e){}
  forgetSession();conflict=false;
  if(canRemember&&token){const ctrl=new AbortController(),t=setTimeout(()=>ctrl.abort(),5000);try{const r=await fetch(c.url+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:c.key,Authorization:'Bearer '+token},signal:ctrl.signal,redirect:'error'});if(!r.ok)throw Error('logout');}catch(e){message='Lokal abgemeldet · Serverabmeldung nicht bestätigt';}finally{clearTimeout(t)}}
 });
}
async function read(c){return validRemote(await request(c,'read',{},await access(c)))}
const meta=(c,r,dirty)=>({...c,revision:r,dirty,lastSync:dirty?(syncMeta?.lastSync||null):new Date().toISOString()});
function textStatus(){if(working)return 'Synchronisierung läuft …';if(conflict)return 'Konflikt – lokale Daten gesichert, Abgleich erforderlich';if(message)return message;if(!syncMeta)return 'Lokal · noch nicht verbunden';if(!session)return syncMeta.dirty?'Lokal gespeichert · Anmeldung zum Abgleich':'Lokal verfügbar · Anmeldung erforderlich';if(syncMeta.dirty)return 'Lokale Änderungen noch nicht übertragen';return 'Hof verbunden · synchronisiert'}
function paint(force=false){let s=textStatus();badge.textContent=s;badge.dataset.state=conflict||message?'error':session&&!syncMeta?.dirty&&!working?'ok':'';let panel=$('cloudPanel');if(!panel)return;if(!force&&panel.contains(document.activeElement)&&document.activeElement?.tagName==='INPUT')return;
 let c=syncMeta||fixedConfig;let fixed=configOK(c);panel.innerHTML=`<h2>Gemeinsamer Hof</h2><p class="cloudnote" role="status">${esc(s)}</p>${syncMeta?.lastSync?`<p class="muted cloudnote">Letzter bestätigter Abgleich: ${esc(new Date(syncMeta.lastSync).toLocaleString('de-DE'))}</p>`:''}${session?`<p>${esc(session.email)}</p><div class="cloudbuttons"><button id="cloudNow" ${working?'disabled':''}>Jetzt synchronisieren</button><button id="cloudLogout" ${working?'disabled':''}>Abmelden</button></div>`:`<form id="cloudLogin" class="cloudform">${fixed?`<input type="hidden" name="url" value="${esc(c.url)}"><input type="hidden" name="key" value="${esc(c.key)}">`:`<label>Supabase Projekt-URL<input name="url" type="url" value="${esc(c.url||'')}" required></label><label>Publishable Key<input name="key" value="" autocomplete="off" required></label>`}<label>E-Mail<input name="email" type="email" autocomplete="username" required></label><label>Passwort<input name="password" type="password" autocomplete="current-password" required></label><button class="primary" ${working?'disabled':''}>Anmelden</button></form>`}${conflict&&session?`<div class="notice">Beide Datenstände unterscheiden sich. Es wird nichts überschrieben. Exportiere zuerst deine lokalen Daten. Danach kannst du den aktuellen Hofstand laden und fehlende Änderungen von Hand nachtragen.</div><div class="cloudbuttons"><button id="cloudBackup">Lokale Sicherung exportieren</button><button id="cloudPull" ${working?'disabled':''}>Hofstand übernehmen …</button></div>`:''}<p class="muted cloudnote">Die Hofdaten bleiben auch ohne Internet auf diesem Gerät. Die Anmeldung schützt den Online-Zugriff, nicht die lokal gespeicherten Daten. ${canRemember?'Die Anmeldung bleibt auf diesem Gerät gespeichert, bis du dich abmeldest oder die Sitzung abläuft.':'Nach einem App-Neustart erneut anmelden.'} Keine Hintergrund-Synchronisierung bei geschlossener App.</p>`;
 panel.querySelector('#cloudLogin')?.addEventListener('submit',async e=>{e.preventDefault();let f=new FormData(e.target);let c={url:String(f.get('url')).trim().replace(/\/$/,''),key:String(f.get('key')).trim()};let email=String(f.get('email')).trim(),password=String(f.get('password'));e.target.elements.password.value='';if(!configOK(c)){alert('Bitte die Supabase Projekt-URL und den sb_publishable_ Schlüssel verwenden. Keine Secret- oder Service-Role-Schlüssel.');return}if(syncMeta&&(c.url!==syncMeta.url||c.key!==syncMeta.key))return;await lock(async()=>{try{acceptSession(await request(c,'login',{email,password}));let r=await read(c);if(!syncMeta){if(r.data===null){await persist(db,meta(c,0,true));}else if(isEmpty()||equal(db,r.data)){await persist(r.data,meta(c,r.revision,false));}else{await persist(db,meta(c,null,true));conflict=true;}}await reconcile(c,r);remembered=saveSession(c);if(canRemember&&!remembered)message='Anmeldung aktiv · Sitzung konnte nicht dauerhaft gespeichert werden';}catch(e){forgetSession();throw e}})});
 panel.querySelector('#cloudNow')?.addEventListener('click',()=>sync(true));
 panel.querySelector('#cloudLogout')?.addEventListener('click',()=>logout());
 panel.querySelector('#cloudBackup')?.addEventListener('click',backup);
 panel.querySelector('#cloudPull')?.addEventListener('click',()=>{if(!confirm('Hast du eine lokale Sicherung exportiert? Der lokale Stand wird durch den aktuellen Online-Hofstand ersetzt. Nicht übertragene Änderungen müssen von Hand nachgetragen werden.'))return;lock(async()=>{let r=await read(syncMeta);if(r.data===null)throw Error('Kein Online-Hofstand vorhanden. Lokale Daten bleiben erhalten.');await persist(r.data,meta(syncMeta,r.revision,false));conflict=false;render();})});
}
function backup(){exportFile('MainEi_Sicherung_'+today()+'.json',JSON.stringify({version:2,data:db},null,2),'application/json')}
async function lock(fn){if(working||busy||blocked)return;working=true;busy=true;message='';paint(true);try{await fn();retryAfter=0}catch(e){retryAfter=Date.now()+45000;if(e.status===401||e.status===403)forgetSession();message=e.message==='Failed to fetch'||e.name==='AbortError'?'Keine Verbindung · lokale Daten bleiben erhalten':String(e.message||'Abgleich fehlgeschlagen');}finally{working=false;busy=false;paint(true)}}
async function reconcile(c,r){
 if(r.data!==null&&equal(db,r.data)){if(syncMeta.dirty||syncMeta.revision!==r.revision)await persist(db,meta(c,r.revision,false));conflict=false;return}
 if(syncMeta.revision===null||(syncMeta.dirty&&syncMeta.revision!==r.revision)||(r.data===null&&syncMeta.revision!==0)){conflict=true;return}
 if(!syncMeta.dirty){if(r.data!==null&&r.revision!==syncMeta.revision){await persist(r.data,meta(c,r.revision,false));render()}conflict=false;return}
 if(new TextEncoder().encode(JSON.stringify(db)).length>7000000)throw Error('Hofdaten zu groß für den Cloud-Abgleich (7 MB). Lokal gespeichert; bitte Sicherung exportieren.');
 let result=await request(c,'write',{expected_revision:syncMeta.revision,next_data:db},await access(c));
 if(result.conflict){conflict=true;return}if(!Number.isSafeInteger(result.revision)||result.revision!==syncMeta.revision+1)throw Error('Speicherbestätigung fehlt. Lokaler Stand bleibt erhalten.');
 await persist(db,meta(c,result.revision,false));conflict=false;
}
async function sync(manual=false){if(!session||!syncMeta||blocked||working||busy||(!manual&&(Date.now()<retryAfter||navigator.onLine===false||$('modal').open||document.hidden||['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName))))return;await lock(async()=>{await reconcile(syncMeta,await read(syncMeta))})}
function schedule(){clearTimeout(timer);timer=setTimeout(()=>sync(),700)}
const previousRender=render;render=function(){previousRender();paint()};window.mainEiCloud={paint,schedule};badge.onclick=()=>setView('settings');document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});window.addEventListener('online',()=>sync());setInterval(()=>sync(),15000);
window.addEventListener('storage',e=>{if(e.key!==SESSION_KEY||!remembered||!session)return;const latest=savedSession(syncMeta||fixedConfig);if(!latest||latest.id!==session.id){session=null;remembered=false;conflict=false;message='Bitte anmelden.';paint(true);}else{session=latest;}});
if(!blocked&&syncMeta&&configOK(syncMeta)){
 const saved=savedSession(syncMeta);
 if(saved){session=saved;remembered=true;message='Gespeicherte Anmeldung wird geprüft …';}
}
paint();if(remembered)sync(true);

})();
