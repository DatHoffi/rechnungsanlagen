// Kopfdaten über der Tabelle: jeder Wert steht in der Zeile seiner Bezeichnung.  node t29.js <html> <browser>
const pw=require('playwright-core'),fs=require('fs');const {unzipSync,zipSync,strToU8}=require('fflate');
const src=fs.readFileSync('t26.js','utf8'),{mk}=new Function('zipSync','strToU8',src.slice(src.indexOf('const L='),src.indexOf('const H='))+';return{mk}')(zipSync,strToU8);
const _='',H=['Auftrag','Kiste','Typ','Kolli-Nr','L','B','H','QM','Material','Wert'],R=[['A-1','7','Umschlag','K-100','115','90','173',9.16,'Einlagerung',30],['A-1','8','Umschlag','K-100','115','90','173',9.16,'Auslagerung',30]];
// Aufbau wie im Alltag: Bezeichnungen in A, Werte je nach Zeile in B, C oder D
const kopf=(o,ohneZeitraum)=>[['Aufstellung für Komm-Nr.:',o.komm||_],['Abrechnungsnummer:',_,_,o.nr||_,_,'Projekt:',o.projekt||_],[],['Auftraggeber',_,o.kunde||_],['Sachbearbeiter',o.sb||_],[],...ohneZeitraum?[]:[['Abrechnungszeitraum:',o.zeit||_]]];
const V={nr:'AB000123',kunde:'Muster Maschinenbau GmbH'},Z={...V,zeit:'Oktober 2026'};
// setzt ein Bild (sa2.png) ins Blatt
const mitLogo=f=>{const z=unzipSync(new Uint8Array(f.buffer)),O='http://schemas.openxmlformats.org/',R=(t,g)=>strToU8(`<Relationships xmlns="${O}package/2006/relationships"><Relationship Id="r1" Type="${O}officeDocument/2006/relationships/${t}" Target="${g}"/></Relationships>`);
 z['xl/worksheets/_rels/s.xml.rels']=R('drawing','../drawings/d.xml');z['xl/drawings/_rels/d.xml.rels']=R('image','../media/i.png');z['xl/media/i.png']=new Uint8Array(fs.readFileSync('sa2.png'));
 z['xl/drawings/d.xml']=strToU8(`<xdr:wsDr xmlns:xdr="${O}drawingml/2006/spreadsheetDrawing" xmlns:a="${O}drawingml/2006/main" xmlns:r="${O}officeDocument/2006/relationships"><xdr:oneCellAnchor><xdr:from><xdr:col>5</xdr:col><xdr:row>0</xdr:row></xdr:from><xdr:pic><xdr:blipFill><a:blip r:embed="r1"/></xdr:blipFill></xdr:pic></xdr:oneCellAnchor></xdr:wsDr>`);return{...f,buffer:Buffer.from(zipSync(z))}};
