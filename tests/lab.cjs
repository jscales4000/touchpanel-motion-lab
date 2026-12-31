const test=require('node:test');
const assert=require('node:assert/strict');
const stats=require('../web/metrics.js');
const control=require('../web/control.js');
test('median handles even samples and leaves time order alone',()=>{
  const values=[3,7,2,1];
  assert.equal(stats.median(values),2.5);
  assert.deepEqual(values,[3,7,2,1]);
  assert.throws(()=>stats.median([]));
});
test('p95 uses nearest rank and counts missed intervals',()=>{
  assert.deepEqual(stats.windowStats([...Array(19).fill(16),90]),{count:20,medianMs:16,p95Ms:16,over33:1});
  for(const x of [0,-1,NaN,Infinity]) assert.throws(()=>stats.windowStats([x]));
});
test('p95s are aggregated by window, not pooled across trials',()=>{
  const windows=[...'ABBAABBA'].map((side,i)=>({side,intervals:Array(i===0?800:50).fill(i===0?3:side==='A'?20:30)}));
  assert.deepEqual(stats.summary(windows),{aMs:20,bMs:30,deltaMs:10});
  assert.throws(()=>stats.summary(windows.slice(1)));
  const reordered=windows.slice();
  [reordered[0],reordered[1]]=[reordered[1],reordered[0]];
  assert.throws(()=>stats.summary(reordered));
});
test('an old acknowledgement cannot overwrite newer equipment feedback',()=>{
  let current,pending;
  const replies=[];
  const c=control((v,p)=>{current=v;pending=p;},(v,ack)=>replies.push(()=>ack(v)));
  c.request({level:30});
  c.request({tone:2});
  assert.equal(current.level,75);
  assert.equal(pending.level,30);
  replies[1]();replies[0]();
  assert.deepEqual(current,{on:true,level:30,tone:2});
  assert.equal(pending,null);
});
test('malformed or disconnected feedback preserves last confirmed settings',()=>{
  let current,respond;
  const c=control(v=>current=v,(_,ack)=>respond=ack);
  c.request({on:false});respond({on:false,level:250,tone:0});
  assert.equal(current.on,true);
  c.request({on:false});c.cancel('Disconnected');respond({on:false,level:6,tone:0});
  assert.equal(current.on,true);
});
test('timeout rejects even a valid late reply',async()=>{
  let current,pending,late;
  const c=control((v,p)=>{current=v;pending=p;},(v,ack)=>late=()=>ack(v),5);
  c.request({on:false});
  await new Promise(resolve=>setTimeout(resolve,30));late();
  assert.equal(current.on,true);
  assert.equal(pending,null);
});
