// Teil einer Spalte: Bestellnummer aus der Kolli-Nr.  node t20.js <html> <browser>
const pw=require('playwright-core'),fs=require('fs');const {unzipSync,zipSync,strToU8}=require('fflate');
const L=i=>String.fromCharCode(65+i);
const cell=(r,c,v)=>v===''?'':typeof v==='number'?`<c r="${L(c)}${r}"><v>${v}</v></c>`:`<c r="${L(c)}${r}" t="inlineStr"><is><t>${v}</t></is></c>`;
const mk=(name,rows)=>({name,mimeType:'application/octet-stream',buffer:Buffer.from(zipSync({'xl/workbook.xml':strToU8('<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="T" sheetId="1" r:id="r1"/></sheets></workbook>'),'xl/_rels/workbook.xml.rels':strToU8('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="x/worksheet" Target="worksheets/s.xml"/></Relationships>'),'xl/worksheets/s.xml':strToU8('<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+rows.map((r,i)=>`<row r="${i+1}">${r.map((v,c)=>cell(i+1,c,v)).join('')}</row>`).join('')+'</sheetData></worksheet>')}))});
const H=['dis','Kiste','Kolli-Nr','Material','Wert'];
const vorn=mk('vorn.xlsx',[H,['D1',1,'3325001162-3667165-DIS007','Lager',30],['D1',2,'3325001162-3667165-DIS008','Lager',30],['D1',3,'3326000114-3813716-DIS019','Lager',144],['D1',4,'145400037583-3785871','Lager',10],['D1',5,'5300052109-3816821-dis00006','Lager',5]]);
const mitte=mk('mitte.xlsx',[H,['D1',1,'K7-3325001162-A','x',1],['D1',2,'K12-3325001162-B','x',2],['D1',3,'K9-4500ABC12-A','x',4]]);
const ohne=mk('ohne.xlsx',[H,['D1',1,'DIS3325001162X01','x',1],['D1',2,'DIS3326000114X02','x',2],['D1',3,'DIS3325001162X03','x',4]]);
const items=async u8=>{const pdf=await import('pdfjs-dist/legacy/build/pdf.mjs');const d=await pdf.getDocument({data:new Uint8Array(u8),verbosity:0}).promise;let t='';for(let i=1;i<=d.numPages;i++)t+=(await(await d.getPage(i)).getTextContent()).items.map(x=>x.str).join(' ')+' ';return t};
const PORT={chromium:8140,firefox:8141,webkit:8142}[process.argv[3]];
(async()=>{let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log((c?'  ok   ':'  FEHL ')+n+(c?'':'  -> '+String(x).slice(0,400)))};
 const srv=require('http').createServer((q,r)=>{r.setHeader('Content-Type','text/html; charset=utf-8');r.end(fs.readFileSync(process.argv[2]))}).listen(PORT);
 const n=process.argv[3],b=await pw[n].launch(n==='chromium'?(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{channel:'msedge'}):{}),c=await b.newContext({viewport:{width:1300,height:900},acceptDownloads:true}),p=(await(async()=>{await c.addInitScript(()=>addEventListener('DOMContentLoaded',()=>new MutationObserver(()=>{const s=document.getElementById('setup'),b=document.getElementById('protg');if(b&&!s.hidden&&!s.classList.contains('pro'))b.click()}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden']})));})(),await c.newPage()),er=[];p.on('pageerror',e=>er.push(e.stack));p.setDefaultTimeout(9000);
 await p.goto('http://localhost:'+PORT+'/');const T=s=>p.textContent(s),vis=s=>p.isVisible(s);
 const up=async f=>{await p.setInputFiles('#file',f);await p.waitForFunction(()=>document.getElementById('busy').hidden&&document.getElementById('start').hidden);await p.waitForTimeout(80)};
 const zip=async()=>{const[d]=await Promise.all([p.waitForEvent('download'),p.click('#zip')]);const z=unzipSync(fs.readFileSync(await d.path())),r={};for(const k in z)if(k.endsWith('.pdf'))r[k]=await items(z[k]);return r};
 // markiert im Beispiel den Text t (Beispiel ggf. wechseln, bis t darin steht)
 const mark=async t=>{await p.fill('#picktxt','');for(let i=0;i<10;i++){await p.click('#picknext');if((await p.inputValue('#picktxt')).includes(t))break}await p.evaluate(t=>{const e=document.getElementById('picktxt'),a=e.value.indexOf(t);e.focus();e.setSelectionRange(a,a+t.length)},t);await p.click('#pickuse')};
 await up(vorn);await p.selectOption('#group',{label:'Kolli-Nr'});ok('Ganze Kolli: 5 PDFs',/Ergibt 5 PDFs/.test(await T('#ginfo')),await T('#ginfo'));
 await p.check('#pickon');ok('Kasten offen',await vis('#picktxt'),'');await p.click('#pickuse');ok('unverändert: Hinweis',/ganze Inhalt/.test(await T('#pickmsg')),'');
 await mark('3325001162');ok('Regel: 1. Teil von vorne, passt für alle',/1\. Teil von vorne/.test(await T('#pickrule'))&&/alle 5 Werte/.test(await T('#pickmsg')),await T('#pickrule')+await T('#pickmsg'));
 ok('Ergibt 4 PDFs',/Ergibt 4 PDFs: 3325001162 \(2\), 3326000114 \(1\), 5300052109 \(1\), 145400037583 \(1\)/.test(await T('#ginfo')),await T('#ginfo'));
 await p.screenshot({path:`o16/${n}_pick.png`,fullPage:false,clip:{x:0,y:600,width:1300,height:700}}).catch(()=>{});
 await p.selectOption('#parts select',{label:'Kolli-Nr'}).catch(()=>{});ok('Dateiname aus dem Teil',/3325001162\.pdf/.test(await T('#nex')),await T('#nex'));
 await p.fill('#tname','Kolli vorn');await p.click('#go');await p.waitForSelector('#result:not([hidden])');let z=await zip();ok('PDF-Namen',['3325001162.pdf','145400037583.pdf'].every(k=>z[k])&&/DIS007/.test(z['3325001162.pdf'])&&/DIS008/.test(z['3325001162.pdf']),Object.keys(z));
 // Vorlage wiederverwenden, Datei mit anderer Logik
 await p.click('#home');await up(mitte);await p.locator('#chl li',{hasText:'Kolli vorn'}).locator('.btn').click();await p.waitForSelector('#result:not([hidden])');ok('andere Logik: Warnung',/kein passender Teil|Teil/.test(await T('#warn'))||/K7/.test(Object.keys(await zip()).join()),await T('#warn'));
 await p.click('#edit');ok('Regel steht in den Einstellungen',await p.isChecked('#pickon')&&/1\. Teil von vorne/.test(await T('#pickrule')),'');
 await mark('3325001162');ok('Mitte: 2. Teil',/2\. Teil von vorne/.test(await T('#pickrule')),await T('#pickrule'));ok('Mitte: Gruppen',/Ergibt 2 PDFs: 4500ABC12 \(1\), 3325001162 \(2\)/.test(await T('#ginfo')),await T('#ginfo'));
 await p.click('#home');await up(ohne);if(await vis('#choose'))await p.click('#chnew');await p.selectOption('#group',{label:'Kolli-Nr'});await p.check('#pickon');await mark('3325001162');
 ok('ohne Trennzeichen: Zeichenstellen',/10 Zeichen ab Stelle 4/.test(await T('#pickrule'))&&/Ergibt 2 PDFs: 3325001162 \(2\), 3326000114 \(1\)/.test(await T('#ginfo')),await T('#pickrule')+' | '+await T('#ginfo'));
 await p.uncheck('#pickon');ok('abschalten: wieder ganze Spalte',/Ergibt 3 PDFs/.test(await T('#ginfo'))&&!await vis('#pickbox'),await T('#ginfo'));
 await p.check('#pickon');await mark('3325001162');await p.selectOption('#group',{label:'dis'});ok('andere Aufteilung: Regel weg',!await p.isChecked('#pickon'),'');
 const j=await p.evaluate(()=>localStorage.getItem('smartattach.vorlagen'));ok('Regel in Vorlage gespeichert',/"pick":\{"t":"seg","n":0,"from":"start"\}/.test(j),j.slice(0,300));
 ok('keine Fehler',!er.length,er.join());await b.close();srv.close();console.log('FEHLER',bad)})().catch(e=>{console.error(e);process.exit(1)});
