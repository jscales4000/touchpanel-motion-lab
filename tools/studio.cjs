// Bundle only our standalone demo. The source component stays usable in other React hosts.
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const result=require('esbuild').buildSync({
  absWorkingDir:root,entryPoints:['studio/entry.tsx'],outfile:'web/studio.js',write:false,
  bundle:true,format:'iife',platform:'browser',jsx:'automatic',minify:true,legalComments:'inline',
  sourcemap:false,target:'chrome99',define:{'process.env.NODE_ENV':'"production"'}
});
const notices=['react','react-dom','scheduler'].map(name=>
  name+'\n'+fs.readFileSync(path.join(root,'node_modules',name,'LICENSE'),'utf8')).join('\n');
for(const f of result.outputFiles){
  const content=(f.path.endsWith('.js')?'/*!\n'+notices+'*/\n':'')+f.text;
  const data=content.replace(/\r\n/g,'\n');
  if(process.argv.includes('--check')){
    if(fs.readFileSync(f.path,'utf8').replace(/\r\n/g,'\n')!==data)throw Error('Rebuild with npm run studio');
  } else fs.writeFileSync(f.path,data);
}
