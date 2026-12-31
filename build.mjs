import {mkdirSync,writeFileSync,existsSync,readdirSync,lstatSync} from 'node:fs';
import {dirname,join} from 'node:path';
import source from './tools/sources.cjs';
const files=source.inputs();
if(existsSync('dist')){
  if(!lstatSync('dist').isDirectory()) throw Error('Expected dist directory');
  for(const entry of readdirSync('dist',{recursive:true})){
    const name=entry.replaceAll('\\','/');
    const stat=lstatSync(join('dist',entry));
    if((name==='appui' && stat.isDirectory()) || (files.has(name) && stat.isFile())) continue;
    throw Error('Unexpected dist entry. Build in a clean folder.');
  }
}
for(const [name,bytes] of files){
  const dest=join('dist',name);
  mkdirSync(dirname(dest),{recursive:true});
  writeFileSync(dest,bytes);
}
console.log('Prepared',files.size,'allowlisted panel files.');