const pages=async u8=>{const pdf=await import('pdfjs-dist/legacy/build/pdf.mjs');const d=await pdf.getDocument({data:new Uint8Array(u8),verbosity:0}).promise,o=[];for(let i=1;i<=d.numPages;i++){const p=await d.getPage(i);const a=(await p.getTextContent()).items.filter(x=>x.str.trim()).map(x=>({s:x.str.trim(),x:x.transform[4],y:x.transform[5],w:x.width}));a.W=p.view[2];o.push(a)}return o};
const n=process.argv[3]||'chromium',PORT={chromium:8190,firefox:8191,webkit:8192}[n];
(async()=>{fs.mkdirSync('o29',{recursive:true});let bad=0;const ok=(t,c,x)=>{if(!c)bad++;console.log((c?'  ok   ':'  FEHL ')+t+(c?'':'  -> '+(JSON.stringify(x)||'').slice(0,900)))};
 const srv=require('http').createServer((q,r)=>{r.setHeader('Content-Type','text/html; charset=utf-8');r.end(fs.readFileSync(process.argv[2]))}).listen(PORT);
 const b=await pw[n].launch(n==='chromium'?(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{channel:'msedge'}):{}),er=[];
 const pdf=async(name,rows,hoch,logo)=>{const c=await b.newContext({viewport:{width:1366,height:900},acceptDownloads:true}),p=await c.newPage();p.on('pageerror',e=>er.push(e.stack));p.setDefaultTimeout(9000);await p.goto('http://localhost:'+PORT+'/');
  await p.setInputFiles('#file',logo?mitLogo(mk('x.xlsx',rows)):mk('x.xlsx',rows));await p.waitForSelector('#setup:not([hidden])');if(hoch!=null){if(!await p.isVisible('#paper'))await p.click('#protg');await p.selectOption('#paper',hoch?'hoch':'quer')}
  await p.click('#go');await p.waitForSelector('#result:not([hidden])');const[d]=await Promise.all([p.waitForEvent('download'),p.click('#zip')]);const z=unzipSync(fs.readFileSync(await d.path())),k=Object.keys(z).find(k=>/pdf$/.test(k));fs.writeFileSync(`o29/${n}_${name}.pdf`,z[k]);await c.close();return pages(z[k])};
 const at=(P,s)=>P.find(i=>i.s===s),neben=(P,l,v)=>{const a=at(P,l),c=at(P,v);return!!a&&!!c&&Math.abs(a.y-c.y)<1&&c.x>=a.x+a.w+4};
 const allein=(P,l)=>{const a=at(P,l);return!!a&&!P.some(i=>i!==a&&Math.abs(i.y-a.y)<1)};
 // nichts überlappt, nichts ragt über den Rand
 const sauber=P=>P.every(a=>a.x>=0&&a.x+a.w<=P.W-10&&P.every(c=>c===a||Math.abs(a.y-c.y)>=1||a.x+a.w<=c.x+.5||c.x+c.w<=a.x+.5));
 for(const hoch of[false,true]){const f=hoch?'hoch: ':'',s=hoch?'_hoch':'';
  let[P]=await pdf('zeitraum'+s,[...kopf(Z),H,...R],hoch);
  ok(f+'mit Zeitraum: Zeitraum, Nummer, Auftraggeber in ihrer Zeile',neben(P,'Abrechnungszeitraum:','Oktober 2026')&&neben(P,'Abrechnungsnummer:','AB000123')&&neben(P,'Auftraggeber','Muster Maschinenbau GmbH'),P.slice(0,12));
  ok(f+'leere Werte bleiben leer, Bezeichnung in einer Zeile',allein(P,'Aufstellung für Komm-Nr.:')&&allein(P,'Sachbearbeiter'),P.slice(0,12));
  ok(f+'Werte stehen untereinander',['Oktober 2026','AB000123','Muster Maschinenbau GmbH'].every((v,i,a)=>at(P,v)&&Math.abs(at(P,v).x-at(P,a[0]).x)<1),P.slice(0,12));ok(f+'nichts überlappt',sauber(P),P.slice(0,12));
  [P]=await pdf('ohne'+s,[...kopf(V,true),H,...R],hoch);
  ok(f+'ohne Zeitraum: Nummer und Auftraggeber in ihrer Zeile, Komm-Nr. leer',neben(P,'Abrechnungsnummer:','AB000123')&&neben(P,'Auftraggeber','Muster Maschinenbau GmbH')&&allein(P,'Aufstellung für Komm-Nr.:'),P.slice(0,12));
  [P]=await pdf('voll'+s,[...kopf({...Z,komm:'K-100',sb:'Erika Beispiel',projekt:'Musterprojekt'}),H,...R],hoch);
  ok(f+'alles gefüllt: jeder Wert in seiner Zeile',neben(P,'Aufstellung für Komm-Nr.:','K-100')&&neben(P,'Sachbearbeiter','Erika Beispiel')&&neben(P,'Abrechnungsnummer:','AB000123')&&neben(P,'Projekt:','Musterprojekt')&&neben(P,'Abrechnungszeitraum:','Oktober 2026'),P.slice(0,14));ok(f+'alles gefüllt: nichts überlappt',sauber(P),P.slice(0,14))}
 let[P]=await pdf('leer',[...kopf({kunde:V.kunde}),H,...R]);
 ok('Nummer leer: „Projekt:“ rutscht nicht in die Wertespalte',at(P,'Projekt:')&&at(P,'Projekt:').x>at(P,V.kunde).x+20,P.slice(0,12));
 [P]=await pdf('lang',[...kopf({...Z,kunde:'Muster Maschinenbau und Anlagentechnik Gesellschaft mit beschränkter Haftung und Compagnie Kommanditgesellschaft, Werk Süd, Abteilung Versand und Verpackung',projekt:'Umzug der gesamten Fertigungslinie vom alten in das neue Werk'}),H,...R],true);
 ok('sehr lange Werte: umbrochen, nichts überlappt',sauber(P)&&neben(P,'Abrechnungszeitraum:','Oktober 2026'),P.slice(0,16));
 for(const hoch of[false,true]){[P]=await pdf('logo'+(hoch?'_hoch':''),[...kopf(Z),H,...R],hoch,true);
  ok((hoch?'hoch: ':'')+'mit Logo: Kopf rechts daneben, Werte in ihrer Zeile, nichts umbrochen',at(P,'Auftraggeber')&&at(P,'Auftraggeber').x>60&&neben(P,'Abrechnungszeitraum:','Oktober 2026')&&neben(P,'Abrechnungsnummer:','AB000123')&&neben(P,'Auftraggeber','Muster Maschinenbau GmbH')&&sauber(P),P.slice(0,12))}
 [P]=await pdf('titel',[['Rechnungsanlage über die Lagerung und den Umschlag von Kisten'],['Musterstadt'],[],H,...R]);
 ok('nur Titel: in einer Zeile',!!at(P,'Rechnungsanlage über die Lagerung und den Umschlag von Kisten')&&at(P,'Musterstadt').y<P[0].y,P.slice(0,4));
 ok('keine Skriptfehler',!er.length,er);await b.close();srv.close();console.log(bad?bad+' FEHLER':'alles ok');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
