// Deja en dist/ la web lista para publicar en cualquier alojamiento de ficheros con HTTPS.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {cpSync,readdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
rmSync('dist',{recursive:true,force:true});
cpSync('web','dist',{recursive:true});
execFileSync('npx',['tailwindcss','-i','web/app.css','-o','dist/app.css','--minify'],{stdio:['ignore','ignore','inherit']});
const h=createHash('sha256');
for(const f of readdirSync('dist').sort())h.update(f).update(readFileSync('dist/'+f));
writeFileSync('dist/sw.js',readFileSync('dist/sw.js','utf8').replace('__VERSION__',h.digest('hex').slice(0,10)));
