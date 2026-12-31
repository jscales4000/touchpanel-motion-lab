const assert=require('node:assert/strict');
const {read,inputs,webFiles}=require('./sources.cjs');
const source=webFiles.map(name=>read('web/'+name)).join('\n')+read('panel/ch5-components.js');
if(process.argv.includes('--signals')){
  const seed=JSON.parse(read('contracts/MotionLab.cce'));
  assert.equal(seed.name,'MotionLab');
  assert.equal(seed.subContracts.length,0);
  assert.equal(seed.components.length,1);
  assert.ok(seed.components.every(c=>!c.feedbacks.length && !c.commands.length));
  assert.doesNotMatch(source,/publishEvent|subscribeState|sendEventOn|receiveState|WebXPanel/i);
  console.log('Zero equipment bindings. Contract seed excluded.');
}else{
  const files=inputs();
  assert.equal(files.get('appui/manifest').toString().trim(),'apptype:ch5');
  assert.doesNotMatch(source,/https?:\/\/|crossorigin|navigator\.mediaDevices|\bfetch\s*\(|new WebSocket/i);
  assert.match(source,/-webkit-tap-highlight-color[:]\s*transparent/);
  for(const name of ['index.html','studio.html']){
    const html=files.get(name).toString();
    assert.ok(html.indexOf('cr-com-lib.js')>=0 && html.indexOf('cr-com-lib.js')<html.indexOf('ch5-components.js'));
    for(const tag of html.matchAll(/(?:src|href)="([^"]+)"/g))
      assert.ok(files.has(tag[1].replace(/^\.\//,'')),tag[1]);
  }
  console.log('CH5 layout, runtime and offline references verified.');
}
