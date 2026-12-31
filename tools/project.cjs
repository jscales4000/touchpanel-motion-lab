// Build a named zero-join panel without modifying the reference gallery.
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {inputs,read}=require('./sources.cjs');
const [action,name]=process.argv.slice(2);
if(!['new','build'].includes(action)||!name||!/^[A-Za-z][A-Za-z0-9]{0,31}$/.test(name)||
   /^(MotionLab|CON|PRN|AUX|NUL|COM[0-9]|LPT[0-9])$/i.test(name))
  throw Error('Choose a unique name with 1–32 letters and digits starting with a letter.');
const dir=path.join('projects',name);
if(!fs.existsSync('projects')) fs.mkdirSync('projects');
if(!fs.lstatSync('projects').isDirectory()) throw Error('Expected local projects directory');
if(action==='new'){
  fs.mkdirSync(dir); // intentionally fails if the project already exists
  for(const file of ['index.html','room.js','room.css','control.js']){
    const source=read((file==='control.js'?'web/':'starter/')+file).toString();
    fs.writeFileSync(path.join(dir,file),source.replaceAll('{{NAME}}',name),{flag:'wx'});
  }
  console.log('Open '+dir+'/index.html, then run npm run panel -- '+name);
}else{
  if(!fs.lstatSync(dir).isDirectory()) throw Error('Expected a project directory.');
  for(const file of ['index.html','room.js','room.css','control.js']){
    if(!fs.lstatSync(path.join(dir,file)).isFile()) throw Error('Expected local source files.');
    if(/publishEvent|subscribeState|sendEventOn|receiveState|WebSocket|XMLHttpRequest|sendBeacon|fetch\s*\(|https?:\/\//i.test(read(dir+'/'+file).toString()))
      throw Error('This starter only builds offline projects without joins.');
  }
  const files=inputs(name);
  const html=files.get('index.html').toString();
  if(!html.includes('ch5-components.js')||!html.includes('cr-com-lib.js')) throw Error('Missing runtime scripts.');
  for(const ref of html.matchAll(/(?:src|href)=["']([^"']+)["']/g)){
    if(!files.has(ref[1].replace(/^\.\//,'')))throw Error('Unlisted asset '+ref[1]);
  }
  const stage=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'panel-build-'));
  try{
    for(const [key,data] of files){
      const target=path.join(stage,key);
      fs.mkdirSync(path.dirname(target),{recursive:true});
      fs.writeFileSync(target,data);
    }
    const cli=path.resolve('node_modules/@crestron/ch5-utilities-cli/build/index.js');
    execFileSync(process.execPath,[cli,'archive','-p',name,'-d',stage,'-o','output'],{stdio:'inherit'});
    execFileSync(process.execPath,['tools/check-archive.cjs','output/'+name+'.ch5z','--project',name],{stdio:'inherit'});
  }finally{
    if(fs.realpathSync(stage)===stage && path.basename(stage).startsWith('panel-build-'))
      fs.rmSync(stage,{recursive:true,force:true});
  }
}
