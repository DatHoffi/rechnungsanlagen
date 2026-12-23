// Vorlagen: nur im Browserspeicher dieses Geräts, nie im Netz
import {cleanTemplate} from './core3.js';
const KT='smartattach.vorlagen';
let mem={};
const get=k=>{try{const x=localStorage.getItem(k);return x?JSON.parse(x):mem[k]}catch(e){return mem[k]}};
const put=(k,v)=>{mem[k]=v;try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
export const canStore=()=>{try{localStorage.setItem('smartattach.test','1');localStorage.removeItem('smartattach.test');return true}catch(e){return false}};
export const templates=()=>{const a=get(KT);return(Array.isArray(a)?a:[]).map(cleanTemplate).filter(Boolean)};
const same=(a,b)=>a.toLowerCase()===b.toLowerCase();
export const hasTemplate=n=>templates().some(t=>same(t.name,n));
const sorted=a=>a.sort((x,y)=>x.name.localeCompare(y.name,'de',{numeric:true}));
export const saveTemplate=t=>put(KT,sorted(templates().filter(x=>!same(x.name,t.name)).concat(t)));
export const replaceTemplate=(old,t)=>put(KT,sorted(templates().filter(x=>!same(x.name,old)&&!same(x.name,t.name)).concat(t)));
export const removeTemplate=n=>put(KT,templates().filter(x=>!same(x.name,n)));
export const exportTemplates=()=>JSON.stringify({art:'dis-smartattach-vorlagen',version:1,vorlagen:templates()},null,1);
export function importTemplates(txt){
  let d;try{d=JSON.parse(txt.replace(/^\uFEFF/,''))}catch(e){throw new Error('Das ist keine Vorlagen-Datei.')}
  if(!d||d.art!=='dis-smartattach-vorlagen'||!Array.isArray(d.vorlagen))throw new Error('Das ist keine Vorlagen-Datei.');
  const all=templates();let added=0,known=0;
  for(const r of d.vorlagen.slice(0,200)){const t=cleanTemplate(r);if(!t)continue;
    const twin=all.find(x=>same(x.name,t.name));
    if(twin&&JSON.stringify(twin)===JSON.stringify(t)){known++;continue}
    if(twin){const b=t.name;let n=2;while(all.some(x=>same(x.name,b+' ('+n+')')))n++;t.name=b+' ('+n+')'}
    all.push(t);added++}
  if(!added&&!known)throw new Error('Die Datei enthält keine lesbaren Vorlagen.');
  return{added,known,stored:added?put(KT,sorted(all)):true};
}
/* Anhang-Zähler: gesendet wird nur eine Anzahl. Auf dem Gerät wird dafür nichts gespeichert. */
export const TEAM=__TEAM__;
let open=0,busy=false;
try{const p=JSON.parse(localStorage.getItem('smartattach.offen'));if(Array.isArray(p))open=Math.max(0,Math.floor(+p[1])||0);localStorage.removeItem('smartattach.offen');localStorage.removeItem('smartattach.zaehler')}catch(e){}
export const count=n=>{if(TEAM)open+=n};
export async function team(){
  if(!TEAM||busy)return null;busy=true;let t=0;
  const p=Math.min(5000,open);open-=p;let ok=false;
  try{const ctl=new AbortController();t=setTimeout(()=>ctl.abort(),8000);
    const r=await fetch(TEAM,Object.assign({signal:ctl.signal,credentials:'omit',cache:'no-store'},p?{method:'POST',body:'0,'+p,keepalive:true}:{}));
    if(!r.ok)return null;ok=true;const d=await r.json(),n=d&&d.all&&d.all[1];return Number.isFinite(n)&&n>=0?n:null}
  catch(e){return null}finally{clearTimeout(t);busy=false;if(!ok)open+=p}
}
export const onChange=f=>addEventListener('storage',e=>{if(!e.key||e.key===KT)f()});

// wer gleich nach dem Speichern schließt, wird trotzdem mitgezählt
addEventListener('pagehide',()=>{if(TEAM&&open>0)try{if(navigator.sendBeacon(TEAM,'0,'+Math.min(5000,open)))open=0}catch(e){}});
