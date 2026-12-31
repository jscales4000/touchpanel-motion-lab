const Zip=require('adm-zip');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const {inputs}=require('./sources.cjs');
const project=process.argv[3]==='--project'?process.argv[4]:undefined;
const name=project||'MotionLab';
assert.match(name,/^[a-z][a-z0-9]{0,31}$/i);
const outer=new Zip(process.argv[2]);
assert.deepEqual(outer.getEntries().map(e=>e.entryName).sort(),[name+'.ch5',name+'_manifest.json']);
const manifest=JSON.parse(outer.readAsText(name+'_manifest.json'));
assert.deepEqual(Object.keys(manifest).sort(),['modifiedtime','projectname','sha-256']);
const inner=outer.readFile(name+'.ch5');
assert.equal(manifest.projectname,name+'.ch5');
assert.equal(manifest['sha-256'],createHash('sha256').update(inner).digest('hex'));
const archive=new Zip(inner),expected=inputs(project);
const entries=archive.getEntries().filter(e=>!e.isDirectory);
assert.deepEqual(entries.map(e=>e.entryName).sort(),[...expected.keys()].sort());
for(const e of entries) assert.ok(e.getData().equals(expected.get(e.entryName)),e.entryName+' differs from the expected build');
console.log('Verified nested CH5 archive, inner SHA-256 and all',entries.length,'files.');
if(process.argv.includes('--browser')){
  const fs=require('node:fs'),path=require('node:path');
  const tmp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'motion-lab-test-'));
  try{
    for(const file of entries){
      const target=path.join(tmp,file.entryName);
      fs.mkdirSync(path.dirname(target),{recursive:true});
      fs.writeFileSync(target,file.getData());
    }
    require('node:child_process').execFileSync(process.execPath,['tests/browser.cjs','--panel',tmp],{stdio:'inherit'});
  }finally{
    if(fs.realpathSync(tmp)===tmp && path.basename(tmp).startsWith('motion-lab-test-'))
      fs.rmSync(tmp,{recursive:true,force:true});
  }
}
