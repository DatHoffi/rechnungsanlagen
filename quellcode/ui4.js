import {learnPick,describePick,toTemplate as asTpl,makeDoc,likeness,merge,needed,sameCol,readBook,guess,headOf,suggest,columns,match,applyTemplate,toTemplate,analyse,makePdf,makeZip,cleanNote,unprintable,fmtSum,fmtCell,safeName,finalNames} from './core3.js';
import * as store from './store4.js';
const at=function(i){i=Math.trunc(i)||0;return this[i<0?this.length+i:i]};for(const P of[Array.prototype,Uint8Array.prototype.__proto__,String.prototype])if(!P.at)Object.defineProperty(P,'at',{value:at,configurable:true,writable:true});
const $=id=>document.getElementById(id);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const fill=(p,...k)=>{while(p.firstChild)p.removeChild(p.firstChild);k.forEach(x=>p.appendChild(x))};
let urls=[],run=0,items=[],zipName='';
const url=(d,t)=>{const u=URL.createObjectURL(new Blob([d],{type:t}));urls.push(u);return u};
let view='start';
const mark=()=>{try{if(view!=='start'&&!(history.state&&history.state.sa))history.pushState({sa:1},'')}catch(e){}};
const show=s=>{view=s;$('tutw').hidden=s==='tut'||s==='busy';tutOpen(false);for(const x of['start','tut','files','choose','align','setup','busy','result'])$(x).hidden=x!==s;mark()};
const wait=ms=>new Promise(r=>setTimeout(r,ms||0));
const read=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(new Uint8Array(r.result));r.onerror=()=>no(new Error('Die Datei konnte nicht gelesen werden. Ist sie noch in Excel geöffnet oder nur online verfügbar?'));r.readAsArrayBuffer(f)});
function save(data,type,name){const a=el('a');a.href=url(data,type);a.download=name;a.style.display='none';document.body.appendChild(a);a.click();document.body.removeChild(a)}
const put=(p,...k)=>{k.forEach(x=>p.appendChild(x));return p};
const btn=(c,t,f,al)=>{const b=el('button',c,t);b.type='button';if(al)b.setAttribute('aria-label',al);b.addEventListener('click',f);return b};
const icon=n=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),u=document.createElementNS('http://www.w3.org/2000/svg','use');s.setAttribute('class','ic');s.setAttribute('aria-hidden','true');u.setAttribute('href',n);s.appendChild(u);return s};
// kleiner Knopf mit Symbol
const sb=(ic,t,f,al)=>{const b=btn('sb','',f,al);return put(b,icon('#i-'+ic),el('span','',t))};
const opts=(sel,list,val)=>{fill(sel,...list.map(([v,t])=>{const o=el('option','',t);o.value=v;return o}));sel.value=val};
const msg=(id,t)=>{$(id).textContent=t||'';$(id).hidden=!t};
const top0=()=>scrollTo(0,0);
// cur: die geladene Datei mit Blatt, Kopfzeile, Einstellungen und Ergebnis
let cur=null;
/* ---------- Zähler: nur eine nette Zahl am Rand ---------- */
const CHEER=[['Wow, schon ',' Anhänge in smart attach erzeugt!'],['Läuft! Schon ',' Anhänge aus smart attach.'],['Schon ',' Anhänge in smart attach. Nicht schlecht!']][Math.floor(Math.random()*3)];
let seen=null,timer=0,tick=0;
function counter(ms){if(!store.TEAM)return;clearTimeout(timer);timer=setTimeout(async()=>{const n=await store.team();if(n!=null)cheer(n)},ms||0)}
function cheer(n){const c=n===0?['Noch kein Anhang erzeugt. Wer macht den ersten?','']:n===1?['Wow, der erste Anhang ist da!','']:CHEER,b=$('cn'),put=x=>{b.textContent=x.toLocaleString('de-DE')};
  $('ca').textContent=c[0];$('cz').textContent=c[1];b.hidden=n<2;$('cnt').hidden=false;
  const from=seen==null?n:seen;seen=n;clearInterval(tick);if(n<=from){put(n);return}
  const el=$('cnt');el.classList.remove('hop');void el.offsetWidth;el.classList.add('hop');
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches){put(n);return}
  let i=0;tick=setInterval(()=>{i++;put(Math.round(from+(n-from)*i/20));if(i>=20)clearInterval(tick)},35)}
