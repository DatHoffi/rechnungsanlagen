const fs=require('fs'),u='https://smartattach-zaehler.zaehler.workers.dev/';
const n=f=>fs.readFileSync(f,'utf8').split(u).join('').replace(/connect-src [^;]*;/,'').replace(/<p class="privacy">[^<]*<\/p>/,'').replace(/(['"])'none'\1/g,'$1$1');
const x=n('v22.html'),y=n('v22test.html');
if(x===y)console.log('nur Zaehler verschieden');else{let i=0;while(x[i]===y[i])i++;console.log(x.length,y.length,'\nA',x.slice(i-90,i+90),'\nB',y.slice(i-90,i+90))}

