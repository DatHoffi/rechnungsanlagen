const fs=require('fs'),sub=require('subset-font'),es=require('esbuild');
(async()=>{
 let t='';for(const[a,b]of[[0x20,0x7e],[0xa0,0x24f],[0x370,0x3ff],[0x400,0x45f],[0x2010,0x2044],[0x20ac,0x20ac],[0x2122,0x2122],[0x2190,0x2193],[0x2200,0x2265]])for(let i=a;i<=b;i++)t+=String.fromCodePoint(i);
 const F='node_modules/@expo-google-fonts/arimo/';
 for(const[i,o]of[['400Regular/Arimo_400Regular.ttf','arimo-r.ttf'],['700Bold/Arimo_700Bold.ttf','arimo-b.ttf']]){const x=await sub(fs.readFileSync(F+i),t,{targetFormat:'truetype'});fs.writeFileSync(o,x);console.log(o,x.length)}
 fs.writeFileSync('empty.js','module.exports={}');const E=require('path').resolve('empty.js');
 const r=await es.build({entryPoints:['ui4.js'],metafile:true,bundle:true,minify:true,format:'iife',write:false,charset:'utf8',target:['chrome80','edge80','firefox78','safari13'],supported:{destructuring:true},loader:{'.ttf':'base64','.png':'dataurl'},define:{__VIDEOS__:fs.readFileSync('videos.json','utf8'),__TEAM__:JSON.stringify(process.env.TEAM||'')},alias:{html2canvas:E,canvg:E,dompurify:E}});
 fs.writeFileSync('pkgs.json',JSON.stringify([...new Set(Object.keys(r.metafile.inputs).map(x=>(/.*node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(x)||[])[1]).filter(Boolean))]));
 const js=r.outputFiles[0].text.replace(/https:\/\/cdnjs[^"'`]*/g,'').replace(/<\/script/gi,'<\\/script');
 const font=fs.readFileSync('node_modules/@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2').toString('base64');
 const h=fs.readFileSync('page4.html','utf8').replace(/^\uFEFF/,'').replace('%%FONT%%',()=>font).replace('%%LOGO%%',()=>fs.readFileSync('sa2.png').toString('base64')).replace('%%CONN%%',()=>process.env.TEAM||"'none'").replace('%%PRIV%%',()=>process.env.TEAM?'Übertragen wird nur, wie viele Anhänge du gespeichert hast, für den kleinen Zähler unten.':'Es wird nichts ins Internet übertragen.').replace('%%LW%%',()=>Math.round(172*fs.readFileSync('sa2.png').readUInt32BE(16)/fs.readFileSync('sa2.png').readUInt32BE(20))).split('https://dis-smartattach.github.io/').join(process.env.BASE==null?'https://dis-smartattach.github.io/':process.env.BASE).replace('%%JS%%',()=>js);
 fs.writeFileSync(process.argv[2],h);console.log(h.length,'lookbehind',/\(\?<[=!]/.test(js),'cdn',/cdnjs/.test(js),'newFunction',/new Function\(|\beval\(/.test(js));
})().catch(e=>{console.error(e);process.exit(1)});