// jeder Anhang zählt je hochgeladener Datei einmal, auch wenn er mehrfach gespeichert wird
function issued(gs){const f=gs.filter(g=>!cur.done['$'+g.name]);f.forEach(g=>{cur.done['$'+g.name]=1});if(f.length){store.count(f.length);counter(600)}}
/* ---------- Vorlagen auf der Startseite ---------- */
const describe=t=>{const h=k=>(t.cols.find(c=>c.k===k)||{}).h||k;return`Eine PDF je „${h(t.group)}“, Dateiname aus ${t.parts.map(p=>p.t==='col'?`„${h(p.k)}“`:p.t==='text'?`Text „${p.x}“`:p.t==='file'?'Excel-Name':'Datum').join(' + ')}`};
function library(){
  const ts=store.templates();
  $('libnote').textContent=!store.canStore()?'Dieser Browser erlaubt smart attach kein dauerhaftes Speichern. Sichere deine Vorlagen als Datei und lade sie beim nächsten Mal wieder.'
    :ts.length?'Gespeichert nur in diesem Browser. Als Datei kannst du sie sichern oder an Kollegen weitergeben.'
    :'Noch keine Vorlage gespeichert. Lade eine Excel-Datei hoch, lege die Spalten fest und gib der Vorlage einen Namen.';
  $('export').hidden=!ts.length;
  fill($('lib'),...ts.map(t=>{const li=el('li'),w=el('div','who');put(w,el('b','',t.name),el('small','',describe(t)));
    let armed=false;const say=(t,c)=>{d.lastChild.textContent=t;d.className='sb'+c};const d=sb('del','Löschen',()=>{if(!armed){armed=true;say('Wirklich löschen?',' hot');setTimeout(()=>{armed=false;say('Löschen','')},4000);return}store.removeTemplate(t.name);library();msg('libmsg',`Vorlage „${t.name}“ ist gelöscht.`)},'Vorlage '+t.name+' löschen');
    return put(li,w,put(el('div','acts'),sb('edit','Ändern',()=>editTemplate(t),'Vorlage '+t.name+' ändern'),d))}));
}
$('export').addEventListener('click',()=>save(store.exportTemplates(),'application/json','SmartAttach-Vorlagen.json'));
$('import').addEventListener('click',()=>$('tfile').click());
$('tfile').addEventListener('change',()=>{const f=$('tfile').files[0];$('tfile').value='';loadTemplates(f)});
async function loadTemplates(f){
  if(!f)return;show('start');msg('error');
  try{const by=await read(f);let t='';for(let i=0;i<by.length;i+=8192)t+=String.fromCharCode.apply(null,by.subarray(i,i+8192));
    const x=store.importTemplates(decodeURIComponent(escape(t)));library();
    msg('libmsg',(x.added===1?'1 Vorlage geladen.':x.added?`${x.added} Vorlagen geladen.`:'')+(x.known?` ${x.known} waren schon vorhanden.`:'')+(x.stored?'':' Sie bleiben nur bis zum Schließen der Seite erhalten.'))}
  catch(e){msg('error',e instanceof URIError?'Das ist keine Vorlagen-Datei.':e.message)}
}
/* ---------- Datei öffnen ---------- */
// pile: die ausgewählten Dateien, solange noch nichts verarbeitet ist
let pile=[];
async function handle(list){
  const fs=Array.from(list||[]);if(!fs.length)return;if(fs.length===1&&/\.json$/i.test(fs[0].name))return loadTemplates(fs[0]);
  const add=view==='files',my=++run;if(!add){pile=[];own.clear()}const many=add||fs.length>1,bad=[];
  urls.forEach(u=>URL.revokeObjectURL(u));urls=[];making=false;msg('error');msg('libmsg');msg('fresh');
  $('busyh').textContent=fs.length>1?'Dateien werden gelesen':'Datei wird gelesen';show('busy');$('bar').style.width='4%';
  for(let i=0;i<fs.length;i++){const f=fs[i];$('busytext').textContent=f.name;await wait(20);
    try{
      if(pile.some(x=>x.name===f.name&&x.size===f.size))throw new Error('Die Datei ist schon in der Liste.');
      const book=readBook(await read(f));if(my!==run)return;pile.push({book,name:f.name,size:f.size,g:guess(book)});
    }catch(e){if(my!==run)return;console.error(e);const t=e&&e.message?e.message:'Die Datei konnte nicht verarbeitet werden.';if(!many){msg('error',t);show('start');top0();return}bad.push(`„${f.name}“: ${t}`)}
    $('bar').style.width=100*(i+1)/fs.length+'%'}
  if(many){if(pile.length)return drawPile(bad.join(' '));msg('error',bad.join(' '));show('start');top0()}else begin();
}
function drawPile(err){
  cur=null;const n=pile.length;$('fh').textContent=n===1?'1 Excel-Datei ausgewählt':`${n} Excel-Dateien ausgewählt`;msg('ferr',err);
  const like=n>1&&pile.slice(1).every(x=>likeness(pile[0],x)>=0.8);$('fmode').hidden=n<2;if(!err||!$('fmode').dataset.set){$('fsec').checked=!like;$('feach').checked=like;$('fone').checked=false}
  $('fhint').textContent=n<2?'':like?'Die Dateien sind gleich aufgebaut. Du kannst sie für sich verarbeiten oder zu einer Tabelle zusammenführen.':'Die Dateien sind unterschiedlich aufgebaut. Abschnitte passen meist besser.';
  $('fgo').lastChild.textContent=n===1?'Weiter':'Weiter';
  fill($('flist'),...pile.map((x,i)=>{const w=el('div','who'),r=x.book.rows(x.g.si);put(w,el('b','',x.name),el('small','',`Blatt „${x.book.sheets[x.g.si].name}“, Spaltennamen in Zeile ${r[x.g.hi].n}`));
    return put(el('li'),w,sb('x','Entfernen',()=>{pile.splice(i,1);if(pile.length)drawPile();else home('Du kannst jetzt eine neue Excel auswählen.')},x.name+' entfernen'))}));
  show('files');top0();
}
$('fgo').addEventListener('click',()=>pile.length>1&&$('fsec').checked?section(0,{files:pile,parts:[]}):pile.length>1&&$('feach').checked?eachStart():begin());$('fmode').addEventListener('change',()=>{$('fmode').dataset.set=1});$('fadd').addEventListener('click',()=>$('file').click());$('fback').addEventListener('click',()=>home('Abgebrochen. Du kannst jetzt eine neue Excel auswählen.'));
function begin(){
  const n=pile.length,first=pile[0].name;
  cur={files:pile,multi:n>1,file:first,label:n>1?`${n} Dateien: ${pile.map(x=>x.name).join(', ')}`:first,zip:first.replace(/\.[^.]+$/,'')+(n===2?'_und_1_weitere':n>2?`_und_${n-1}_weitere`:''),done:{},tpl:'',notes:[],gap:[],from:'start'};
  const g=Object.assign({},pile[0].g,{std:pile.every(x=>x.g.std)}),ts=store.templates().map(t=>({t,m:fit(t)}));
  if(!g.std&&!ts.some(x=>x.m.hit))bring(null,null,false);else choose(ts,g);top0();
}
function eachStart(){
  const all=pile;pile=[all[0]];begin();pile=all;const n=all.length;
  Object.assign(cur,{each:all,label:`${n} Dateien, jede für sich. Einstellungen anhand von ${all[0].name}`,zip:all[0].name.replace(/\.[^.]+$/,'')+`_und_${n-1}_weitere`});
  if(view==='setup')openSetup();else if(view==='choose')$('chs').textContent=cur.label;
}
function section(i,S){
  S.idx=i;const f=S.files[i],n=S.files.length,p=S.parts[i];
  cur={files:[f],multi:false,file:f.name,label:`Datei ${i+1} von ${n}: ${f.name}`,zip:S.files[0].name.replace(/\.[^.]+$/,'')+`_und_${n-1}_weitere`,done:{},tpl:'',notes:[],gap:[],from:'start',sec:S};
  if(p){Object.assign(cur,{book:p.book,si:p.si,hi:p.hi,cfg:JSON.parse(JSON.stringify(p.cfg)),tpl:p.tpl});return openSetup()}
  const g=f.g,ts=store.templates().map(t=>({t,m:fit(t)}));
  if(!g.std&&!ts.some(x=>x.m.hit))bring(null,null,false);else choose(ts,g);top0();
}
// passt die Vorlage zu allen Dateien? Eine Spalte darf in einzelnen Dateien fehlen, nur nicht die Aufteilung
function fit(t){
  const ms=cur.files.map(f=>match(f.book,cur.multi?Object.assign({},t,{multi:true}):t));if(!cur.multi)return Object.assign({ms},ms[0]);
  const missK=needed(t).filter(k=>ms[k===t.group?'some':'every'](m=>m.missK.includes(k))),lab=k=>(t.cols.find(c=>c.k===k)||{}).h||k;
  return{ms,missing:missK.map(lab),ok:!missK.length&&ms.every(m=>m.known),hit:Math.max(...ms.map(m=>m.hit)),known:ms.reduce((a,m)=>a+m.known,0)};
}
/* lädt die Dateien mit Vorlage t (oder ohne) und geht weiter: go = direkt erstellen, sonst Einstellungen */
function bring(t,m,go){
  cur.tpl=t?t.name:'';cur.miss=m?m.missing:[];cur.gap=[];cur.notes=[];cur.note='';
  const F=cur.files.map((f,j)=>{const x=m&&m.ms[j].known?m.ms[j]:f.g;return{book:f.book,name:f.name,si:x.si,hi:x.hi}});
  const use=(book,si,hi)=>{Object.assign(cur,{book,si,hi});if(t){const r=applyTemplate(book,t,si,hi);cur.cfg=r.cfg;cur.notes=r.notes}else cur.cfg=suggest(book,si,hi)};
  if(!cur.multi&&!(t&&t.syn.length)){use(F[0].book,F[0].si,F[0].hi);return go?create():openSetup()}
  const ans={},need=t?needed(t).concat(t.cols.filter(c=>c.show).map(c=>c.k)):null;
  const gaps=r=>r.missing.filter(x=>!need||need.some(k=>sameCol(k,x.k))).map(x=>`„${x.label}“ fehlt in ${x.files.map(f=>`„${f}“`).join(', ')}. Dort bleiben die Felder leer.`);
  const done=r=>{cur.gap=gaps(r);use(r.book,r.si,r.hi);
    if(r.syn.length){const old=(t?t.syn:[]).filter(x=>!r.syn.some(y=>sameCol(y.from,x.from)));cur.cfg.syn=old.concat(r.syn);
      if(t&&go){const ok=store.saveTemplate(Object.assign({},t,{syn:cur.cfg.syn}));library();cur.note=ok?`Die Zuordnung der Spalten ist in der Vorlage „${t.name}“ gespeichert.`:''}}
    go?create():openSetup()};
  const draw=focus=>{const r=merge(F,t,ans),gp=gaps(r),open=r.asks.some(a=>!a.value);
    if(!r.asks.length&&!(go&&gp.length))return done(r);
    $('alh').textContent=r.asks.length?'Welche Spalten gehören zusammen?':'In einer Datei fehlen Spalten';
    $('als').textContent=r.asks.length?'Diese Spaltennamen kommen nicht in allen Dateien vor. Ordne sie zu oder lege sie als eigene Spalte an.':'Du kannst trotzdem weitermachen.';
    fill($('alist'),...r.asks.map(a=>{const w=el('div','who'),q=el('select');put(w,el('b','',`„${a.label}“ aus ${a.file}`),el('small','',a.ex?'Beispiel: '+a.ex:'Ohne Werte'));
      opts(q,[['','Bitte auswählen …']].concat(a.cands.map(([v,l])=>[v,`gehört zu „${l}“`]),[['neu','neue Spalte']]),a.value);q.dataset.id=a.id;q.setAttribute('aria-label',`„${a.label}“ aus ${a.file} zuordnen`);
      q.addEventListener('change',()=>{ans[a.id]=q.value;draw(a.id)});return put(el('li'),w,q)}));
    fill($('algap'),...gp.map(x=>el('li','',x)));$('algap').hidden=!gp.length;
    $('algo').disabled=open;$('algo').onclick=()=>done(r);if(view!=='align'){show('align');top0()}
    if(focus){const q=Array.from($('alist').querySelectorAll('select')).find(x=>x.dataset.id===focus);if(q)q.focus()}};
  draw();
}
$('alback').addEventListener('click',()=>home('Abgebrochen. Du kannst jetzt eine neue Excel auswählen.'));
/* ---------- Vorlage wählen ---------- */
function choose(ts,g){
  const good=ts.filter(x=>x.m.ok).sort((a,b)=>b.m.hit-a.m.hit||b.m.known-a.m.known),part=ts.filter(x=>!x.m.ok&&x.m.hit);
  $('cht').textContent=good.length||g.std?'Womit soll die Datei verarbeitet werden?':'Keine Vorlage passt genau';
  $('chs').textContent=cur.label;cur.from='choose';
  const row=(name,text,main,go,edit)=>{const li=el('li'),w=el('div','who');put(w,el('b','',name),el('small','',text));put(li,w);
    if(go)put(li,btn(main?'btn':'btn alt',`Mit „${name}“ verarbeiten`,go));return put(li,sb('edit','Anpassen',edit,name+' anpassen'))};
  const use=(x,go)=>()=>bring(x.t,x.m,go),std=go=>()=>bring(null,null,go);
  const li=good.map((x,i)=>row(x.t.name,describe(x.t),i===0,use(x,true),use(x,false)));
  if(g.std)li.push(row('Standard','Die Einstellungen, die smart attach für diese Datei vorschlägt',!good.length,std(true),std(false)));
  part.forEach(x=>li.push(row(x.t.name,'Passt nicht ganz. In der Datei fehlt: '+x.m.missing.map(k=>`„${k}“`).join(', '),false,null,use(x,false))));
  fill($('chl'),...li);cur.again=()=>choose(ts,g);show('choose');
}
$('chnew').addEventListener('click',()=>bring(null,null,false));
$('chback').addEventListener('click',()=>home('Abgebrochen. Du kannst jetzt eine neue Excel auswählen.'));
/* ---------- Spalten festlegen ---------- */
let colsNow=[];
// Einfach oder Experten: gilt, solange die Seite offen ist
let pro=false;
function level(v){pro=v;const s=$('setup');s.classList[v?'add':'remove']('pro');s.insertBefore($('probar'),v?$('set'):$('serr'));$('protg').lastChild.textContent=v?'Einfache Ansicht':'Experten-Einstellungen';$('protg').setAttribute('aria-expanded',v);simple()}
// was in der einfachen Ansicht nicht zu sehen ist, aber wirkt
function extras(){const c=cur.cfg,b=cur.tplOnly?null:suggest(cur.book,cur.si,cur.hi),o=[];if(c.pick)o.push('Teil der Spalte');
  if(c.cols.some(x=>{const y=b?b.cols.find(z=>z.k===x.k):{show:true,sum:x.sum,fmt:x.fmt,hide:x.hide};return x.k!==c.group&&y&&(x.show!==y.show||x.sum!==y.sum||x.fmt!==y.fmt||x.hide!==y.hide)}))o.push('Spalten');
  if(c.paper!=='auto')o.push('Seitenformat');if(c.note)o.push('Vermerk für alle PDFs');if(b&&(c.title!==b.title||c.top!==b.top))o.push('Kopf der PDF');if(b&&c.fill!==b.fill)o.push('Zeilen ohne Eintrag');if(b&&(!!c.zero!==!!b.zero||c.hideBy!==b.hideBy))o.push('Summen und leere Spalten');return o}
