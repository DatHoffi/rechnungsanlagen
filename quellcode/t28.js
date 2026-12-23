// Drei-Punkte-Knopf je PDF: Maus, Klick, Tastatur, Touch, Lage.  node t28.js <html> <browser>
const pw=require('playwright-core'),fs=require('fs');const {zipSync,strToU8}=require('fflate');
const src=fs.readFileSync('t26.js','utf8'),{mk}=new Function('zipSync','strToU8',src.slice(src.indexOf('const L='),src.indexOf('const H='))+';return{mk}')(zipSync,strToU8);
const X=mk('x.xlsx',[['Kommission','Beschreibung','Menge','Betrag EUR'],...Array.from({length:12},(_,i)=>['K-'+(i+1),'Kiste',1,100])]);
const n=process.argv[3]||'chromium',PORT={chromium:8180,firefox:8181,webkit:8182}[n];
(async()=>{fs.mkdirSync('o28',{recursive:true});let bad=0;const ok=(t,c,x)=>{if(!c)bad++;console.log((c?'  ok   ':'  FEHL ')+t+(c?'':'  -> '+(JSON.stringify(x)||'').slice(0,500)))};
 const srv=require('http').createServer((q,r)=>{r.setHeader('Content-Type','text/html; charset=utf-8');r.end(fs.readFileSync(process.argv[2]))}).listen(PORT);
 const b=await pw[n].launch(n==='chromium'?(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{channel:'msedge'}):{}),er=[];
 const start=async o=>{const c=await b.newContext(Object.assign({viewport:{width:1366,height:900},acceptDownloads:true},o)),p=await c.newPage();p.on('pageerror',e=>er.push(e.stack));p.setDefaultTimeout(9000);await p.goto('http://localhost:'+PORT+'/');await p.setInputFiles('#file',X);await p.waitForSelector('#setup:not([hidden])');await p.click('#go');await p.waitForSelector('#result:not([hidden])');return{c,p}};
 const {c,p}=await start(),row=i=>p.locator('#tb tr:not(.memo)').nth(i),dots=i=>row(i).locator('.dots'),pop=i=>row(i).locator('.pop'),cnt=()=>p.locator('.pop:not([hidden])').count(),focus=()=>p.evaluate(()=>document.activeElement.getAttribute('aria-label')),away=()=>p.mouse.move(700,20),shot=x=>p.screenshot({path:`o28/${n}_${x}.png`});
 // Maus
 ok('zu: nur ein Knopf je Zeile',await cnt()===0&&await row(0).locator('.act button:visible,.act a:visible').count()===1,'');
 const h=await row(0).evaluate(e=>e.getBoundingClientRect().height),w=await p.evaluate(()=>document.querySelector('#tb td.com').getBoundingClientRect().left);
 await dots(0).hover();ok('Überfahren öffnet',await pop(0).isVisible()&&await dots(0).getAttribute('aria-expanded')==='true','');
 ok('drei Einträge',(await pop(0).locator('.sb').allTextContents()).join()==='Ansehen,Diese PDF speichern,Vermerk hinzufügen',await pop(0).locator('.sb').allTextContents());
 ok('Tabelle bewegt sich nicht',h===await row(0).evaluate(e=>e.getBoundingClientRect().height)&&w===await p.evaluate(()=>document.querySelector('#tb td.com').getBoundingClientRect().left),'');
 await p.waitForTimeout(300);await shot('offen');
 {const a=await dots(0).boundingBox(),z=await pop(0).locator('.sb').nth(2).boundingBox();await p.mouse.move(z.x+60,z.y+20,{steps:25});await p.waitForTimeout(350);ok('schräg zum untersten Eintrag: bleibt offen',await pop(0).isVisible()&&a.x<z.x,'');
  const t=await pop(0).locator('.sb').nth(2).evaluate(e=>e.style.transform);ok('Magnet am Eintrag',/translate/.test(t),t)}
 await dots(1).hover();ok('nächste Zeile: nur ein Menü offen',await cnt()===1&&await pop(1).isVisible(),await cnt());await away();await p.waitForTimeout(350);ok('Maus weg schließt',await cnt()===0,'');
 // Klick hält offen
 await dots(0).click();await away();await p.waitForTimeout(350);ok('Klick hält offen',await pop(0).isVisible(),'');await p.mouse.click(700,20);ok('Klick daneben schließt',await cnt()===0,'');
 await dots(0).click();await dots(0).click();ok('zweiter Klick schließt',await cnt()===0,'');await away();
 // Aktionen
 await dots(1).hover();{const[d]=await Promise.all([p.waitForEvent('download'),pop(1).locator('.sb').nth(1).click()]);ok('speichert die richtige PDF, Menü zu',d.suggestedFilename()==='K-2.pdf'&&await cnt()===0,d.suggestedFilename())}
 await away();await dots(0).hover();{const[q]=await Promise.all([c.waitForEvent('page'),pop(0).locator('a').click()]);await q.close().catch(()=>{});ok('Ansehen öffnet neuen Tab, Menü zu',await cnt()===0,'')}
 // Tastatur
 await away();await dots(2).focus();ok('Fokus allein öffnet nicht',await cnt()===0,'');await p.keyboard.press('Enter');ok('Enter: offen, erster Eintrag',await focus()==='PDF für K-3 ansehen',await focus());
 await p.keyboard.press('ArrowDown');ok('Pfeil runter',await focus()==='PDF für K-3 speichern',await focus());await p.keyboard.press('ArrowUp');await p.keyboard.press('ArrowUp');ok('Pfeil hoch läuft um',await focus()==='Vermerk hinzufügen für K-3',await focus());
 await p.keyboard.press('Escape');ok('Escape: zu, Fokus auf dem Knopf',await cnt()===0&&await focus()==='Aktionen für K-3',await focus());
 await p.keyboard.press('ArrowUp');await p.keyboard.press('Enter');ok('Vermerk per Tastatur: Textfeld hat den Fokus',await cnt()===0&&await p.evaluate(()=>document.activeElement.tagName)==='TEXTAREA','');
 await p.keyboard.type('Teillieferung');await p.click('#tb .memo .sb.on');ok('danach Fokus auf dem Knopf, Vermerk sichtbar',await focus()==='Aktionen für K-3'&&/Teillieferung/.test(await row(2).locator('.nt').textContent()),await focus());
 await away();await dots(2).hover();ok('jetzt: Vermerk ändern, blau',/\bon\b/.test(await pop(2).locator('.sb').nth(2).getAttribute('class'))&&await pop(2).locator('.sb').nth(2).textContent()==='Vermerk ändern','');await p.waitForTimeout(300);await shot('vermerk');await away();await p.waitForTimeout(350);
 await dots(3).focus();await p.keyboard.press('Enter');for(let i=0;i<3;i++)await p.keyboard.press('Tab');ok('Tab hinaus schließt',await cnt()===0,await focus());
 // Lage: letzte Zeile, Rollen
 const drin=(p,l)=>l.evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&[...e.querySelectorAll('.sb')].every(k=>{const q=k.getBoundingClientRect();return k.contains(document.elementFromPoint(q.left+q.width/2,q.top+q.height/2))})});
 await p.evaluate(()=>scrollTo(0,1e6));await dots(11).click();await p.waitForTimeout(300);ok('letzte Zeile: ganz sichtbar und anklickbar',await drin(p,pop(11)),'');await shot('letzte');
 {const d=async()=>(await pop(11).boundingBox()).y-(await row(11).locator('.menu').boundingBox()).y;await p.mouse.move(700,20);await p.setViewportSize({width:1366,height:1000});await p.evaluate(()=>scrollBy(0,-60));await p.waitForTimeout(150);ok('Menü rollt mit',await cnt()===1&&Math.abs(await d()+8)<2,await d());await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(150)}
 await p.setInputFiles('#file',[]).catch(()=>{});await dots(0).click();await p.click('#edit');await p.click('#go');await p.waitForSelector('#result:not([hidden])');ok('neu erstellt: Menü zu',await cnt()===0,'');await c.close();
 // Touch, schmal
 if(n!=='firefox'){const{c,p}=await start({viewport:{width:390,height:800},hasTouch:true,isMobile:true}),d=p.locator('#tb .dots').first(),o=p.locator('#tb .pop').first();await d.tap();await p.waitForTimeout(300);ok('Touch: Tippen öffnet, ganz sichtbar',await o.isVisible()&&await drin(p,o),await o.boundingBox());await p.screenshot({path:`o28/${n}_mobil.png`});
  ok('mobil ohne Überlauf',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'');await d.tap();ok('Touch: zweites Tippen schließt',!await o.isVisible(),'');await c.close()}
 ok('keine Fehler',!er.length,er);await b.close();srv.close();console.log('FEHLER',bad);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
