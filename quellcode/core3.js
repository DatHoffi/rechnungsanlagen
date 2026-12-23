import {unzipSync, zipSync, strFromU8} from 'fflate';
import {jsPDF} from 'jspdf';
import autoTable from 'jspdf-autotable';
import fontR from './arimo-r.ttf';
import fontB from './arimo-b.ttf';

/* ---------- Excel lesen ---------- */
const NS_R='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const els=(n,t)=>Array.from(n.getElementsByTagNameNS('*',t));
const clean=s=>String(s).replace(/\s+/g,' ').trim();
const colIdx=ref=>{let n=0;for(const ch of ref){const c=ch.charCodeAt(0);if(c<65||c>90)break;n=n*26+c-64}return n-1};
export const colName=i=>{let s='';i++;while(i){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=(i-m-1)/26}return s};
const resolve=(base,t)=>{if(t[0]==='/')return t.slice(1);const p=base.split('/').slice(0,-1);for(const x of t.split('/')){if(x==='..')p.pop();else if(x!=='.')p.push(x)}return p.join('/')};
const de=(v,min,max)=>v.toLocaleString('de-DE',{minimumFractionDigits:min,maximumFractionDigits:max});

const isoSerial=(x,o)=>{const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(x);return m?Date.UTC(+m[1],m[2]-1,+m[3])/864e5+25569-(o?1462:0):x};
const curOf=f=>{const m=f.match(/\[\$([^\]-]+)(?:-[^\]]*)?\]/);const q=m?clean(m[1]):'';if(q)return q==='EUR'?'€':q;const l=f.replace(/\[[^\]]*\]/g,'').match(/€|£|\$|\b(?:EUR|USD|CHF|GBP|PLN|CZK)\b/);return l?(l[0]==='EUR'?'€':l[0]):''};
export function readBook(bytes){
  let z;
  if(bytes[0]===0xD0&&bytes[1]===0xCF)throw new Error('Das ist eine alte .xls-Datei oder eine passwortgeschützte Datei. Bitte in Excel öffnen und ohne Passwort als .xlsx speichern.');
  try{z=unzipSync(bytes)}catch(e){throw new Error('Die Datei ist keine lesbare Excel-Datei (.xlsx).')}
  const xml=p=>z[p]?new DOMParser().parseFromString(strFromU8(z[p]),'application/xml'):null;
  const rels=p=>{const i=p.lastIndexOf('/');const d=xml(p.slice(0,i+1)+'_rels/'+p.slice(i+1)+'.rels');const o={};if(d)for(const r of els(d,'Relationship'))o[r.getAttribute('Id')]={type:r.getAttribute('Type'),path:resolve(p,r.getAttribute('Target'))};return o};
  const wb=xml('xl/workbook.xml');
  if(!wb)throw new Error('Die Datei ist keine lesbare Excel-Datei (.xlsx).');
  const sst=xml('xl/sharedStrings.xml');
  const strings=sst?els(sst,'si').map(si=>els(si,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('')):[];
  const st=xml('xl/styles.xml'),custom={};let fmts=[];
  if(st){for(const f of els(st,'numFmt'))custom[f.getAttribute('numFmtId')]=f.getAttribute('formatCode');
    const cx=els(st,'cellXfs')[0];if(cx)fmts=els(cx,'xf').map(x=>{const id=+x.getAttribute('numFmtId');const c=(custom[id]||'').replace(/"[^"]*"|\\.|\[[^\]]*\]/g,m=>m.includes('€')?'€':'');
      const date=(id>=14&&id<=17)||id===22||/[dy]/i.test(c);
      return {date,cur:curOf(custom[id]||'')||([5,6,7,8,42,44].includes(id)?'€':''),dec2:[2,4,39,40].includes(id)||/0\.00/.test(c)}})}
  const d1904=els(wb,'workbookPr').some(p=>/^(1|true)$/.test(p.getAttribute('date1904')||''));
  const wr=rels('xl/workbook.xml');
  const sheets=els(wb,'sheet').map(s=>({name:s.getAttribute('name'),path:(wr[s.getAttributeNS(NS_R,'id')]||{}).path})).filter(s=>s.path&&z[s.path]);
  const load=s=>{
    const d=xml(s.path),rows=[];let rn=0;
    for(const r of els(d,'row')){
      rn=+r.getAttribute('r')||rn+1;const cells=[];let cn=-1;
      for(const c of els(r,'c')){
        const ref=c.getAttribute('r');cn=ref?colIdx(ref):cn+1;
        const t=c.getAttribute('t'),v=els(c,'v')[0],f=els(c,'f')[0];let val=null;
        if(t==='inlineStr')val=els(c,'t').map(x=>x.textContent).join('');
        else if(v){const raw=v.textContent;val=t==='s'?strings[+raw]:t==='str'?raw:t==='e'?{err:raw}:t==='b'?(raw==='1'?'WAHR':'FALSCH'):t==='d'?isoSerial(raw,d1904):raw===''?null:Number(raw)}
        else if(f)val={err:'Formel ohne Ergebnis'};
        if(typeof val==='string'&&!clean(val))val=null;
        if(val!==null)cells[cn]={v:val,f:f?f.textContent||'~':null,fmt:t==='d'&&typeof val==='number'?{date:true}:fmts[+c.getAttribute('s')||0]||{}};
      }
      rows.push({n:rn,hidden:/^(1|true)$/.test(r.getAttribute('hidden')||''),cells});
    }
    return rows;
  };
  const logo=s=>{try{for(const r of Object.values(rels(s.path)))if(/\/drawing$/.test(r.type)){
      const dr=rels(r.path),blip=els(xml(r.path),'blip')[0];const im=blip&&dr[blip.getAttributeNS(NS_R,'embed')];
      if(im&&z[im.path]&&/\.(png|jpe?g)$/i.test(im.path))return{data:z[im.path],type:/png$/i.test(im.path)?'PNG':'JPEG'}}}catch(e){}return null};
  const cache={};return{sheets,rows:i=>cache[i]||(cache[i]=load(sheets[i])),logo,d1904};
}

/* ---------- Auswerten ---------- */
const DEFAULT_SUMS=[/^sqm incl/i,/^total storage fee/i,/^total inbound/i,/^total outbound/i,/^foil qm/i,/^foil amount/i];
const isSumLabel=c=>c&&typeof c.v==='string'&&/^((gesamt|zwischen|teil)?(summen?|ergebnis)|(grand |sub)?total|gesamt):?$/i.test(clean(c.v));
/* Zwischensummen: eindeutige Wörter, oder ein Summenwort zusammen mit einem Wert der Aufteilung ("Summe K-100") */
const SUMWORD='(?:(?:gesamt|zwischen|teil)?(?:summen?|ergebnis)|(?:grand |sub)?total|gesamt)';
const SUB_HARD=/^(?:(?:zwischen|teil)(?:summen?|ergebnis)|sub[- ]?total)(?![a-zäöü])/i;
const SUB_PRE=new RegExp('^'+SUMWORD+':?\\s+(.+?):?$','i'),SUB_POST=new RegExp('^(.+?)\\s+'+SUMWORD+':?$','i');
// Zahl als Text: das letzte Trennzeichen ist das Dezimalzeichen; "1.234" ist nicht eindeutig und gilt nicht als Zahl
export const toNum=v=>{
  if(typeof v==='number')return v;if(typeof v!=='string')return NaN;
  if(/^\s*\d{1,2}\.\d{1,2}\.\d{2,4}\s*$/.test(v))return NaN; // Datum als Text
  let s=v.replace(/EUR|USD|CHF|GBP|[€$£\s']/g,'');const c=s.lastIndexOf(','),d=s.lastIndexOf('.');
  if(c>=0&&d>=0)s=c>d?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');
  else if(c>=0)s=s.split(',').length>2?s.replace(/,/g,''):s.replace(',','.');
  else if(d>=0){if(s.split('.').length>2)s=s.replace(/\./g,'');else if(/^-?[1-9]\d{0,2}\.\d{3}$/.test(s))return NaN}
  return /^-?\d*\.?\d+$/.test(s)?+s:NaN};
const r2=x=>Math.round((x+Number.EPSILON*Math.sign(x))*1e6/1e4)/100;

/* ---------- Vermerke ---------- */
export const NOTE_MAX=500;
export const cleanNote=t=>typeof t!=='string'?'':(t.normalize?t.normalize('NFC'):t).replace(/\r\n?/g,'\n').replace(/\t/g,' ').replace(/[\x00-\x09\x0b-\x1f\x7f]/g,'').replace(/ +$/gm,'').trim().slice(0,NOTE_MAX).trim();
// Zeichen, die in der eingebetteten Schrift fehlen (Zeichenvorrat siehe build4.js)
export const unprintable=t=>uniq(Array.from(cleanNote(t)).filter(c=>!/[\n\x20-\x7e\u00a0-\u024f\u0370-\u03ff\u0400-\u045f\u2010-\u2044\u20ac\u2122\u2190-\u2193\u2200-\u2265]/.test(c)));

/* ---------- Dateinamen ---------- */
const INTERN=/(^|[\s,;:+&\/()_-])(?:(?:ein|aus|um|zwischen)?lager(?:ung|n)?|verpackung(?:en)?)(?=$|[\s,;:+&\/()_.-])/gi;
const TRIM=/^[\s,;:+&\/_.-]+|[\s,;:+&\/_.-]+$/g;
// Projektnummer: ab 7 Zeichen mit Buchstaben und mind. 4 Ziffern (3247PA833T01) oder reine Zahl ab 6 Stellen
const isNo=t=>/^[A-Za-z0-9][A-Za-z0-9._-]{6,}$/.test(t)&&/[A-Za-z]/.test(t)&&t.replace(/\D/g,'').length>=4||/^\d{6,}$/.test(t);
export const safeName=s=>{let f=clean(s).replace(/\.pdf$/i,'').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').slice(0,120).replace(/^[. ]+|[. ]+$/g,'');return /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(f)?'_'+f:f};
const uniq=a=>a.filter((x,i)=>x&&a.indexOf(x)===i);
export function nameFrom(projects,commission){
  const strip=p=>{let q=p,o;do{o=q;q=q.replace(INTERN,'$1')}while(q!==o);return clean(q).replace(TRIM,'')};
  const nos=uniq([].concat(...projects.map(strip).map(p=>p.split(/[\s,;:+&\/()]+/).map(t=>t.replace(TRIM,'')).filter(isNo))));
  if(nos.length)return{base:safeName(nos.join(' + ')),from:'nummer'};
  const txt=uniq(projects.map(p=>strip(p)||p));
  const t=safeName(txt.join(' + '));
  return t?{base:t,from:'text'}:{base:safeName(commission)||'Ohne Namen',from:'commission'};
}
export function finalNames(bases){const used={};return bases.map(b=>{let k=b,n=2;while(used['$'+k.toLowerCase()])k=b+' ('+n+++')';used['$'+k.toLowerCase()]=1;return k})}

/* ---------- Spalten erkennen ---------- */
const isText=c=>c&&typeof c.v==='string';
const norm=s=>clean(s).toLowerCase();
const HEAD_MAX=60;
// Spalten unter einer Kopfzeile. k ist der Schlüssel, über den Vorlagen die Spalte an jeder Position wiederfinden
export function columns(book,si,hi){
  const rows=book.rows(si),head=rows[hi],below=rows.slice(hi+1),cols=[],seen={};if(!head)return cols;
  const w=below.reduce((m,r)=>Math.max(m,r.cells.length),head.cells.length);
  for(let i=0;i<w;i++){
    const h=head.cells[i]&&typeof head.cells[i].v!=='object'?clean(fmtCell(head.cells[i],'',false,book.d1904)):'';
    const cs=below.map(r=>r.cells[i]).filter(Boolean);
    if(!h&&!cs.length)continue;
    let k=h?norm(h):'spalte '+colName(i).toLowerCase();seen[k]=(seen[k]||0)+1;if(seen[k]>1)k+='#'+seen[k];
    const date=cs.some(c=>typeof c.v==='number'&&c.fmt.date)||cs.length>0&&cs.every(c=>typeof c.v==='string'&&/^\d{1,2}\.\d{1,2}\.\d{2,4}$/.test(clean(c.v)))||/^date/i.test(h)&&cs.length>0&&cs.every(c=>typeof c.v!=='number'||c.v>2e4&&c.v<8e4);
    const num=!date&&cs.some(c=>!isNaN(toNum(c.v)));
    const curs=uniq(cs.map(c=>typeof c.v==='number'?c.fmt.cur:''));
    const ex=cs.find(c=>typeof c.v!=='object');
    cols.push({i,k,h,label:h||`Spalte ${colName(i)} (ohne Namen)`,inHead:i<head.cells.length&&!(head.off&&head.off.includes(i)),date,num,curs,
      cur:curs[0]||(num&&/fee|handling|^foil amount/i.test(h)?'€':''),ex:ex?fmtCell(ex,typeof ex.v==='number'?curs[0]:'',date,book.d1904):''});
  }
  return cols;
}
function guessHead(rows){
  let best=-1,score=0;
  rows.slice(0,HEAD_MAX).forEach((r,i)=>{
    const t=r.cells.map((c,j)=>isText(c)?j:-1).filter(j=>j>=0);if(t.length<2)return;
    if(r.cells.some(c=>c&&typeof c.v==='number')&&t.length<r.cells.filter(Boolean).length*0.8)return;
    const next=rows.slice(i+1,i+6);if(!next.length)return;
    const fit=Math.max(...next.map(n=>t.filter(j=>n.cells[j]).length))/t.length;
    const u=uniq(t.map(j=>norm(r.cells[j].v))).length,sc=u*(0.3+fit);
    if(sc>score*1.15){score=sc;best=i}});
  return best;
}
export const headOf=(book,s)=>Math.max(0,guessHead(book.rows(s)));
const rowWith=(rows,test)=>rows.slice(0,HEAD_MAX).findIndex(r=>r.cells.filter(Boolean).length>=2&&test(r));
const COMM=/^(commission|kommission)$/i;
/* Start: Blatt und Kopfzeile vorschlagen */
export function guess(book){
  for(let s=0;s<book.sheets.length;s++){const rs=book.rows(s);
    const i=rowWith(rs,r=>r.cells.some(c=>isText(c)&&COMM.test(clean(c.v)))&&r.cells.filter(Boolean).length>=5);if(i>=0)return{si:s,hi:i,std:true}}
  for(let s=0;s<book.sheets.length;s++){const i=guessHead(book.rows(s));if(i>=0)return{si:s,hi:i,std:false}}
  for(let s=0;s<book.sheets.length;s++)if(book.rows(s).length>1)return{si:s,hi:0,std:false};
  throw new Error('In der Datei wurde keine Tabelle gefunden.');
}
/* Vorschlag für alle Einstellungen zu einer Kopfzeile */
export function suggest(book,si,hi){
  const cols=columns(book,si,hi),below=book.rows(si).slice(hi+1);
  const find=re=>cols.find(c=>re.test(c.h));
  let g=find(COMM);
  if(!g)for(const re of[/^(project|projekt)/i,/auftrag|^order|kommission|commission|^komm\b/i,/vertrag|contract|kostenstelle/i,/beleg|document|liefer/i,/kunde|customer|debitor/i]){g=cols.find(c=>re.test(c.h)&&!c.date&&c.ex);if(g)break}
  if(!g){const rep=cols.filter(c=>!c.date).map(c=>{const v=below.map(r=>r.cells[c.i]).filter(x=>x&&typeof x.v!=='object').map(x=>String(x.v));return{c,n:uniq(v).length,v:v.length}}).filter(x=>x.n>1&&x.n<=x.v*0.7);
    g=(rep.find(x=>!x.c.num)||rep[0]||{c:cols[0]}).c}
  const lastSum=rs=>[...rs].reverse().find(r=>r.cells.some(isSumLabel)||g&&!r.cells[g.i]&&r.cells.filter(Boolean).length&&r.cells.filter(Boolean).every(c=>typeof c.v==='number'));
  // bei mehreren Dateien hat jede ihre eigene Summenzeile
  const sumRows=Array.from(new Set(below.map(r=>r.fi))).map(f=>lastSum(below.filter(r=>r.fi===f))).filter(Boolean),sumRow=sumRows.length;
  const auto=c=>{if(c===g||!c.num)return false;
    if(sumRows.some(r=>{const x=r.cells[c.i];return x&&(typeof x.v==='number'||x.f)})||DEFAULT_SUMS.some(q=>q.test(c.h)))return true;if(sumRow)return false;
    if(/preis|price|rate|satz|einzel|unit|stück|per |pro |%|prozent|nr\b|no\b|nummer|number/i.test(c.h)&&!/gesamt|total/i.test(c.h))return false;
    return !!c.cur||/betrag|summe|total|amount|gesamt|menge|quantity|gewicht|weight|gebühr|kosten|\bqm\b|sqm|m²/i.test(c.h)};
  let sub=0;if(g)below.forEach((r,j)=>{const c=r.cells[g.i];if(c)return;const prev=below.slice(0,j).reverse().find(x=>x.cells.some(Boolean));if(prev&&r.cells.some(x=>x&&typeof x.v==='number')&&r.cells.some(x=>x&&typeof x.v==='string')&&!r.cells.some(isSumLabel)&&below.slice(j+1).some(x=>x.cells[g.i]))sub++});
  const p=find(/^proje[ck]t/i);
  const above=book.rows(si).slice(0,hi).some(r=>r.cells.some(Boolean));
  return{v:1,sheet:book.sheets[si].name,row:book.rows(si)[hi]?book.rows(si)[hi].n:1,group:g?g.k:'',cols:cols.map(c=>{const s=c.inHead;return{k:c.k,show:s,sum:auto(c)&&s,fmt:'auto',hide:'zero'}}),
    parts:[p?{t:'col',k:p.k,m:'nr'}:{t:'col',k:g?g.k:'',m:'all'}],sep:'_',top:true,zero:false,title:above?'':'Rechnungsanlage',hideBy:'pdf',paper:'auto',note:'',noteSave:false,syn:[],fill:sub>=2,pick:null};
}
/* ---------- Teil einer Spalte ---------- */
// die Bestellnummer steckt zum Beispiel in der Kolli-Nr. Die Regel wird an einem markierten Beispiel gelernt
const SEP=/[\s\-_.\/]+/,TOK=/[^\s\-_.\/]+/g;
export function pickPart(r,v){
  v=clean(v);if(!r||!v)return'';
  if(r.t==='seg'){const t=v.split(SEP).filter(Boolean);return t[r.from==='end'?t.length-1-r.n:r.n]||''}
  if(r.t==='pos'){if(v.length<r.a+r.len)return'';return r.from==='end'?v.slice(v.length-r.a-r.len,v.length-r.a):v.substr(r.a,r.len)}
  if(r.t==='lit'){const i=v.toLowerCase().indexOf(r.pre.toLowerCase());if(i<0)return'';return(v.slice(i+r.pre.length).match(/^[^\s\-_.\/]+/)||[''])[0]}
  return'';
}
export const describePick=r=>!r?'':r.t==='seg'?`${r.n+1}. Teil ${r.from==='end'?'von hinten':'von vorne'}, getrennt an Bindestrich, Leerzeichen, Unterstrich, Punkt oder Schrägstrich`
  :r.t==='lit'?`der Teil direkt nach „${r.pre}“`:`${r.len} Zeichen ab Stelle ${r.a+1} ${r.from==='end'?'von hinten':'von vorne'}`;
/* values: alle Werte der Spalte, sample: das Beispiel, a..b: markiert */
export function learnPick(values,sample,a,b){
  sample=String(sample);let sel=sample.slice(a,b);const lead=sel.length-sel.trimStart().length;sel=sel.trim();a+=lead;b=a+sel.length;if(!sel)return null;
  const c=[],toks=[...sample.matchAll(TOK)],k=toks.findIndex(t=>t.index===a&&t.index+t[0].length===b);
  if(k>=0)c.push({t:'seg',n:k,from:'start'},{t:'seg',n:toks.length-1-k,from:'end'});
  const own=toks.find(t=>t.index<a&&t.index+t[0].length===b);if(own){const pre=sample.slice(own.index,a);if(/[^\d]/.test(pre))c.push({t:'lit',pre})}
  c.push({t:'pos',a,len:sel.length,from:'start'},{t:'pos',a:sample.length-b,len:sel.length,from:'end'});
  const vs=uniq(values.map(clean));let best=null;
  for(const r of c){if(pickPart(r,sample)!==sel)continue;const hit=vs.filter(v=>pickPart(r,v)).length;if(!best||hit>best.hit)best={rule:r,hit}}
  return best&&{rule:best.rule,text:describePick(best.rule),hit:best.hit,total:vs.length,sel};
}
/* ---------- Mehrere Dateien ---------- */
// ä/ae, ö/oe, ü/ue, ß/ss, Groß- und Kleinschreibung und Leerzeichen gelten als gleich
const canon=k=>norm(k.normalize?k.normalize('NFC'):k).replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss');
function aliases(t){
  const to=Object.create(null),own=new Set(),tk=Object.create(null);
  if(t){for(const s of t.syn||[])if(s.to)to[canon(s.from)]=canon(s.to);else own.add(canon(s.from));t.cols.forEach(c=>{tk[canon(c.k)]=c})}
  return{to,own,tk,res:c=>{for(let n=0;n<5&&to[c];n++)c=to[c];return c}};
}
const keyer=t=>{if(!t.multi&&!(t.syn&&t.syn.length))return k=>k;const A=aliases(t);return k=>{const x=A.tk[A.res(canon(k))];return x?x.k:k}};
/* files: [{book,name,si,hi}], t: Vorlage oder null, ans: Antworten aus dem Abgleich {'Datei|Spalte': Ziel oder 'neu'} */
export function merge(files,t,ans){
  const A=aliases(t),M=[],asks=[],syn=[],maps=[],many=files.length>1;
  const known=c=>A.own.has(c)||!!A.tk[c];
  files.forEach((f,j)=>{
    const cols=columns(f.book,f.si,f.hi),used=new Set(),map=[],open=[];
    const take=(col,m)=>{used.add(m);m.files.add(j);map[col.i]=m.i};
    const fresh=(col,c)=>{let q=M.some(x=>x.c===c)?canon(col.k):c;while(M.some(x=>x.c===q))q+='~';
      const m={c:q,label:col.h&&A.tk[q]&&A.tk[q].h||col.h,named:!!col.h,off:!col.inHead||!!j&&!col.h,i:j?M.reduce((a,x)=>Math.max(a,x.i),-1)+1:col.i,files:new Set()};M.push(m);take(col,m)};
    // gleicher Name vor gemerkter Zuordnung
    const rank=x=>x.c===canon(x.col.k)?0:1;
    cols.map(col=>({col,c:A.res(canon(col.k))})).sort((x,y)=>rank(x)-rank(y)||x.col.i-y.col.i).forEach(x=>{const m=M.find(q=>q.c===x.c&&!used.has(q));if(m)take(x.col,m);else if(j)open.push(x);else fresh(x.col,x.c)});
    open.sort((x,y)=>!x.col.h-!y.col.h||x.col.i-y.col.i).forEach(({col,c})=>{
      const free=col.h&&!A.own.has(c)?M.filter(x=>x.named&&!used.has(x)&&!(known(c)&&known(x.c))):[];
      if(!free.length)return fresh(col,c);
      const id=j+'|'+col.k,a=ans&&ans[id],hit=free.find(x=>x.c===a);
      asks.push({id,file:f.name,label:col.label,ex:col.ex,cands:free.map(x=>[x.c,x.label]),value:hit||a==='neu'?a:''});
      if(hit){if(A.tk[c]&&!A.tk[hit.c]){A.to[hit.c]=c;syn.push({from:hit.c,to:c});hit.c=c;hit.label=A.tk[c].h||col.h}else{A.to[c]=hit.c;syn.push({from:c,to:hit.c})}return take(col,hit)}
      if(a==='neu'){A.own.add(c);syn.push({from:c,to:''})}
      fresh(col,c)});
    maps.push(map)});
  const F=files[0],R0=F.book.rows(F.si),head={n:R0[F.hi].n,cells:[],off:M.filter(m=>m.off).map(m=>m.i)};
  M.forEach(m=>{if(m.named)head.cells[m.i]={v:m.label,f:null,fmt:{}}});
  const rows=R0.slice(0,F.hi).concat(head);
  files.forEach((f,j)=>{const map=maps[j],back=[];map.forEach((to,i)=>{back[to]=i});const sh=(f.book.d1904?1462:0)-(F.book.d1904?1462:0);
    for(const r of f.book.rows(f.si).slice(f.hi+1)){const cells=[];r.cells.forEach((c,i)=>{if(c)cells[map[i]]=sh&&c.fmt.date&&typeof c.v==='number'?{...c,v:c.v+sh}:c});
      rows.push(many?{n:r.n,hidden:r.hidden,cells,src:f.name,fi:j,back}:{n:r.n,hidden:r.hidden,cells})}});
  const sheet=F.book.sheets[F.si];
  return{book:{sheets:[{name:sheet.name}],rows:()=>rows,logo:()=>F.book.logo(sheet),d1904:F.book.d1904,merged:many},si:0,hi:F.hi,asks,syn,
    missing:M.filter(m=>m.named&&m.files.size<files.length).map(m=>({k:m.c,label:m.label,files:files.filter((f,j)=>!m.files.has(j)).map(f=>f.name)}))};
}
export const likeness=(fa,fb)=>{const n=f=>new Set(columns(f.book,f.g.si,f.g.hi).filter(c=>c.h).map(c=>canon(c.k))),a=n(fa),b=n(fb),both=[...a].filter(x=>b.has(x)).length;return both/Math.max(1,new Set([...a,...b]).size)};
export const sameCol=(a,b)=>canon(a)===canon(b);
/* ---------- Vorlagen ---------- */
export const needed=t=>uniq([t.group,...t.cols.filter(c=>c.sum).map(c=>c.k),...t.parts.filter(p=>p.t==='col').map(p=>p.k)]);
/* sucht die Kopfzeile, die am besten zur Vorlage passt */
export function match(book,t){
  const tr=keyer(t);
  const need=needed(t),lab=k=>(t.cols.find(c=>c.k===k)||{}).h||k;let best=null;
  const order=book.sheets.map((s,i)=>i).sort((a,b)=>(book.sheets[b].name===t.sheet)-(book.sheets[a].name===t.sheet));
  for(const s of order){const rs=book.rows(s);
    for(let i=0;i<Math.min(rs.length,HEAD_MAX);i++){
      const keys=rs[i].cells.map(c=>c&&typeof c.v!=='object'?norm(fmtCell(c,'',false,book.d1904)):'').filter(Boolean);if(keys.length<1)continue;
      const cnt={};const all=keys.map(k=>{cnt[k]=(cnt[k]||0)+1;return tr(cnt[k]>1?k+'#'+cnt[k]:k)});
      const hit=need.filter(k=>all.includes(k)||/^spalte [a-z]+$/.test(k)).length,known=t.cols.filter(c=>all.includes(c.k)).length;
      if(!known)continue;
      if(!best||hit>best.hit||hit===best.hit&&known>best.known)best={si:s,hi:i,hit,known}}}
  if(!best)return{ok:false,missing:need.map(lab),missK:need,hit:0,known:0};
  const have=columns(book,best.si,best.hi).map(c=>tr(c.k)),missK=need.filter(k=>!have.includes(k)),missing=missK.map(lab);
  return{...best,ok:!missing.length,missing,missK};
}
/* überträgt eine Vorlage auf die Spalten der Datei */
export function applyTemplate(book,t,si,hi){
  const base=suggest(book,si,hi),cols=columns(book,si,hi),notes=[];const by=k=>t.cols.find(c=>c.k===k);
  const need=needed(t),fresh=cols.filter(c=>!by(c.k)&&c.inHead),gone=t.cols.filter(c=>c.show&&!need.includes(c.k)&&!cols.some(x=>x.k===c.k));
  if(fresh.length)notes.push(`Neue Spalten, die die Vorlage nicht kennt: ${fresh.map(c=>`„${c.label}“`).join(', ')}. Sie stehen nicht in den PDFs, solange du sie nicht in den Experten-Einstellungen unter „Spalten“ ankreuzt.`);
  if(gone.length)notes.push(`Spalten aus der Vorlage, die in dieser Datei fehlen: ${gone.map(c=>`„${c.h||c.k}“`).join(', ')}.`);
  const has=k=>cols.some(c=>c.k===k);
  const parts=t.parts.filter(p=>p.t!=='col'||has(p.k)).map(p=>({...p}));
  return{cfg:{...base,group:has(t.group)?t.group:base.group,sep:t.sep,top:t.top,zero:!!t.zero,title:t.title,pick:has(t.group)&&t.pick||null,fill:!!t.fill,hideBy:t.hideBy,paper:t.paper,note:t.note||'',syn:(t.syn||[]).slice(),parts:parts.length?parts:base.parts,
    cols:cols.map(c=>{const x=by(c.k);return x?{k:c.k,show:x.show,sum:x.sum&&c.num,fmt:x.fmt,hide:x.hide}:{k:c.k,show:false,sum:false,fmt:'auto',hide:'zero'}})},notes};
}
export function toTemplate(book,si,hi,cfg,name){
  const cols=columns(book,si,hi);
  return{v:1,name,sheet:book.sheets[si].name,group:cfg.group,sep:cfg.sep,top:cfg.top,zero:!!cfg.zero,title:cfg.title,pick:cfg.pick||null,fill:!!cfg.fill,hideBy:cfg.hideBy,paper:cfg.paper,note:cfg.note||'',syn:(cfg.syn||[]).slice(),parts:cfg.parts.map(p=>({...p})),cols:cfg.cols.map(c=>({...c,h:cols.find(x=>x.k===c.k).label}))};
}
/* prüft Vorlagen aus Dateien oder dem Browserspeicher */
const okPick=r=>{const I=(x,m)=>Number.isInteger(x)&&x>=0&&x<m;if(!r||typeof r!=='object')return null;const f=r.from==='end'?'end':'start';
  return r.t==='seg'&&I(r.n,50)?{t:'seg',n:r.n,from:f}:r.t==='pos'&&I(r.a,200)&&I(r.len,201)&&r.len?{t:'pos',a:r.a,len:r.len,from:f}:r.t==='lit'&&typeof r.pre==='string'&&r.pre&&r.pre.length<40?{t:'lit',pre:r.pre}:null};
export function cleanTemplate(t){
  const S=(x,n)=>typeof x==='string'?x.slice(0,n||200):'';
  if(!t||typeof t!=='object'||!S(t.name).trim()||!S(t.group)||!Array.isArray(t.cols)||!Array.isArray(t.parts))return null;
  const cols=t.cols.slice(0,500).filter(c=>c&&S(c.k)).map(c=>({k:S(c.k),h:S(c.h),show:!!c.show,sum:!!c.sum&&!!c.show,fmt:['num','eur','date'].includes(c.fmt)?c.fmt:'auto',hide:['empty','zero'].includes(c.hide)?c.hide:'never'}));
  // Vorlagen von früher kennen hide und paper nicht: sie drucken weiter alles im Querformat
  const syn=(Array.isArray(t.syn)?t.syn:[]).slice(0,200).filter(x=>x&&S(x.from)&&typeof x.to==='string').map(x=>({from:S(x.from),to:S(x.to)}));
  const parts=t.parts.slice(0,8).map(p=>!p?null:p.t==='col'&&S(p.k)?{t:'col',k:S(p.k),m:p.m==='nr'?'nr':'all'}:p.t==='text'?{t:'text',x:S(p.x,80)}:p.t==='file'||p.t==='date'?{t:p.t}:null).filter(Boolean);
  if(!cols.length||!parts.length)return null;
  return{v:1,name:clean(S(t.name,60)),sheet:S(t.sheet),group:S(t.group),sep:['_','-',' ',' - ',''].includes(t.sep)?t.sep:'_',top:t.top!==false,zero:t.zero===true,title:S(t.title,80),pick:okPick(t.pick),fill:t.fill===true,hideBy:t.hideBy==='file'?'file':'pdf',paper:['auto','hoch'].includes(t.paper)?t.paper:'quer',note:cleanNote(t.note),syn,parts,cols};
}
/* ---------- Auswertung ---------- */
/* Kopfdaten über der Tabelle, Zeile für Zeile wie in der Excel. Werte einer Bezeichnung stehen dort mal in B, mal in C oder D:
   Spalten, die nie in derselben Zeile belegt sind, kommen deshalb an dieselbe Stelle (Platz k). Die erste Spalte und
   Spalten mit Bezeichnungen („Projekt:“) behalten ihren eigenen Platz. labels: Plätze, die Bezeichnungen enthalten */
function topBlock(rows,text){
  const R=rows.map(r=>r.cells.map((c,i)=>({i,t:c&&typeof c.v!=='object'?text(c):''})).filter(c=>c.t)).filter(r=>r.length);
  const isLab=i=>R.some(r=>r.some(c=>c.i===i&&/:$/.test(c.t))),both=(i,j)=>R.some(r=>r.some(c=>c.i===i)&&r.some(c=>c.i===j));
  const slots=[];
  Array.from(new Set([].concat(...R.map(r=>r.map(c=>c.i))))).sort((a,b)=>a-b).forEach(i=>{const l=slots[slots.length-1];
    if(slots.length>1&&!isLab(i)&&!l.some(j=>isLab(j)||both(i,j)))l.push(i);else slots.push([i])});
  return{rows:R.map(r=>r.map(c=>({k:slots.findIndex(s=>s.includes(c.i)),t:c.t}))),n:slots.length,labels:slots.map(s=>s.some(isLab))};
}
export function analyse(book,si,hi,cfg,info){
  const rows=book.rows(si),cols=columns(book,si,hi),sheet=book.sheets[si],at=k=>cols.find(c=>c.k===k);
  const G=at(cfg.group);if(!G)throw new Error('Bitte wähle die Spalte, nach der aufgeteilt werden soll.');
  const cc=G.i,heads=[],cur=[],date=[],warn=[],skipped=[];
  const opt=k=>cfg.cols.find(c=>c.k===k)||{};
  for(const c of cols){const f=opt(c.k).fmt;heads[c.i]=c.h;date[c.i]=f==='date'||(!f||f==='auto')&&c.date;cur[c.i]=f==='eur'?'€':f==='num'||f==='date'?'':c.cur}
  const show=cols.filter(c=>opt(c.k).show).map(c=>c.i);
  if(!show.length)throw new Error('Bitte wähle mindestens eine Spalte für das PDF.');
  const sumCols=cols.filter(c=>opt(c.k).show&&opt(c.k).sum&&c!==G).map(c=>c.i);
  const nCol=cols.reduce((m,c)=>Math.max(m,c.i+1),0),label=i=>{const c=cols.find(x=>x.i===i);return c?c.label:colName(i)};
  const add=(rs,i)=>r2(rs.reduce((a,r)=>{const x=r.cells[i]?toNum(r.cells[i].v):NaN;return a+(isNaN(x)?0:x)},0));
  const text=(c,i)=>c&&typeof c.v!=='object'?clean(fmtCell(c,typeof c.v==='number'&&i!==cc?cur[i]:'',date[i],book.d1904)):'';
  const groups=new Map(),data=[],sums=new Map(),miss=[],seen=new Set(),mark=new Map();let last='',fi,subOk=0,subDiff=false;
  const named=t=>{const s=clean(t),m=SUB_PRE.exec(s)||SUB_POST.exec(s);const k=m?m[1].toLowerCase():'';return seen.has(k)?k:''};
  const ln=r=>r.src?`${r.n} in „${r.src}“`:r.n,cn=(r,i)=>colName(r.back?r.back[i]:i)+ln(r);
  for(const r of rows.slice(hi+1)){
    const cs=r.cells.slice(0,nCol),filled=cs.filter(Boolean);if(!filled.length)continue;
    if(r.fi!==fi){fi=r.fi;last=''}
    let com=text(cs[cc],cc);const lab=cs.findIndex(isSumLabel);
    // Zwischensummen sind keine Positionen, auch wenn die Kommission in der Zeile steht
    const hard=cs.some(c=>isText(c)&&(SUB_HARD.test(clean(c.v))||named(c.v)));
    if(hard||lab>=0&&com&&lab!==cc){
      const key=cs.map(c=>isText(c)?named(c.v):'').find(Boolean)||(cfg.pick&&com?pickPart(cfg.pick,com)||com:com).toLowerCase(),mine=data.filter(x=>x.fi===r.fi&&!x.orphan);
      const sets=[mine.slice(mark.get(r.fi)||0),mine];if(key)sets.push(mine.filter(x=>x.key===key));
      const off=[];let n=0;
      for(const i of sumCols){const c=cs[i],want=c?toNum(c.v):NaN;if(isNaN(want))continue;n++;
        const got=sets.map(rs=>[add(rs,i),add(rs.filter(x=>!x.hidden),i)]);
        if(!got.some(p=>p.some(v=>Math.abs(v-want)<0.005)))off.push(`${label(i)}: Datei ${de(want,2,2)}, berechnet ${de(got[got.length-1][0],2,2)}`)}
      if(hard||n&&!off.length){
        skipped.push([ln(r),'Zwischensumme']);mark.set(r.fi,mine.length);
        if(off.length){subDiff=true;warn.push(`Die Zwischensumme in Zeile ${ln(r)} passt nicht zu den Positionen darüber (${off.join('; ')}).`)}else if(n)subOk++;
        continue}
      subDiff=true;warn.push(`Zeile ${ln(r)} sieht nach einer Summe aus, passt aber nicht zu den Positionen darüber. Sie ist als Position in der PDF.`);
    }
    if(lab>=0&&(!com||lab===cc)||!com&&filled.every(c=>typeof c.v==='number')){
      const o=sums.get(r.fi);if(o)skipped.push([ln(o.row),'Zwischensumme']);sums.set(r.fi,{row:r,lab});continue}
    if(com)seen.add(com.toLowerCase());
    // Unterzeilen ohne Eintrag gehören zur Zeile darüber, wenn so eingestellt
    if(!com&&cfg.fill&&last&&lab<0&&filled.some(c=>typeof c.v==='number'))com=last;
    if(com&&cfg.pick){const x=pickPart(cfg.pick,com);if(!x){if(filled.some(c=>typeof c.v==='number'))miss.push(ln(r));data.push({...r,cells:cs,orphan:true});continue}com=x}
    if(!com){if(filled.some(c=>typeof c.v==='number')){warn.push(`Zeile ${ln(r)} hat Werte, aber keinen Eintrag in „${G.label}“. Sie ist in keiner PDF enthalten.`);data.push({...r,cells:cs,orphan:true})}else skipped.push([ln(r),'Hinweis']);continue}
    if(filled.length<2&&cols.length>2){skipped.push([ln(r),'Hinweis']);continue}
    const rec={n:r.n,cells:cs,hidden:r.hidden,src:r.src,fi:r.fi,back:r.back};rec.key=com.toLowerCase();data.push(rec);last=com;
    if(!groups.has(com))groups.set(com,[]);groups.get(com).push(rec);
  }
  const hid=data.filter(r=>r.hidden&&!r.orphan);
  if(hid.length)warn.unshift(`${hid.length===1?'1 ausgeblendete Zeile ist':hid.length+' ausgeblendete Zeilen sind'} in den PDFs enthalten (Zeile ${hid.slice(0,5).map(ln).join(', ')}${hid.length>5?' …':''}). Bitte prüfe, ob der Kunde ${hid.length===1?'sie':'diese Zeilen'} sehen darf.`);
  if(miss.length)warn.unshift(`In ${miss.length===1?'1 Zeile':miss.length+' Zeilen'} steht in „${G.label}“ kein passender Teil (Zeile ${miss.slice(0,5).join(', ')}${miss.length>5?' …':''}). Sie ${miss.length===1?'ist':'sind'} in keiner PDF enthalten. Markiere unter „Einstellungen ändern“ den Teil neu.`);
  if(!groups.size)throw new Error(`Unter der Kopfzeile gibt es keine Zeilen mit einem Eintrag in „${G.label}“. Stimmt die Kopfzeile?`);
  // Zeilen nach der Summenzeile wären sonst unbemerkt enthalten
  sums.forEach((o,f)=>{if(data.some(r=>!r.orphan&&r.fi===f&&r.n>o.row.n))warn.push(`Nach der Summenzeile (Zeile ${ln(o.row)}) folgen weitere Positionen. Sie sind in den PDFs enthalten.`)});
  for(const r of data)r.cells.forEach((c,i)=>{if(!c||!show.includes(i)&&!sumCols.includes(i))return;
    if(typeof c.v==='object')warn.push(`Zelle ${cn(r,i)} enthält einen Fehler (${c.v.err}).`);
    else if(sumCols.includes(i)&&isNaN(toNum(c.v)))warn.push(`Zelle ${cn(r,i)} („${clean(c.v)}“) ist keine eindeutige Zahl und fehlt in der Summe.`)});
  for(const i of sumCols){const u=cols.find(c=>c.i===i).curs;if(u.length>1)warn.push(`Die Spalte „${label(i)}“ enthält mehrere Währungen (${u.join(', ')}). Die Summe ist deshalb nicht aussagekräftig.`)}
  const vals=(rs,i)=>uniq(rs.map(r=>text(r.cells[i],i)));
  const now=new Date(),day=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
  const nameCols=Array.from(new Set(cfg.parts.filter(p=>p.t==='col'&&at(p.k)).map(p=>at(p.k).i)));
  const build=(rs,name)=>{
    let any=false,from='nummer',textual=true;
    const out=cfg.parts.map(p=>{
      if(p.t==='text')return clean(p.x);if(p.t==='file')return clean(String(info&&info.file||'').replace(/\.[^.]+$/,''));if(p.t==='date')return day;
      const c=at(p.k);if(!c)return'';const v=cfg.pick&&p.k===cfg.group?[name]:vals(rs,c.i);if(!v.length)return'';any=true;
      if(p.m==='nr'){const n=nameFrom(v,'');if(n.from==='text')from='text';return n.from==='commission'?'':n.base}
      textual=false;return v.slice(0,6).join(' + ')+(v.length>6?' u. a.':'')});
    if(!any&&nameCols.length){const i=cfg.parts.findIndex(p=>p.t==='col');out[i]=name;from='commission'}
    return{base:safeName(out.filter(Boolean).join(cfg.sep))||safeName(name)||'Ohne Namen',from:from==='text'&&!textual?'nummer':from};
  };
  const nameHead=nameCols.map(label).join(' / ');
  const list=[...groups].map(([name,rs])=>({name,rows:rs,project:nameCols.filter(i=>i!==cc).map(i=>vals(rs,i).join(', ')).filter(Boolean).join(' / '),...build(rs,name),sums:Object.fromEntries(sumCols.map(i=>[i,add(rs,i)]))}))
    .sort((a,b)=>a.name.localeCompare(b.name,'de',{numeric:true}));
  // gleicher Name bei mehreren PDFs: Gruppenwert anhängen
  const cnt={};list.forEach(g=>{const k=g.base.toLowerCase();cnt[k]=(cnt[k]||0)+1});
  list.forEach(g=>{if(cnt[g.base.toLowerCase()]>1&&g.from!=='commission'){g.base=safeName(g.base+'_'+g.name);g.shared=true}});
  const total=Object.fromEntries(sumCols.map(i=>[i,r2(list.reduce((a,g)=>a+g.sums[i],0))]));
  // Abgleich mit der Summenzeile der Datei
  let check={state:'none'};
  if(sums.size&&sumCols.length){const diff=[],open=[];let n=0,part=false,row=0;const all=Array.from(new Set(data.map(r=>r.fi))),nm=f=>(data.find(r=>r.fi===f)||{}).src;
    sums.forEach((o,f)=>{const mine=data.filter(r=>r.fi===f),visible=mine.filter(r=>!r.hidden&&!r.orphan),src=o.row.src;row=o.row.n;
      for(const i of sumCols){if(src&&o.row.back[i]===undefined)continue;const c=o.row.cells[i];if(!c||typeof c.v!=='number'){open.push(label(i)+(src?' in '+src:''));continue}n++;
        const want=r2(c.v),sb=c.f&&/SUBTOTAL|AGGREGATE/i.test(c.f);
        const have=sb?add(visible,i):src?add(mine.filter(r=>!r.orphan),i):total[i];if(sb&&mine.some(r=>r.hidden))part=true;
        if(Math.abs(want-have)>0.005)diff.push({i,want,have,src})}});
    check=n?{state:diff.length?'diff':'ok',diff,open,part,row,files:sums.size,without:all.filter(f=>!sums.has(f)).map(nm)}:{state:'none'}}
  // Spalten ohne Währung, in denen nur ganze Zahlen stehen, bekommen auch in der Summe keine Nachkommastellen
  const int=[];// nur bei Stückzahlen, damit Geldbeträge immer mit Cent erscheinen
  for(const i of sumCols)int[i]=!cur[i]&&/menge|anzahl|quantity|\bqty\b|st(ü|ue)ck|\bstk\b|pieces|colli|kolli|kisten|paletten/i.test(label(i))&&!/betrag|preis|eur|€|wert|kosten/i.test(label(i))&&opt((cols.find(c=>c.i===i)||{}).k).fmt!=='num'&&data.every(r=>{const c=r.cells[i];if(!c)return true;const x=toNum(c.v);return isNaN(x)||Number.isInteger(x)&&!(c.fmt&&c.fmt.dec2)});
  const top=cfg.top?topBlock(rows.slice(0,hi),c=>fmtCell(c,'',false,book.d1904)):{rows:[],n:0,labels:[]};
  const own=cfg.top?book.logo(sheet):null;
  const every=[].concat(...list.map(g=>g.rows)),hide=cols.map(c=>[c.i,opt(c.k).hide]).filter(x=>show.includes(x[0])&&(x[1]==='empty'||x[1]==='zero'));
  const firstSum=[...sums.values()].find(o=>o.lab>=0);
  return{hide,every:cfg.hideBy==='file'?every:null,paper:cfg.paper||'quer',sheet:sheet.name,heads,label,group:G.label,nameHead,onlyGroup:nameCols.every(i=>i===cc),show,cc,list,sumCols,total,cur,int,date,warn,skipped,check,subOk,subDiff,top,zero:!!cfg.zero,title:cfg.title,logo:own,d1904:book.d1904,count:data.filter(r=>!r.orphan).length,miss:miss.length,
    kind:heads.map((_,i)=>{const c=cols.find(x=>x.i===i);return c&&opt(c.k).fmt||'auto'}),labCol:firstSum?firstSum.lab:-1};
}
const cellText=(a,c,i)=>!c?'':a.kind[i]==='num'&&typeof c.v==='number'?de(c.v,2,2):fmtCell(c,a.cur[i]&&a.kind[i]==='auto'&&c.fmt.cur||a.cur[i],a.date[i],a.d1904);
export function fmtCell(c,euro,date,d1904){
  if(!c)return'';const v=c.v;if(typeof v==='object')return'#FEHLER';
  if(typeof v==='string')return clean(v);
  if(date||c.fmt.date){const d=new Date(Math.round((v+(d1904?1462:0)-25569)*864e5));return[d.getUTCDate(),d.getUTCMonth()+1].map(x=>String(x).padStart(2,'0')).join('.')+'.'+d.getUTCFullYear()}
  if(euro)return de(v,2,2)+' '+euro;
  return c.fmt.dec2?de(v,2,2):v.toLocaleString('de-DE',{maximumFractionDigits:4,useGrouping:false});
}
export const fmtSum=(a,i,v)=>de(v,a.int&&a.int[i]?0:2,2)+(a.cur[i]?' '+a.cur[i]:'');

/* ---------- PDF ---------- */

const blank=(rows,i,how)=>rows.every(r=>{const c=r.cells[i];return!c||how==='zero'&&toNum(c.v)===0});
let ruler=null;
const fonts=doc=>{doc.addFileToVFS('r.ttf',fontR);doc.addFont('r.ttf','A','normal');doc.addFileToVFS('b.ttf',fontB);doc.addFont('b.ttf','A','bold');return doc};
const pad=2.2,S=x=>x.reduce((p,q)=>p+q,0),tw=(t,f,b)=>{ruler.setFont('A',b?'bold':'normal');ruler.setFontSize(f);return ruler.getTextWidth(t)};
// eine Tabelle: sichtbare Spalten, Zellen, Summenzeile
function prep(full,g0){
  let gone=full.hide.filter(([i,how])=>blank(full.every||g0.rows,i,how)).map(x=>x[0]);if(gone.length===full.show.length)gone=[];
  const S0=full.show.filter(i=>!gone.includes(i)),sumOf=full.sumCols.filter(i=>!gone.includes(i)),a={...full,heads:S0.map(i=>full.heads[i]),cur:S0.map(i=>full.cur[i]),int:S0.map(i=>full.int&&full.int[i]),kind:S0.map(i=>full.kind[i]),date:S0.map(i=>full.date[i]),sumCols:sumOf.map(i=>S0.indexOf(i)),labCol:S0.indexOf(full.labCol)};
  const g={...g0,rows:g0.rows.map(r=>({cells:S0.map(i=>r.cells[i])})),sums:Object.fromEntries(sumOf.map(i=>[S0.indexOf(i),g0.sums[i]]))};
  const body=g.rows.map(r=>a.heads.map((_,i)=>cellText(a,r.cells[i],i)));
  // Summen, die 0 ergeben, stehen nur im PDF, wenn es so eingestellt ist
  const shown=a.sumCols.filter(i=>a.zero||g.sums[i]!==0);
  const foot=a.heads.map((_,i)=>shown.includes(i)?fmtSum(a,i,g.sums[i]):'');
  let lab=a.labCol;if(lab<0||shown.includes(lab))lab=Math.max(0,shown[0]-1);if(shown.length&&!shown.includes(lab))foot[lab]='SUMME';
  const num=a.heads.map((_,i)=>a.sumCols.includes(i)||g.rows.some(r=>r.cells[i])&&g.rows.every(r=>!r.cells[i]||typeof r.cells[i].v==='number'));
  const fix=a.heads.map((_,i)=>num[i]||a.date[i]||g.rows.some(r=>r.cells[i])&&g.rows.every(r=>!r.cells[i]||!isNaN(toNum(r.cells[i].v))));
  const nat=f=>a.heads.map((h,i)=>2*pad+1+Math.max(8,...h.split(' ').map(w=>tw(w,f,true)),...body.map(r=>tw(r[i],f,false)),tw(foot[i],f,true)));
  return{full,a,g,body,foot,shown,num,fix,nat,fs0:a.heads.length<=12?9:7.5,gone:gone.map(full.label)};
}
// größte Schrift wählen, bei der alle Spalten ungekürzt nebeneinander passen
function fit(p,use){
  let fs=p.fs0,w=p.nat(fs);const n=w.length;
  while(S(w)>use&&fs>7){fs=Math.max(7,Math.round((fs-0.1)*10)/10);w=p.nat(fs)}
  if(S(w)>use){ // Textspalten umbrechen, breiteste zuerst. Zahlen und Daten bleiben immer in einer Zeile
    // nur wenn selbst die Zahlen nicht nebeneinander passen, wird die Schrift kleiner als 7 pt
    while(S(w.map((x,i)=>p.fix[i]?x:Math.min(x,34)))>use&&fs>3){fs=Math.round((fs-0.1)*10)/10;w=p.nat(fs);p.full.tiny=true}
    const txt=w.map((x,i)=>p.fix[i]?0:x);let lo=10,hi=Math.max(...txt);
    for(let k=0;k<40;k++){const m=(lo+hi)/2;S(w.map((x,i)=>txt[i]?Math.min(x,m):x))>use?hi=m:lo=m}
    w=w.map((x,i)=>txt[i]?Math.min(x,lo):x);const q=S(w);if(q>use){w=w.map(x=>x*use/q);p.full.tiny=true}
  }
  {const extra=(use-S(w))/n;if(extra>0)w=w.map(x=>x+extra)}
  return{fs,w};
}
/* Kopfdaten zwischen x0 und x1 anordnen: Textzeilen mit Lage (x), Zeilennummer (j) und Schriftgröße (fs) */
function placeTop(doc,top,x0,x1){
  const gap=12,n=top.n,big=[].concat(...top.rows).find(c=>c.k===0);if(!n)return[];doc.setFont('A','bold');
  const fs=c=>c===big?13:8.5,wide=c=>{doc.setFontSize(fs(c));return doc.getTextWidth(c.t)+0.5};
  // need: Breite, die bis zum nächsten Platz frei sein muss. last: Text ohne rechten Nachbarn, er darf bis zum Rand laufen
  const need=Array(n).fill(0),last=Array(n).fill(0);
  top.rows.forEach(r=>r.forEach((c,q)=>{const w=wide(c);if(q<r.length-1||top.labels[c.k]&&/:$/.test(c.t)&&c.k<n-1)need[c.k]=Math.max(need[c.k],w);if(q===r.length-1)last[c.k]=Math.max(last[c.k],w)}));
  // Werte direkt hinter ihre Bezeichnung, sonst gleichmäßig verteilt. Reicht der Platz nicht, rückt alles nach links
  const place=m=>{const p=[x0];
    for(let k=1;k<n;k++){const min=p[k-1]+Math.min(m,need[k-1])+gap;p[k]=top.labels[k-1]?min:Math.max(min,x0+(x1-x0)*k/n+(k===n-1?40:0))}
    for(let k=n-1;k>=0;k--)p[k]=Math.min(p[k],x1-Math.min(m,last[k]),k<n-1?p[k+1]-gap-Math.min(m,need[k]):x1);
    return p};
  let m=x1-x0,p=place(m);while(p[0]<x0-0.1&&m>30)p=place(m-=4);
  const d=x0-p[0];if(d>0)p=p.map(x=>x+d);
  const out=[];let j=0;
  top.rows.forEach(r=>{let h=1;r.forEach((c,q)=>{const x=p[c.k],f=fs(c),room=(q<r.length-1?p[r[q+1].k]-gap:x1)-x;doc.setFontSize(f);
    const L=wide(c)<=room+0.6?[c.t]:doc.splitTextToSize(c.t,Math.max(30,room));L.forEach((l,z)=>out.push({l,x,j:j+z,fs:f}));h=Math.max(h,L.length)});j+=h});
  return out;
}
export const makePdf=(full,g0,note)=>makeDoc([{full,g0}],note);
/* parts: eine oder mehrere Tabellen untereinander, jede mit eigener Überschrift (title) und Summe. note: Vermerk am Ende */
export function makeDoc(parts,note){
  if(!ruler)ruler=fonts(new jsPDF({unit:'pt',format:'a4'}));
  const P=parts.map(x=>Object.assign(prep(x.full,x.g0),{title:x.title})),a=P[0].a,g=P[0].g,mx=16,paper=P[0].full.paper;
  // Hochformat, wenn alle Spalten in normaler Schrift nebeneinander passen, sonst Querformat
  const quer=paper==='quer'||paper!=='hoch'&&P.some(p=>S(p.nat(p.fs0))>595.28-2*mx);
  const doc=fonts(new jsPDF({orientation:quer?'landscape':'portrait',unit:'pt',format:'a4',compress:true}));
  doc.setProperties({title:`${g.name} – Rechnungsanlage`,subject:g.project});
  const W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight(),use=W-2*mx;
  parts[0].g0.info={quer,gone:[].concat(...P.map(p=>p.gone))};
  const head=a.top.n||a.logo;let logo=null;
  if(a.logo)try{const p=doc.getImageProperties(a.logo.data),k=Math.min(90/p.width,46/p.height);logo={w:p.width*k,h:p.height*k}}catch(e){}
  const tops=placeTop(doc,a.top,logo?mx+logo.w+26:mx,W-mx);
  const most=tops.reduce((m,t)=>Math.max(m,t.j+1),0),maxL=18;if(most>maxL)P[0].full.topCut=true;
  const headY=head?Math.max(92,42+Math.min(most,maxL)*11.5+10):30,topY=headY+(a.title?24:0);
  const drawn=new Set();
  const header=()=>{
    const pg=doc.internal.getCurrentPageInfo().pageNumber;if(drawn.has(pg))return;drawn.add(pg);
    if(logo)try{doc.addImage(a.logo.data,a.logo.type,mx,28,logo.w,logo.h,'logo')}catch(e){}
    doc.setTextColor(0);
    if(a.title){doc.setFont('A','bold');doc.setFontSize(13);doc.text(doc.splitTextToSize(a.title+' '+g.name,use)[0],mx,headY+8)}
    doc.setFont('A','bold');tops.forEach(t=>{if(t.j<maxL){doc.setFontSize(t.fs);doc.text(t.l,t.x,42+t.j*11.5)}});
  };
  const room=h=>{if(y+h>H-34){doc.addPage();y=topY}header()};
  let y=topY;
  P.forEach((p,k)=>{
    const {fs,w}=fit(p,use),A=p.a,foot=p.foot;
    const opt=(sy,wd)=>({head:[A.heads],body:p.body,foot:p.shown.length?[foot]:[],startY:sy,margin:{top:topY,left:mx,right:mx,bottom:34},tableWidth:use,theme:'plain',showHead:'everyPage',showFoot:'lastPage',rowPageBreak:'avoid',
      styles:{font:'A',fontSize:fs,cellPadding:{top:2,bottom:2,left:pad,right:pad},textColor:0,overflow:'linebreak',valign:'middle'},
      headStyles:{fontStyle:'bold',halign:'center',lineWidth:0.8,lineColor:0},
      bodyStyles:{lineWidth:{bottom:0.25},lineColor:205},
      footStyles:{fontStyle:'bold',minCellHeight:fs+10},
      columnStyles:Object.fromEntries(w.map((x,i)=>[i,{cellWidth:x,halign:A.date[i]?'center':p.num[i]?'right':'left'}])),
      didParseCell:d=>{if(d.section==='foot'){const i=d.column.index;d.cell.styles.halign=A.sumCols.includes(i)?'right':'left';if(foot[i]){d.cell.styles.lineWidth={top:0.8,bottom:0.8};d.cell.styles.lineColor=0}}},
      willDrawPage:wd});
    // Abschnitt nicht unnötig teilen: passt er auf eine leere Seite, aber nicht mehr auf diese, beginnt er auf der nächsten
    if(P.length>1){const t=fonts(new jsPDF({orientation:quer?'landscape':'portrait',unit:'pt',format:'a4'}));autoTable(t,opt(topY,()=>{}));
      const h=t.lastAutoTable.finalY-topY+(p.title?18:0),one=t.getNumberOfPages()===1,free=H-34-y;
      if(y>topY&&(one?h>free:free<(H-34-topY)*0.4)){doc.addPage();y=topY}}
    if(p.title){room(60);doc.setFont('A','bold');doc.setFontSize(11);doc.setTextColor(0);doc.text(doc.splitTextToSize(p.title,use)[0],mx,y+10);y+=18}
    autoTable(doc,opt(y,header));
    y=doc.lastAutoTable.finalY+26});
  // Gesamtsumme: Summenspalten, die in mehreren Abschnitten gleich heißen
  if(P.length>1){const t=new Map();P.forEach(p=>p.a.sumCols.forEach(i=>{const l=canon(p.a.heads[i]);if(!t.has(l))t.set(l,{v:0,n:0,c:p.a.cur[i],h:p.a.heads[i]});const x=t.get(l);x.v=r2(x.v+p.g.sums[i]);x.n++;if(!p.a.int[i])x.dec=2}));
    const lines=[...t].filter(([,x])=>x.n>1);
    if(lines.length){room(20+lines.length*15);doc.setDrawColor(0);doc.setLineWidth(0.8);doc.line(mx,y-8,W-mx,y-8);doc.setFont('A','bold');doc.setFontSize(10);doc.text('Gesamtsumme',mx,y+6);
      lines.forEach(([l,x],j)=>{doc.text(`${x.h}: ${de(x.v,x.dec||0,2)}${x.c?' '+x.c:''}`,W-mx,y+6+j*15,{align:'right'})});y+=lines.length*15+18}}
  // Vermerk: Kasten unter der letzten Summe. Passt er nicht mehr auf die Seite, steht er ganz auf der nächsten
  if(note){const LH=12,edge=18+LH,bottom=H-34;doc.setFont('A','normal');doc.setFontSize(9);
    let rest=[].concat(...note.split('\n').map(l=>l?doc.splitTextToSize(l,use-24):['']));y-=10;
    if(y+edge+rest.length*LH>bottom){doc.addPage();y=topY;header()}
    while(rest.length){const part=rest.splice(0,Math.max(1,Math.floor((bottom-y-edge)/LH))),h=edge+part.length*LH-2;
      doc.setDrawColor(150);doc.setLineWidth(0.6);doc.roundedRect(mx,y,use,h,3,3,'S');doc.setTextColor(0);doc.setFontSize(9);
      doc.setFont('A','bold');doc.text('Besondere Vermerke',mx+12,y+17);doc.setFont('A','normal');part.forEach((l,j)=>doc.text(l,mx+12,y+17+LH*(j+1)+1));
      if(rest.length){doc.addPage();y=topY;header()}}}
  const pc=doc.getNumberOfPages();
  for(let p=1;p<=pc;p++){doc.setPage(p);doc.setFont('A','normal');doc.setFontSize(7.5);doc.setTextColor(0);doc.text(`Seite ${p} von ${pc}`,W/2,H-16,{align:'center'})}
  return new Uint8Array(doc.output('arraybuffer'));
}
export const makeZip=files=>zipSync(Object.fromEntries(files.map(f=>[f.file,[f.pdf,{level:0}]])));