function simple(){if(!cur||!cur.cfg)return;const ps=cur.cfg.parts,one=ps.length===1&&ps[0].t==='col';
  opts($('sname'),colsNow.map(c=>[c.k,c.label]).concat(one?[]:[['*','Eigener Aufbau aus den Experten-Einstellungen']]),one?ps[0].k:'*');if(pro){$('prot').textContent='';return}
  const x=extras();$('prot').textContent=x.length?'Hier ist etwas eingestellt, das auch für diese PDFs gilt: '+x.join(', ')+'.':'Für Spaltenauswahl, Teile einer Spalte, Seitenformat und mehr.'}
$('protg').addEventListener('click',()=>{level(!pro);$('protg').focus();$('protg').scrollIntoView({block:'nearest'})});
$('sname').addEventListener('change',()=>{const k=$('sname').value;if(k==='*')return;const s=cur.tplOnly?null:suggest(cur.book,cur.si,cur.hi).parts[0];cur.cfg.parts=[{t:'col',k,m:s&&s.k===k?s.m:'all'}];drawParts();preview()});
function mode(t){level(pro);$('opt').textContent=t?'':'freiwillig';$('pickbox').hidden=true;$('pickon').checked=false;msg('pickmsg');exI=0;// t: es wird nur eine Vorlage geändert, ohne Excel-Datei
  $('sh').textContent=t?'Vorlage ändern':'Wie soll die Datei aufgeteilt werden?';$('tabstep').hidden=t;$('exh').hidden=t;$('namestep').parentNode.insertBefore($('namestep'),t?$('tabstep'):null);
  $('go').lastChild.textContent=t?'Änderungen speichern':cur.each?`PDFs für alle ${cur.each.length} Dateien erstellen`:cur.sec&&cur.sec.idx<cur.sec.files.length-1?'Weiter zur nächsten Datei':'PDFs erstellen';$('go').firstChild.firstChild.setAttribute('href',t?'#i-ok':'#i-docs');
}
function editTemplate(t){
  run++;cur={tplOnly:true,old:t.name,t,cfg:JSON.parse(JSON.stringify(t)),tpl:t.name,done:{},from:'start'};
  colsNow=t.cols.map(c=>({k:c.k,label:c.h||c.k,ex:'',num:true,date:false}));
  // Spalten, die nur für Aufteilung oder Namen gebraucht werden, müssen auch wählbar sein
  [t.group].concat(t.parts.filter(p=>p.t==='col').map(p=>p.k)).forEach(k=>{if(!colsNow.some(c=>c.k===k)){colsNow.push({k,label:k,ex:'',num:true,date:false});cur.cfg.cols.push({k,h:k,show:false,sum:false,fmt:'auto',hide:'never'})}});
  mode(true);msg('libmsg');msg('fresh');msg('error');$('sfile').textContent='Die Änderungen gelten ab der nächsten Excel-Datei. Fertige PDFs bleiben, wie sie sind.';msg('smiss');
  $('tname').value=t.name;opts($('group'),colsNow.map(c=>[c.k,c.label]),cur.cfg.group);drawCfg();tinfo();show('setup');top0();
}
function storeTemplate(){
  const n=$('tname').value.replace(/\s+/g,' ').trim(),c=cur.cfg;
  if(!n){msg('serr','Bitte gib der Vorlage einen Namen.');$('tname').focus();return}
  if(n.toLowerCase()!==cur.old.toLowerCase()&&store.hasTemplate(n)){msg('serr',`Die Vorlage „${n}“ gibt es schon. Bitte wähle einen anderen Namen.`);$('tname').focus();return}
  const ok=store.replaceTemplate(cur.old,Object.assign({},c,{name:n}));library();home();
  msg('libmsg',ok?`Vorlage „${n}“ ist geändert.`:`Vorlage „${n}“ ist geändert, aber nur bis zum Schließen der Seite. Sichere sie als Datei.`);$('libh').scrollIntoView({block:'center'});
}
function openSetup(){
  mode(false);
  $('sfile').textContent=cur.label;msg('serr');$('picktxt').value='';$('tabsel').hidden='merged'in cur.book;
  const n=[].concat(cur.miss&&cur.miss.length?`Aus der Vorlage „${cur.tpl}“ fehlt in dieser Datei: ${cur.miss.map(k=>`„${k}“`).join(', ')}. Bitte prüfe die Auswahl unten.`:[],cur.gap||[],cur.notes);
  msg('smiss',n.join(' '));
  $('sheetbox').hidden=cur.book.sheets.length<2;opts($('sheet'),cur.book.sheets.map((s,i)=>[i,s.name]),cur.si);
  $('tname').value=cur.tpl;tinfo();drawTable();show('setup');top0();
}
function drawTable(){
  const rs=cur.book.rows(cur.si),brief=r=>r.cells.filter(Boolean).slice(0,4).map(c=>fmtCell(c,'',false,cur.book.d1904)).join(' | ');
  opts($('hrow'),rs.slice(0,60).map((r,i)=>[i,`Zeile ${r.n}: ${brief(r).slice(0,70)}`]),cur.hi);
  const from=Math.max(0,cur.hi-3),part=rs.slice(from,cur.hi+5),w=Math.min(40,part.reduce((m,r)=>Math.max(m,r.cells.length),0));
  fill($('peek'),put(el('tbody'),...part.map((r,j)=>{const tr=el('tr',from+j===cur.hi?'on':from+j<cur.hi?'off':'');put(tr,el('td','',r.n));for(let i=0;i<w;i++)put(tr,el('td','',fmtCell(r.cells[i],'',false,cur.book.d1904)));return tr})));
  colsNow=columns(cur.book,cur.si,cur.hi);
  opts($('group'),colsNow.map(c=>[c.k,c.label]),cur.cfg.group);
  drawCfg();
}
function drawCfg(){
  const c=cur.cfg;drawPick();$('sep').value=c.sep;$('top').checked=c.top;$('zero').checked=!!c.zero;$('fill').checked=!!c.fill;$('title').value=c.title;$('hideby').value=c.hideBy;$('paper').value=c.paper;$('note').value=c.note||'';noteInfo();drawSyn();
  drawCols();drawParts();preview();
}
// gemerkte Zuordnungen, nur beim Ändern einer Vorlage
function drawSyn(){
  const y=cur.tplOnly?cur.cfg.syn||[]:[],lab=k=>(colsNow.find(c=>sameCol(c.k,k))||{}).label||k;$('synstep').hidden=!y.length;
  fill($('syn'),...y.map((x,i)=>put(el('li'),put(el('div','who'),el('b','',x.to?`„${x.from}“ gehört zu „${lab(x.to)}“`:`„${lab(x.from)}“ ist eine eigene Spalte`)),sb('x','Entfernen',()=>{y.splice(i,1);drawSyn()},'Zuordnung '+x.from+' entfernen'))));
}
function drawCols(){
  fill($('cols'),...colsNow.map((c,j)=>{
    const o=cur.cfg.cols.find(x=>x.k===c.k),tr=el('tr'),box=(v,al,f)=>{const i=el('input');i.type='checkbox';i.checked=v;i.setAttribute('aria-label',al+': '+c.label);i.addEventListener('change',()=>{f(i.checked);preview()});return i};
    const s=box(o.sum,'Summieren',v=>{o.sum=v;if(v){o.show=true;p.checked=true}}),p=box(o.show,'Im PDF',v=>{o.show=v;if(!v){o.sum=false;s.checked=false}});
    s.disabled=!c.num||c.k===cur.cfg.group;const f=el('select');opts(f,[['auto','Automatisch']].concat(c.num||c.date?[['num','Zahl (1.234,50)'],['eur','Euro'],['date','Datum']]:[]),o.fmt);f.disabled=!(c.num||c.date);f.setAttribute('aria-label','Anzeigen als: '+c.label);f.addEventListener('change',()=>{o.fmt=f.value});
    const e=el('select');opts(e,[['never','Immer zeigen'],['empty','Ausblenden, wenn leer'],['zero','Ausblenden, wenn leer oder 0']],o.hide);e.setAttribute('aria-label','Leere Spalte: '+c.label);e.addEventListener('change',()=>{o.hide=e.value});
    const x=el('td','v',c.ex);x.hidden=!!cur.tplOnly;return put(tr,el('td','',c.label),x,put(el('td'),p),put(el('td'),s),put(el('td'),f),put(el('td'),e))}));
}
/* ---------- Teil der Spalte markieren ---------- */
let exI=0;
const colVals=()=>{if(cur.tplOnly)return[];const c=colsNow.find(x=>x.k===cur.cfg.group);if(!c)return[];const o=[];for(const r of cur.book.rows(cur.si).slice(cur.hi+1)){const x=r.cells[c.i];if(x&&typeof x.v!=='object'){const t=fmtCell(x,'',false,cur.book.d1904).replace(/\s+/g,' ').trim();if(t)o.push(t)}}return o};
function drawPick(){
  const p=cur.cfg.pick,vs=Array.from(new Set(colVals()));$('pickon').checked=!!p||!$('pickbox').hidden&&$('pickon').checked;$('pickbox').hidden=!$('pickon').checked;$('pickon').disabled=!!cur.tplOnly&&!p;
  $('pickrule').textContent=p?'Regel: '+describePick(p)+'.':'Lösche im Beispiel alles, was nicht dazugehört, und klicke auf „Teil übernehmen“.';
  if(!$('picktxt').value&&vs.length)$('picktxt').value=vs[exI%vs.length];$('picknext').hidden=vs.length<2||!!cur.tplOnly;$('pickuse').hidden=$('pickfree').hidden=!!cur.tplOnly;
}
$('pickon').addEventListener('change',()=>{if(!$('pickon').checked){cur.cfg.pick=null;msg('pickmsg')}$('pickbox').hidden=!$('pickon').checked;drawPick();preview();if($('pickon').checked)$('picktxt').focus()});
$('picknext').addEventListener('click',()=>{exI++;$('picktxt').value='';msg('pickmsg');drawPick()});
const takePick=(v,a,b)=>{
  const r=learnPick(colVals(),v,a,b);if(!r){msg('pickmsg','Daraus lässt sich keine Regel ableiten. Nimm bitte einen anderen Teil.');return}
  cur.cfg.pick=r.rule;msg('pickmsg',r.hit<r.total?`„${r.sel}“ übernommen. In ${r.total-r.hit} von ${r.total} Werten passt die Regel nicht. Versuche es eventuell mit „Anderes Beispiel“ neu.`:`„${r.sel}“ übernommen. Die Regel passt für alle ${r.total} Werte.`);
  drawPick();preview()};
