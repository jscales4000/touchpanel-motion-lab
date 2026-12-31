// Optional browser checks. Supply playwright-core and an installed Chrome.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const url=pathToFileURL(path.resolve(__dirname,'../web/index.html')).href;
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const p=await browser.newPage({viewport:{width:1280,height:800}});
    const errors=[], requests=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(!r.url().startsWith('file:')) requests.push(r.url());});
    await p.goto(url);
    const text=id=>p.locator('#'+id).innerText();
    assert.equal(await text('engine'),'WebGL 2');
    // Read back two frozen frames in one task. No readbacks in timed trials.
    const parity=await p.evaluate(()=>{
      const c=document.createElement('canvas');c.width=c.height=424;
      const r=createGlass(c), g=c.getContext('webgl2');
      function pixels(mode,t){
        const a=new Uint8Array(c.width*c.height*4);
        r.draw(mode,t,.75,[.14,.85,.87]);
        g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,a);
        return a;
      }
      const checks=[];
      for(const t of [0,1.5,3.6]){
        const a=pixels(0,t),b=pixels(1,t);
        let diff=0,lit=0;
        for(let i=0;i<a.length;i+=4){
          if(a[i+1]>80) lit++;
          if(Math.max(...[0,1,2].map(k=>Math.abs(a[i+k]-b[i+k])))>8) diff++;
        }
        checks.push({lit,changed:diff,total:a.length/4});
      }
      r.dispose();
      return checks;
    });
    console.table(parity);
    for(const c of parity){assert.ok(c.lit>10000);assert.ok(c.changed/c.total<.005);}
    await p.click('#power');
    await p.waitForFunction(()=>document.querySelector('#state').textContent==='Lights off');
    await p.selectOption('#link','Offline');
    await p.click('#power');
    await p.waitForFunction(()=>document.querySelector('#message').textContent.startsWith('No response'));
    assert.equal(await text('state'),'Lights off');
    await p.selectOption('#link','Online');
    await p.click('#tone button:last-child');
    await p.waitForFunction(()=>document.querySelector('#state').textContent==='Lights on');
    await p.click('#lab');
    await p.selectOption('#method','Ray march');
    await p.selectOption('#scale','0.5');
    assert.equal(await text('size'),'212 × 212');
    await p.check('#marker');
    await p.click('#run');
    await p.waitForTimeout(1300);
    assert.equal(await text('run'),'Cancel test');
    await p.click('#run');
    assert.ok(await p.isHidden('#save'));
    await p.click('#run');
    await p.setViewportSize({width:1024,height:768});
    await p.waitForFunction(()=>document.querySelector('#progress').hidden);
    await p.evaluate(()=>{
      const g=document.querySelector('canvas').getContext('webgl2');
      window.lose=g.getExtension('WEBGL_lose_context');window.lose.loseContext();
    });
    await p.waitForFunction(()=>document.querySelector('#run').disabled);
    await p.waitForTimeout(300);
    await p.evaluate(()=>window.lose.restoreContext());
    await p.waitForFunction(()=>!document.querySelector('#run').disabled);
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.click('#room');
    for(const [width,height] of [[1280,800],[1024,600],[390,844],[320,640]]){
      await p.setViewportSize({width,height});
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    await p.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=()=>null;});
    await p.reload();
    assert.equal(await text('engine'),'CSS fallback');
    await p.click('#power');
    await p.waitForFunction(()=>document.querySelector('#state').textContent==='Lights off');
    assert.deepEqual(errors,[]);
    assert.deepEqual(requests,[]);
    console.log('Browser checks passed');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