// ist im Feld etwas markiert, gilt genau diese Stelle, sonst die erste passende im angezeigten oder einem anderen Wert
function typed(){const e=$('picktxt'),vs=Array.from(new Set(colVals())),a0=e.selectionStart,b0=e.selectionEnd;
  if(b0>a0&&vs.includes(e.value)&&b0-a0<e.value.length)return takePick(e.value,a0,b0);
  const t=e.value.replace(/\s+/g,' ').trim(),l=t.toLowerCase();if(!t){msg('pickmsg','Gib zuerst den gewünschten Teil ein.');e.focus();return}
  const now=exI%vs.length,has=v=>v.toLowerCase().includes(l),i=vs[now]&&has(vs[now])?now:vs.findIndex(has);if(i<0){msg('pickmsg',`„${t}“ kommt in dieser Spalte nicht vor. Gib einen Teil ein, der so in der Datei steht.`);return}
  if(vs[i].toLowerCase()===l){msg('pickmsg','Das ist noch der ganze Inhalt. Lösche alles, was nicht dazugehört.');e.focus();return}
  exI=i;const a=vs[i].toLowerCase().indexOf(l);takePick(vs[i],a,a+t.length)}
$('pickuse').addEventListener('click',typed);$('picktxt').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();typed()}});
const allCols=v=>{cur.cfg.cols.forEach(c=>{c.show=v;if(!v)c.sum=false});drawCols();preview()};
$('allcols').addEventListener('click',()=>allCols(true));$('nocols').addEventListener('click',()=>allCols(false));
function drawParts(){
  const ps=cur.cfg.parts;
  fill($('parts'),...ps.map((p,i)=>{const d=el('div','part');
    if(p.t==='col'){const a=el('select'),m=el('select');opts(a,colsNow.map(c=>[c.k,c.label]),p.k);opts(m,[['all','ganzer Text'],['nr','nur die Nummer, ohne Zusätze wie Lager']],p.m);
      a.setAttribute('aria-label','Spalte für den Dateinamen');m.setAttribute('aria-label','Was aus der Spalte');a.addEventListener('change',()=>{p.k=a.value;preview()});m.addEventListener('change',()=>{p.m=m.value;preview()});put(d,a,m)}
    else if(p.t==='text'){const t=el('input');t.type='text';t.maxLength=80;t.value=p.x;t.placeholder='Fester Text';t.setAttribute('aria-label','Fester Text im Dateinamen');t.addEventListener('input',()=>{p.x=t.value;preview()});put(d,t)}
    else put(d,el('span','fix',p.t==='file'?'Name der Excel-Datei':'Heutiges Datum'));
    if(i)put(d,sb('left','Nach vorn',()=>{ps.splice(i-1,0,ps.splice(i,1)[0]);drawParts();preview()},'Baustein '+(i+1)+' nach vorn'));
    if(ps.length>1)put(d,sb('x','Entfernen',()=>{ps.splice(i,1);drawParts();preview()},'Baustein '+(i+1)+' entfernen'));
    return d}));
  $('addpart').disabled=ps.length>=6;
}
$('addpart').addEventListener('change',()=>{const t=$('addpart').value;$('addpart').value='';if(!t)return;cur.cfg.parts.push(t==='col'?{t,k:cur.cfg.group,m:'all'}:t==='text'?{t,x:''}:{t});drawParts();preview();const f=$('parts').lastChild.querySelector('select,input');if(f)f.focus()});
const calc=()=>analyse(cur.book,cur.si,cur.hi,cur.cfg,{file:cur.file});
function preview(){
  msg('serr');simple();
  if(cur.tplOnly){const lab=k=>(colsNow.find(c=>c.k===k)||{}).label||k,c=cur.cfg;$('ginfo').textContent='';
    const n=c.parts.map(p=>p.t==='col'?`[${lab(p.k)}]`:p.t==='text'?p.x.trim():p.t==='file'?'[Excel-Name]':'[Datum]').filter(Boolean).join(c.sep);fill($('nex'),el('li','',n+'.pdf'));
    const none=!c.cols.some(x=>x.show);$('go').disabled=none;if(none)msg('serr','Bitte wähle mindestens eine Spalte für das PDF.');return}
  try{const a=calc(),n=finalNames(a.list.map(g=>g.base));
    $('ginfo').textContent=(a.list.length===1?'Ergibt 1 PDF: ':`Ergibt ${a.list.length} PDFs: `)+a.list.slice(0,6).map(g=>`${g.name} (${g.rows.length})`).join(', ')+(a.list.length>6?' …':'')+(a.list.length>150?'. Das sind sehr viele. Ist das die richtige Spalte?':'')+(a.miss?`. In ${a.miss} Zeilen passt die Regel nicht.`:'');
    fill($('nex'),...n.slice(0,4).map(x=>el('li','',x+'.pdf')));$('go').disabled=false}
  catch(e){$('ginfo').textContent='';fill($('nex'));msg('serr',e.message);$('go').disabled=true}
}
const rebase=()=>{const {note,noteSave}=cur.cfg;cur.cfg=Object.assign(suggest(cur.book,cur.si,cur.hi),{note,noteSave});$('picktxt').value='';exI=0;msg('smiss');drawTable()};
$('sheet').addEventListener('change',()=>{cur.si=+$('sheet').value;const i=cur.book.rows(cur.si);if(!i.length){cur.hi=0;msg('serr','Dieses Blatt ist leer.');$('go').disabled=true;fill($('peek'));fill($('cols'));fill($('nex'));$('ginfo').textContent='';opts($('hrow'),[],'');opts($('group'),[],'');return}
  cur.hi=headOf(cur.book,cur.si);rebase()});
$('hrow').addEventListener('change',()=>{cur.hi=+$('hrow').value;rebase()});
$('group').addEventListener('change',()=>{const o=cur.cfg.group,v=$('group').value;cur.cfg.group=v;cur.cfg.pick=null;exI=0;$('picktxt').value='';msg('pickmsg');$('pickon').checked=false;drawPick();cur.cfg.cols.forEach(c=>{if(c.k===v)c.sum=false});drawCols();cur.cfg.parts.forEach(p=>{if(p.t==='col'&&p.k===o)p.k=v});drawParts();preview()});
$('sep').addEventListener('change',()=>{cur.cfg.sep=$('sep').value;preview()});
$('top').addEventListener('change',()=>{cur.cfg.top=$('top').checked});
$('fill').addEventListener('change',()=>{cur.cfg.fill=$('fill').checked;preview()});
$('zero').addEventListener('change',()=>{cur.cfg.zero=$('zero').checked});
$('hideby').addEventListener('change',()=>{cur.cfg.hideBy=$('hideby').value});
$('paper').addEventListener('change',()=>{cur.cfg.paper=$('paper').value});
$('title').addEventListener('input',()=>{cur.cfg.title=$('title').value.trim()});
/* Vermerk für alle PDFs. Der Schalter steht immer erst auf aus: ein einmaliger Text soll nicht unbemerkt in der Vorlage landen */
const odd=t=>{const x=unprintable(t);return x.length?`Diese Zeichen kann die PDF nicht darstellen: ${x.slice(0,8).join(' ')}`:''};
const stored=n=>(store.templates().find(t=>t.name.toLowerCase()===String(n).toLowerCase())||{}).note||'';
function noteInfo(){
  const c=cur.cfg,on=!!c.noteSave,n=$('tname').value.replace(/\s+/g,' ').trim(),old=n?stored(n):'';
  msg('noteodd',odd(c.note));$('notebox').hidden=!!cur.tplOnly;$('notesw').setAttribute('aria-checked',on);$('notelab').textContent='In der Vorlage speichern: '+(on?'an':'aus');
  $('notetxt').textContent=on?(n?'Der Vermerk gehört ab jetzt zur Vorlage und ist bei jeder Erzeugung schon eingetragen.':'Dafür braucht die Vorlage unten noch einen Namen. Ohne Namen gilt der Vermerk nur für diese eine Erzeugung.')
    :old&&old===c.note?'Dieser Vermerk steht schon in der Vorlage und bleibt dort.'
    :'Der Vermerk gilt nur für diese eine Erzeugung. Die Vorlage bleibt unverändert.'+(old?` Dort steht weiterhin: „${old.replace(/\n/g,' ')}“`:'');
}
$('note').addEventListener('input',()=>{cur.cfg.note=cleanNote($('note').value);noteInfo()});
$('notesw').addEventListener('click',()=>{cur.cfg.noteSave=!cur.cfg.noteSave;noteInfo()});
function tinfo(){if(cur&&cur.cfg)noteInfo();const n=$('tname').value.replace(/\s+/g,' ').trim();if(cur&&cur.tplOnly){const own=n.toLowerCase()===cur.old.toLowerCase();$('tinfo').textContent=!n?'Die Vorlage braucht einen Namen.':!own&&store.hasTemplate(n)?`Die Vorlage „${n}“ gibt es schon. Bitte wähle einen anderen Namen.`:own?'':`„${cur.old}“ wird in „${n}“ umbenannt.`;return}$('tinfo').textContent=!n?'Mit einem Namen merkt sich smart attach diese Einstellungen für das nächste Mal. Ohne Namen wird nichts gespeichert.':store.hasTemplate(n)?`Die Vorlage „${n}“ gibt es schon. Sie wird überschrieben.`:`Wird als „${n}“ gespeichert.`}
$('tname').addEventListener('input',tinfo);
/* ---------- Zurück, Abbrechen, Verwerfen ---------- */
let making=false;
function home(t){run++;own.clear();making=false;urls.forEach(u=>URL.revokeObjectURL(u));urls=[];items=[];cur=null;pile=[];fill($('tb'));fill($('tf'));msg('error');msg('libmsg');msg('fresh',t);show('start');top0()}
// Tutorials: von überall erreichbar, Zurück führt an dieselbe Stelle
let tutFrom='start',tutY=0;const tuts=()=>{tutFrom=view;tutY=scrollY;show('tut');top0()};$('tutbtn').addEventListener('click',tuts);
// Maus auf dem Knopf (oder Tab-Taste): die Videos zur aktuellen Seite gleiten auf. Klick: Gesamtübersicht
const TUT={start:[1,5,6],files:[6],choose:[5],align:[6,7],setup:[2,3,5,7],result:[4]};let tutT=0;
function tutOpen(v){clearTimeout(tutT);const w=$('tutw');if(v&&!w.classList.contains('open'))fill($('tutl'),...VID.filter(x=>(TUT[view]||[]).includes(x.id)&&(x.id!==7||view!=='setup'||pro)).map(tile));w.classList[v?'add':'remove']('open');$('tutbtn').setAttribute('aria-expanded',!!v)}
$('tutw').addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')tutOpen(true)});
$('tutw').addEventListener('pointerleave',()=>{clearTimeout(tutT);tutT=setTimeout(()=>tutOpen(false),250)});
$('tutw').addEventListener('keyup',e=>{if(e.key==='Tab')tutOpen(true)});
$('tutw').addEventListener('focusout',e=>{if(e.relatedTarget&&!$('tutw').contains(e.relatedTarget))tutOpen(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&$('play').hidden&&$('tutw').classList.contains('open')){if($('tutm').contains(document.activeElement))$('tutbtn').focus();tutOpen(false)}});
function stepBack(){
  if(view==='result')flush();
  if(view==='tut'){show(tutFrom);scrollTo(0,tutY);return}
  if(view==='setup'){if(cur.from==='choose'&&cur.again)cur.again();else if(cur.sec&&cur.from!=='result')cur.sec.idx?section(cur.sec.idx-1,cur.sec):(pile=cur.sec.files,drawPile());else if(cur.from==='result'&&cur.prev){Object.assign(cur,cur.prev);show('result')}else if(cur.multi||cur.each)drawPile();else return home();top0()}
  else if(view==='busy'){if(!making)return home('Abgebrochen. Du kannst jetzt eine neue Excel auswählen.');run++;making=false;if(cur.by==='choose'&&cur.again){cur.again();top0()}else openSetup()}
  else if(view==='result'){if(cur.by==='choose'&&cur.again){cur.again();top0()}else edit()}
  else if(view==='align'){if(cur.from==='choose'&&cur.again)cur.again();else drawPile();top0()}
  else if(view==='choose'&&cur.sec&&cur.sec.idx)section(cur.sec.idx-1,cur.sec);
  else if(view==='choose'&&(cur.multi||cur.sec||cur.each))drawPile();
  else if(view==='choose'||view==='files')home();
}
document.querySelectorAll('[data-back]').forEach(b=>b.addEventListener('click',stepBack));$('stop').addEventListener('click',stepBack);
$('sback').addEventListener('click',()=>home(cur&&cur.tplOnly?`Abgebrochen. Die Vorlage „${cur.old}“ ist unverändert.`:'Abgebrochen. Du kannst jetzt eine neue Excel auswählen.'));
// Logo: von überall zur Startseite
$('home').addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();if(view==='start')return top0();home(cur&&cur.tplOnly?`Die Vorlage „${cur.old}“ ist unverändert.`:cur?(cur.multi?'Die Dateien sind':`„${cur.file}“ ist`)+` geschlossen. Du kannst jetzt eine neue Excel auswählen.`:'')});
$('again').addEventListener('click',()=>home('Die PDFs sind verworfen. Du kannst jetzt eine neue Excel auswählen.'));
// die Zurück-Taste des Browsers geht einen Schritt zurück, statt die Seite zu verlassen
addEventListener('popstate',()=>{if(!$('play').hidden){unwatch();mark()}else if(view!=='start'){stepBack();mark()}});
$('go').addEventListener('click',()=>{
  if(cur.tplOnly)return storeTemplate();
  const n=$('tname').value.replace(/\s+/g,' ').trim();cur.note='';cur.notes=[];
  if(n){const ok=store.saveTemplate(Object.assign(toTemplate(cur.book,cur.si,cur.hi,cur.cfg,n),cur.cfg.noteSave?{}:{note:stored(n)}));cur.cfg.noteSave=false;cur.tpl=n;library();cur.note=ok?`Vorlage „${n}“ ist gespeichert.`:`Dieser Browser erlaubt kein dauerhaftes Speichern. Sichere die Vorlage „${n}“ auf der Startseite als Datei.`}
  create()});
function edit(){flush();if(cur.sec){const S=cur.sec;section(0,S);cur.from='result';cur.prev=null;return}
  cur.prev={cfg:JSON.parse(JSON.stringify(cur.cfg)),si:cur.si,hi:cur.hi,tpl:cur.tpl};cur.from='result';cur.miss=[];openSetup()}
$('edit').addEventListener('click',edit);
/* ---------- Vermerke je PDF ---------- */
// own: eigene Vermerke, solange dieselben Dateien offen sind. Überstehen „Einstellungen ändern“. Schlüssel: Aufteilung und Wert
const own=new Map();
const noteFor=(key,all)=>own.has(key)?own.get(key).text:all;
// Vermerke, zu denen es nach einer anderen Aufteilung keine PDF gibt, nicht still verschwinden lassen
const lost=out=>{const x=[...own].filter(([k,v])=>v.text&&!out.some(g=>g.key===k)).map(([,v])=>`„${v.name}“`);
  return x.length?[`${x.length===1?'Der Vermerk':'Die Vermerke'} für ${x.slice(0,5).join(', ')}${x.length>5?' …':''} ${x.length===1?'passt':'passen'} zu keiner dieser PDFs. ${x.length===1?'Er bleibt':'Sie bleiben'} gemerkt, falls du die Aufteilung zurückstellst.`]:[]};
function setNote(g,text){
  const all=cur.a.note,t=cleanNote(text);if(t===all)own.delete(g.key);else own.set(g.key,{name:g.name,text:t});
  if(t!==g.note){g.pdf=g.make(t);g.note=t;g.view.href=url(g.pdf,'application/pdf')}
  drawNote(g);
}
function drawNote(g){
  const t=g.note,x=g.noteLine;x.hidden=!t;x.title=t;x.textContent=t?(own.has(g.key)?'Vermerk: ':cur.a.noteTpl?'Vermerk aus der Vorlage: ':'Vermerk für alle PDFs: ')+t.replace(/\n/g,' '):'';
  const b=g.noteBtn;b.className=t?'sb on':'sb';b.firstChild.firstChild.setAttribute('href',t?'#i-edit':'#i-add');b.lastChild.textContent=t?'Vermerk ändern':'Vermerk hinzufügen';b.setAttribute('aria-label',(t?'Vermerk ändern für ':'Vermerk hinzufügen für ')+g.name);
}
function closeNote(g,focus){if(!g.editor)return;g.editor.parentNode.removeChild(g.editor);g.editor=null;g.noteBtn.setAttribute('aria-expanded',false);if(focus)g.dots.focus()}
function openNote(g,i,tr){
  if(g.editor)return closeNote(g,true);
  const all=cur.a.note,src=cur.a.noteTpl?'aus der Vorlage':'für alle PDFs',row=el('tr','memo'),td=el('td'),box=el('div','mbox'),l=el('label','lab',`Vermerk für ${names()[i]}.pdf`),t=el('textarea'),info=el('p','tiny'),bad=el('p','tiny bad'),acts=el('div','acts');
  td.colSpan=tr.children.length;t.rows=3;t.maxLength=500;t.value=g.note;t.placeholder='Text eingeben, um ihn nur unter diese PDF zu setzen';
  const say=()=>{const v=cleanNote(t.value);bad.textContent=odd(v);bad.hidden=!bad.textContent;
    info.textContent=v!==all?'Gilt nur für diese PDF. Bleibt auch erhalten, wenn du „Einstellungen ändern“ nutzt.':all?`Vorausgefüllt mit dem Vermerk ${src}. Änderungen gelten nur für diese PDF.`:'Es gibt noch keinen Vermerk. Was du hier einträgst, gilt nur für diese PDF.'};
  t.addEventListener('input',say);say();
  g.commit=focus=>{const v=t.value;closeNote(g,focus);setNote(g,v)};
  put(acts,sb('ok','Übernehmen und PDF neu erstellen',()=>g.commit(true)));acts.firstChild.className='sb on';
  if(all&&own.has(g.key))put(acts,sb('rst',`Vermerk ${src} nehmen`,()=>{closeNote(g,true);setNote(g,all)}));
  put(acts,sb('x','Abbrechen',()=>closeNote(g,true)));
  row.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.isComposing){e.stopPropagation();closeNote(g,true)}});
  put(l,t);put(row,put(td,put(box,l,info,bad,acts)));tr.parentNode.insertBefore(row,tr.nextSibling);g.editor=row;g.noteBtn.setAttribute('aria-expanded',true);t.focus();
}
// noch offene Felder übernehmen, damit beim Speichern kein getippter Text fehlt
function flush(){items.forEach(g=>{if(g.editor)g.commit()})}
/* ---------- Drei-Punkte-Knopf je PDF ---------- */
// Offen ist höchstens ein Menü. pin: angeklickt, bleibt offen, auch wenn die Maus weggeht
let menu=null,leave=0;
function shut(){clearTimeout(leave);if(!menu)return;const m=menu,inside=m.pop.contains(document.activeElement);menu=null;m.pop.hidden=true;m.dots.setAttribute('aria-expanded',false);if(inside)m.dots.focus({preventScroll:true})}
// fest am Fenster ausgerichtet, sonst schneidet der seitliche Rollbereich der Tabelle das Menü ab
function place(){if(!menu)return;const r=menu.box.getBoundingClientRect(),p=menu.pop,w=p.offsetWidth,h=p.offsetHeight,W=document.documentElement.clientWidth,H=innerHeight;
  if(r.bottom<0||r.top>H)return shut();
  p.style.left=(r.right+w<=W?r.right:Math.max(0,r.left-w))+'px';p.style.top=Math.max(4,Math.min(r.top-8,H-h-4))+'px'}
function open(m,pin){clearTimeout(leave);if(menu!==m){shut();menu=m;m.pin=false;m.pop.hidden=false;m.dots.setAttribute('aria-expanded',true);place()}if(pin)m.pin=true}
function actions(g,i,...k){
  const box=el('div','menu'),pop=el('div','pop'),dots=put(btn('sb dots','',e=>{if(menu===m&&m.pin)return shut();open(m,true);if(!e.detail)k[0].focus()},'Aktionen für '+g.name),icon('#i-dots')),m={box,pop,dots,pin:false};
  pop.id='m'+i;pop.hidden=true;dots.setAttribute('aria-expanded',false);dots.setAttribute('aria-controls',pop.id);g.dots=dots;
  box.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')open(m)});
  box.addEventListener('pointerleave',e=>{if(e.pointerType==='touch'||menu!==m||m.pin)return;clearTimeout(leave);leave=setTimeout(()=>{if(menu===m&&!m.pin&&!pop.contains(document.activeElement))shut()},200)});
  box.addEventListener('focusout',e=>{if(menu===m&&e.relatedTarget&&!box.contains(e.relatedTarget))shut()});
  box.addEventListener('keydown',e=>{const d=e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0;
    if(e.key==='Escape'&&menu===m){e.stopPropagation();shut()}
    else if(d){e.preventDefault();open(m,true);const n=k.indexOf(document.activeElement);k[n<0?(d>0?0:k.length-1):(n+d+k.length)%k.length].focus()}});
  pop.addEventListener('click',e=>{if(k.some(x=>x.contains(e.target)))shut()});
  return put(box,dots,put(pop,put(el('div','acts'),...k)))}
addEventListener('pointerdown',e=>{if(menu&&!menu.box.contains(e.target))shut()});
addEventListener('keydown',e=>{if(e.key==='Escape')shut()});
addEventListener('scroll',place,{passive:true,capture:true});addEventListener('resize',place);
/* ---------- PDFs erstellen ---------- */
async function create(){
  if(cur.each&&!cur.tplOnly){const t=asTpl(cur.book,cur.si,cur.hi,cur.cfg,'x'),miss=[];
    const parts=cur.each.map((f,j)=>{if(!j)return{book:cur.book,si:cur.si,hi:cur.hi,cfg:cur.cfg,tpl:'',file:f.name,size:f.size,notes:cur.notes.slice()};
      const m=match(f.book,t);if(!m.known){miss.push(f.name);return null}const r=applyTemplate(f.book,t,m.si,m.hi);
      return{book:f.book,si:m.si,hi:m.hi,cfg:r.cfg,tpl:'',file:f.name,size:f.size,notes:r.notes.concat(m.missing.length?[`Es fehlt: ${m.missing.map(k=>`„${k}“`).join(', ')}.`]:[])}}).filter(Boolean);
    cur.skip=miss;return sections({files:cur.each,parts},'each')}
  if(cur.sec){const S=cur.sec;S.parts[S.idx]={book:cur.book,si:cur.si,hi:cur.hi,cfg:JSON.parse(JSON.stringify(cur.cfg)),tpl:cur.tpl,file:cur.file,notes:cur.notes.concat(cur.gap||[])};if(S.idx<S.files.length-1)return section(S.idx+1,S);return sections(S)}
  const my=++run;cur.by=view==='align'?'choose':view;making=true;$('busyh').textContent='PDFs werden erstellt';$('busytext').textContent='';$('bar').style.width='2%';show('busy');top0();await wait();
  try{
    const a=calc(),out=[];a.note=cur.cfg.note||'';a.noteTpl=!!a.note&&!!cur.tpl&&stored(cur.tpl)===a.note;a.warn=(cur.gap||[]).concat(cur.notes,a.warn);
    for(const g of a.list){if(my!==run)return;$('busytext').textContent=`PDF ${out.length+1} von ${a.list.length}`;$('bar').style.width=100*out.length/a.list.length+'%';await wait();const key=cur.cfg.group+'|'+g.name,note=noteFor(key,a.note),make=t=>makePdf(a,g,t);out.push(Object.assign({},g,{key,note,make,pdf:make(note)}))}
    if(my!==run)return;a.warn=lost(out).concat(a.warn);
    if(a.tiny)a.warn.push('Die Tabelle ist für eine DIN-A4-Seite sehr breit, die Schrift ist dadurch kleiner als 7 Punkt. Blende über „Einstellungen ändern“ in den Experten-Einstellungen Spalten aus.');
    if(a.topCut)a.warn.push('Die Angaben oberhalb der Tabelle waren zu lang und sind in den PDFs gekürzt.');
    urls.forEach(u=>URL.revokeObjectURL(u));urls=[];cur.a=a;msg('saved',cur.note);cur.note='';making=false;render(a,out,cur.label);show('result');top0();
  }catch(e){if(my!==run)return;making=false;console.error(e);openSetup();msg('serr',e&&e.message?e.message:'Die PDFs konnten nicht erstellt werden.')}
}
/* alle Abschnitte: eine PDF je Wert der Aufteilung, darin ein Abschnitt je Datei */
async function sections(S,mode){const each=mode==='each';
  const my=++run;cur.by='setup';making=true;$('busyh').textContent='PDFs werden erstellt';$('busytext').textContent='';$('bar').style.width='2%';show('busy');top0();await wait();
  try{
    const As=S.parts.map(p=>{const a=analyse(p.book,p.si,p.hi,p.cfg,{file:p.file});a.sec=p.tpl||p.file.replace(/\.[^.]+$/,'');a.src=p;return a});
    const key0=x=>x.toLowerCase(),G=new Map();As.forEach((a,j)=>a.list.forEach(g=>{const k=(each?j+'|':'')+key0(g.name);if(!G.has(k))G.set(k,[]);G.get(k).push({a,g})}));
    const L=[],C=[];As.forEach(a=>a.sumCols.forEach(i=>{const l=a.label(i);if(!L.some(x=>sameCol(x,l))){L.push(l);C.push(a.cur[i])}}));
    // je Datei kann ein eigener Vermerk eingestellt sein, unter jeder PDF stehen alle
    const all=Array.from(new Set(S.parts.map(p=>p.cfg.note).filter(Boolean))).join('\n');
    const out=[],list=[...G.values()];if(!each)list.sort((x,y)=>x[0].g.name.localeCompare(y[0].g.name,'de',{numeric:true}));
    for(const items of list){if(my!==run)return;$('busytext').textContent=`PDF ${out.length+1} von ${list.length}`;$('bar').style.width=100*out.length/list.length+'%';await wait();
      const f=items[0].g,src=items[0].a.src,key=(each?src.file+'|'+src.size:'')+'|'+(each?f.name:key0(f.name)),note=noteFor(key,all),make=t=>makeDoc(items.map(x=>({full:x.a,g0:x.g,title:As.length>1&&!each?x.a.sec:''})),t),pdf=make(note);
      const sums={};L.forEach((l,j)=>{let v=0,has=false;items.forEach(({a,g})=>a.sumCols.forEach(i=>{if(sameCol(a.label(i),l)){v+=g.sums[i];has=true}}));if(has)sums[j]=Math.round(v*100)/100});
      out.push({name:f.name,base:f.base,from:f.from,shared:f.shared,project:each?items[0].a.src.file:'',rows:[].concat(...items.map(x=>x.g.rows)),sums,info:f.info,key,note,make,pdf})}
    if(each){const c={};out.forEach(g=>{const k=g.base.toLowerCase();c[k]=(c[k]||0)+1});out.forEach(g=>{if(c[g.base.toLowerCase()]>1){g.base=safeName(g.base+'_'+g.project.replace(/\.[^.]+$/,''));g.shared=true}})}
    if(my!==run)return;
    const total=Object.fromEntries(L.map((_,j)=>[j,Math.round(out.reduce((v,g)=>v+(g.sums[j]||0),0)*100)/100]));
    const pre=(a,t)=>`${a.sec}: ${t}`,chk=As.map(a=>a.check),diff=[];
    As.forEach(a=>{if(a.check.state==='diff')a.check.diff.forEach(d=>diff.push({i:L.findIndex(x=>sameCol(x,a.label(d.i))),want:d.want,have:d.have,src:a.sec}))});
    const okN=chk.filter(c=>c.state!=='none').length;
    const Z=L.map(l=>As.every(a=>a.sumCols.every(i=>!sameCol(a.label(i),l)||a.int[i])));
    const A={note:all,noteTpl:false,int:Z,subOk:As.reduce((v,a)=>v+a.subOk,0),subDiff:As.some(a=>a.subDiff),sheet:'',heads:L,label:j=>L[j],cur:C,group:As[0].group,nameHead:'Datei',onlyGroup:!each,list:out,sumCols:L.map((_,j)=>j),total,zero:As[0].zero,count:As.reduce((v,a)=>v+a.count,0),
      warn:[].concat(...S.parts.map((p,j)=>p.notes.map(t=>pre(As[j],t))),...As.map(a=>a.warn.map(t=>pre(a,t)))),skipped:[].concat(...As.map(a=>a.skipped.map(x=>[`${x[0]} in „${a.src.file}“`,x[1]]))),
      check:okN?{state:diff.length?'diff':'ok',diff,open:[],files:okN,without:As.filter(a=>a.check.state==='none').map(a=>a.sec),part:chk.some(c=>c.part)}:{state:'none'}};
    if(As.some(a=>a.tiny))A.warn.push('Eine Tabelle ist für eine DIN-A4-Seite sehr breit, die Schrift ist dadurch kleiner als 7 Punkt. Blende über „Einstellungen ändern“ in den Experten-Einstellungen Spalten aus.');
    if(As.some(a=>!a.list.length))A.warn.push('Eine Datei hat keine Positionen.');
    A.warn=lost(out).concat(A.warn);if(each&&cur.skip&&cur.skip.length)A.warn.unshift(`Nicht verarbeitet, weil die Spalten nicht passen: ${cur.skip.map(x=>`„${x}“`).join(', ')}.`);
    if(!each)cur.label=`${S.files.length} Dateien als Abschnitte: ${S.files.map(x=>x.name).join(', ')}`;
    urls.forEach(u=>URL.revokeObjectURL(u));urls=[];cur.a=A;msg('saved',cur.note);cur.note='';making=false;render(A,out,cur.label);show('result');top0();
  }catch(e){if(my!==run)return;making=false;console.error(e);openSetup();msg('serr',e&&e.message?e.message:'Die PDFs konnten nicht erstellt werden.')}
}
const names=()=>finalNames(items.map(g=>safeName(g.input.value)||g.base));
const hintFor=g=>g.shared&&cur.each?'Name kommt in mehreren Dateien vor. Dateiname angehängt.':g.from==='text'?`Keine Nummer gefunden. Text aus „${cur.a.nameHead}“ übernommen.`:g.from==='commission'?`„${cur.a.nameHead}“ ist leer. „${cur.a.group}“ übernommen.`:g.shared?`Name kommt mehrfach vor. „${cur.a.group}“ angehängt.`:'';
function refresh(){
  const n=names();
  items.forEach((g,i)=>{const own=safeName(g.input.value)||g.base,changed=own!==g.base;
    let t='',c='';
    if(n[i]!==own){t=`Name ist doppelt. Wird als „${n[i]}.pdf“ gespeichert.`;c='bad'}
    else if(!changed)t=hintFor(g);
    g.hint.textContent=t;g.hint.className='hint '+c;g.reset.hidden=!changed});
}
function render(a,out,name){
  shut();items=out;zipName=cur.zip+'_PDFs.zip';
  $('headline').textContent=out.length===1?'1 PDF ist fertig':`${out.length} PDFs sind fertig`;
  $('source').textContent=cur.multi||!a.sheet?`${name} · ${a.count} Positionen`:`${name} · Blatt „${a.sheet}“ · ${a.count} Positionen`;$('each').hidden=out.length<2;
  const c=$('check'),nf=cur.multi||cur.sec||cur.each?a.check.files:0;c.className='check '+a.check.state;
  c.textContent=nf&&a.check.state==='ok'?(a.check.part?`Die Dateien waren teilweise gefiltert gespeichert. Die sichtbaren Zeilen ergeben die Summenzeilen. Die ausgeblendeten Zeilen sind trotzdem in den PDFs enthalten.`:a.check.without.length?'Summen geprüft: Sie stimmen mit den Summenzeilen der Dateien überein, die eine haben.':`Summen geprüft: Alle PDFs zusammen ergeben die Summenzeilen der ${nf} Dateien.`)
    :a.check.state==='ok'&&a.check.part?`Die Datei war gefiltert gespeichert. Die sichtbaren Zeilen ergeben die Summenzeile (Zeile ${a.check.row}). Die ausgeblendeten Zeilen sind trotzdem in den PDFs enthalten.`
    :a.check.state==='ok'?`Summen geprüft: Alle PDFs zusammen ergeben die Summenzeile der Datei (Zeile ${a.check.row}).`
    :a.check.state==='diff'?`Summen weichen von der Summenzeile der Datei ab: `+a.check.diff.map(d=>`${a.label(d.i)}${d.src?` in ${d.src}`:''}: Datei ${fmtSum(a,d.i,d.want)}, berechnet ${fmtSum(a,d.i,d.have)}`).join('; ')+'. Bitte vor dem Versand klären.'
    :a.sumCols.length&&a.subOk&&!a.subDiff?'Die Zwischensummen der Datei passen zu den Positionen. Eine Gesamtsumme zum Vergleichen gibt es nicht.'
    :a.sumCols.length?'In der Datei gibt es keine Summenzeile zum Vergleichen. Die Summen in den PDFs sind aus den Positionen berechnet.':'In diesen PDFs wird keine Spalte summiert.';
  if(a.check.open&&a.check.open.length)c.textContent+=` Ohne Vergleichswert in der Datei: ${a.check.open.map(x=>`„${x}“`).join(', ')}.`;
  if(nf&&a.check.without.length)c.textContent+=` Ohne Summenzeile, deshalb nicht verglichen: ${a.check.without.map(x=>`„${x}“`).join(', ')}.`;
  const w=$('warn');fill(w,...a.warn.slice(0,12).map(t=>el('li','',t)));if(a.warn.length>12)w.appendChild(el('li','',`… und ${a.warn.length-12} weitere`));w.hidden=!a.warn.length;
  const sk=a.skipped;$('skip').hidden=!sk.length;$('skip').textContent=sk.length?'Nicht als Position übernommen: '+sk.slice(0,15).map(x=>`Zeile ${x[0]} (${x[1]})`).join(', ')+(sk.length>15?` und ${sk.length-15} weitere`:'')+'.':'';
  const hr=el('tr');for(const[t,n]of[['Dateiname'],[''],[a.group],...(a.onlyGroup?[]:[[a.nameHead]]),['Positionen',1],...a.sumCols.map(i=>[a.label(i),1])]){const h=el('th',n?'n':'',t);h.scope='col';hr.appendChild(h)}fill($('th'),hr);
  fill($('tb'),...out.map((g,i)=>{const tr=el('tr'),f=el('td','name'),box=el('span','field');
    g.input=el('input');g.input.type='text';g.input.value=g.base;g.input.spellcheck=false;g.input.autocomplete='off';g.input.maxLength=120;g.input.setAttribute('aria-label','Dateiname für '+g.name);
    g.hint=el('span','hint');g.hint.id='h'+i;g.input.setAttribute('aria-describedby','h'+i);
    g.reset=sb('rst','Zurücksetzen',()=>{g.input.value=g.base;refresh();g.input.focus()},'Namen für '+g.name+' zurücksetzen');
    g.input.addEventListener('input',refresh);
    g.input.addEventListener('blur',()=>{g.input.value=safeName(g.input.value)||g.base;refresh()});
    g.input.addEventListener('keydown',e=>{const d=e.key==='Enter'||e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0;if(!d||e.isComposing)return;e.preventDefault();const x=out[i+d];if(x){x.input.focus();x.input.select()}else g.input.blur()});
    put(box,g.input,el('span','ext','.pdf'));const gone=g.info.gone.map(l=>`„${l}“`);
    put(f,box,g.hint,g.reset,el('span','hint lay',(g.info.quer?'Querformat':'Hochformat')+(gone.length?` · ausgeblendet: ${gone.join(', ')}`:'')),g.noteLine=el('span','hint nt'));
    const d=el('td','act');put(tr,f,d,el('td','com',g.name),...(a.onlyGroup?[]:[el('td','proj',g.project||'–')]),el('td','n',g.rows.length));
    for(const k of a.sumCols)tr.appendChild(el('td','n',g.sums[k]==null?'–':fmtSum(a,k,g.sums[k])));
    const v=put(el('a','sb'),icon('#i-eye'),el('span','','Ansehen')),s=sb('sav','Diese PDF speichern',()=>{flush();if(!sure())return;save(g.pdf,'application/pdf',names()[i]+'.pdf');issued([g])},'PDF für '+g.name+' speichern');v.href=url(g.pdf,'application/pdf');v.target='_blank';v.rel='noopener';v.setAttribute('aria-label','PDF für '+g.name+' ansehen');
    g.view=v;v.addEventListener('click',flush);g.noteBtn=sb('add','',()=>openNote(g,i,tr));g.noteBtn.setAttribute('aria-expanded',false);drawNote(g);put(d,actions(g,i,v,s,g.noteBtn));return tr}));
  const ft=el('tr');put(ft,el('td','','Alle'),el('td'),el('td'),...(a.onlyGroup?[]:[el('td')]),el('td','n',out.reduce((s,g)=>s+g.rows.length,0)),...a.sumCols.map(i=>el('td','n',fmtSum(a,i,a.total[i]))));fill($('tf'),ft);
  const nz=a.zero?0:out.filter(g=>a.sumCols.some(i=>g.sums[i]===0&&!g.info.gone.includes(a.label(i)))).length;$('zinfo').hidden=!nz;$('zinfo').textContent=nz?`In ${nz===1?'1 PDF':nz+' PDFs'} ergeben einzelne Summen 0. Sie werden dort nicht gedruckt. Ändern kannst du das unter „Einstellungen ändern“ in den Experten-Einstellungen bei „Spalten“.`:'';
  refresh();
}
// bei Summenabweichung vor dem ersten Speichern nachfragen
function sure(){const a=cur.a;if(a.confirmed||a.check.state!=='diff'&&!a.subDiff)return true;
  return a.confirmed=confirm('Die Summen stimmen nicht mit der Datei überein. Die Einzelheiten stehen über der Tabelle.\n\nTrotzdem speichern?')}
/* Übersicht zum Abhaken, liegt mit im ZIP. Semikolon und Komma, damit Excel sie direkt öffnet */
function overview(n){const a=cur.a,q=v=>{let s=String(v);if(/^[=+\-@\t\r]/.test(s)&&!/^-?[\d.]*\d(,\d+)?$/.test(s))s="'"+s;return/[;"\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
  const num=(k,v)=>v==null?'':v.toFixed(a.int&&a.int[k]?0:2).replace('.',',');
  const rows=[['Dateiname',a.group,'Positionen',...a.sumCols.map(k=>a.label(k)+(a.cur[k]?' ('+a.cur[k]+')':'')),'Erledigt'],
    ...items.map((g,i)=>[n[i]+'.pdf',g.name,g.rows.length,...a.sumCols.map(k=>num(k,g.sums[k])),'']),
    ['Alle','',items.reduce((v,g)=>v+g.rows.length,0),...a.sumCols.map(k=>num(k,a.total[k])),'']];
  return new TextEncoder().encode('\ufeff'+rows.map(r=>r.map(q).join(';')).join('\r\n')+'\r\n')}
$('zip').addEventListener('click',()=>{flush();if(!sure())return;const n=names();save(makeZip(items.map((g,i)=>({file:n[i]+'.pdf',pdf:g.pdf})).concat({file:'_Übersicht.csv',pdf:overview(n)})),'application/zip',zipName);issued(items)});
$('each').addEventListener('click',async()=>{flush();if(!sure())return;const b=$('each'),n=names(),my=run;b.disabled=true;for(let i=0;i<items.length&&my===run;i++){save(items[i].pdf,'application/pdf',n[i]+'.pdf');issued([items[i]]);await wait(400)}b.disabled=false});
const inp=$('file');inp.addEventListener('change',()=>{const f=Array.from(inp.files);inp.value='';handle(f)});
let depth=0;const drag=v=>document.body.classList[v?'add':'remove']('drag');
addEventListener('dragenter',e=>{e.preventDefault();depth++;drag(true)});addEventListener('dragleave',()=>{if(--depth<=0){depth=0;drag(false)}});
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();depth=0;drag(false);handle(e.dataTransfer.files)});
/* ---------- Magnet-Knöpfe: der nächste Knopf kommt der Maus ein wenig entgegen ---------- */
const MAG=.1,REACH=20,calm=matchMedia('(prefers-reduced-motion:reduce)');let mag=null,mX=-1e4,mY=-1e4;
function magnet(){let best=null,bd=REACH,dx=0,dy=0;
  const top=menu&&menu.pop.contains(document.elementFromPoint(mX,mY))?menu.pop:document; // das offene Menü liegt über anderen Knöpfen
  if(!calm.matches)top.querySelectorAll('.btn,.sb').forEach(b=>{if(b.disabled||!b.getClientRects().length)return;const r=b.getBoundingClientRect(),t=getComputedStyle(b).transform,m=t&&t!=='none'?t.slice(7,-1).split(','):0,x=r.left-(m?+m[4]:0),y=r.top-(m?+m[5]:0),d=Math.hypot(Math.max(x-mX,0,mX-x-r.width),Math.max(y-mY,0,mY-y-r.height));
    if(d<=bd){bd=d;best=b;dx=mX-x-r.width/2;dy=mY-y-r.height/2}});
  if(mag&&mag!==best){mag.style.transform='';mag.classList.remove('mg')}mag=best;
  if(best){best.style.transform='translate('+(dx*MAG).toFixed(1)+'px,'+(dy*MAG).toFixed(1)+'px)';best.classList.add('mg')}}
addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;mX=e.clientX;mY=e.clientY;magnet()});
document.documentElement.addEventListener('pointerleave',()=>{mX=mY=-1e4;magnet()});addEventListener('scroll',magnet,{passive:true});
/* ---------- Lernvideos ---------- */
const VID=__VIDEOS__;let back=null;
function watch(v){if($('tutw').classList.contains('open')){$('tutbtn').focus();tutOpen(false)}back=document.activeElement;$('playt').textContent=v.title;$('playe').hidden=true;$('vid').hidden=false;$('play').hidden=false;$('vid').src='videos/'+v.file;$('playx').focus();const p=$('vid').play();if(p&&p.catch)p.catch(()=>{})}
function unwatch(){if($('play').hidden)return;const v=$('vid');v.pause();$('play').hidden=true;v.removeAttribute('src');v.load();if(back&&back.focus)back.focus()}
$('vid').addEventListener('error',()=>{if(!$('play').hidden&&$('vid').getAttribute('src')){$('vid').hidden=true;$('playe').hidden=false}});
$('playx').addEventListener('click',unwatch);$('play').addEventListener('click',e=>{if(e.target===$('play'))unwatch()});
addEventListener('keydown',e=>{if($('play').hidden)return;if(e.key==='Escape')unwatch();if(e.key==='Tab'){const f=[$('playx'),$('vid')].filter(x=>!x.hidden),i=f.indexOf(document.activeElement);e.preventDefault();f[(i+(e.shiftKey?f.length-1:1))%f.length].focus()}});
const tile=v=>{const b=btn('','',()=>watch(v)),t=el('span','',v.title);put(t,el('small','',Math.floor(v.sec/60)+':'+('0'+Math.round(v.sec%60)).slice(-2)+' Minuten'));put(b,icon('#i-ply'),t);const l=put(el('li'),b);l.dataset.id=v.id;return l};
fill($('vids'),...VID.filter(v=>v.id===0).map(tile));
document.querySelectorAll('[data-v]').forEach(u=>fill(u,...VID.filter(v=>u.dataset.v.split(',').includes(String(v.id))).map(tile)));
$('old').hidden=true;library();counter();store.onChange(library);show('start');
