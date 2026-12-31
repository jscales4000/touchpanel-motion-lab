'use strict';
const $=id=>document.getElementById(id);
const canvas=$('glass'), stage=$('stage');
const tones=[[1,.52,.18],[.14,.85,.87],[1,.32,.6]];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let renderer, bench=false, active=null, result=null, visible=true, raf=0;
let light=.75, target=.75, last=0, animationStart=0, frame=0;
let feedback, desired;
function preview(){
  if(!renderer) return;
  $('material').textContent=bench && $('method').selectedIndex?'Ray-marched glass':'Analytical glass';
  $('size').textContent=canvas.width+' × '+canvas.height;
}
function size(){
  if($('glassPage').hidden) return;
  const pixels=Math.max(1,Math.round(stage.getBoundingClientRect().width*(bench?Number($('scale').value):1)));
  if(canvas.width!==pixels || canvas.height!==pixels){
    if(active) stop('Size changed. Repeat the test.');
    canvas.width=canvas.height=pixels;
  }
  preview();
  wake();
}
function wake(){
  if(!raf && renderer && visible && !document.hidden && !$('glassPage').hidden) raf=requestAnimationFrame(paint);
}
function paint(now){
  raf=0;
  if(!renderer || !visible || document.hidden) return;
  if(active){sample(now);return;}
  if(!animationStart) animationStart=now;
  const elapsed=now-animationStart;
  const moving= !reduced.matches && (elapsed<2200 || (bench && $('marker').checked));
  const dt=Math.min(100,Math.max(0,now-last));
  last=now;
  light=reduced.matches?target:light+(target-light)*(1-Math.exp(-dt/85));
  if(Math.abs(target-light)<.002) light=target;
  renderer.draw(bench?$('method').selectedIndex:0,reduced.matches?0:Math.min(elapsed,2200)*.001,
    light,tones[feedback.tone],bench && $('marker').checked ? frame++%256 : -1);
  if(moving || light!==target) wake();
}
function animate(){animationStart=0;wake();}
function connect(){
  try{
    renderer=createGlass(canvas);
    stage.classList.remove('fallback');
    $('engine').textContent='WebGL 2';
    $('run').disabled=false;
    $('status').textContent='A uses direct intersections. B marches rays. Both render the same moving light.';
    size();
  } catch(e){
    console.warn(e.message);
    unavailable();
  }
}
function unavailable(){
  renderer=null;
  stop('WebGL 2 unavailable. The room control still works in CSS.');
  stage.classList.add('fallback');
  $('material').textContent='CSS fallback';
  $('engine').textContent='CSS fallback';
  $('size').textContent='';
  $('run').disabled=true;
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();unavailable();});
canvas.addEventListener('webglcontextrestored',connect);
function describe(){
  $('power').setAttribute('aria-pressed',String(feedback.on));
  $('state').textContent=feedback.on?'Lights on':'Lights off';
  $('hint').textContent=desired?'Waiting for feedback…':'Tap the glass to switch';
}
const controls=createControl((confirmed,pending,message)=>{
  feedback=confirmed;
  desired=pending;
  const shown=pending||confirmed;
  $('level').value=shown.level;
  $('percent').textContent=shown.level+'%';
  [...$('tone').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===confirmed.tone)));
  $('message').textContent=message;
  target=confirmed.on?confirmed.level/100:0;
  if(!active){describe();animate();}
},(request,reply)=>{
  const link=$('link').selectedIndex;
  if(link!==2) setTimeout(()=>reply(request),link===1?1500:150);
});
$('link').onchange=()=>controls.cancel(['Online. Ready for commands.','Slow link. Feedback takes 1.5 seconds.','Offline. Commands will time out.'][$('link').selectedIndex]);
$('power').onclick=()=>controls.request({on:!(desired||feedback).on});
$('level').oninput=()=>controls.request({level:Number($('level').value),on:true});
[...$('tone').children].forEach((b,i)=>b.onclick=()=>controls.request({tone:i,on:true}));
const meterStudy=createMeterStudy();
function page(isLab,meters=false){
  bench=isLab;
  $('room').setAttribute('aria-pressed',String(!bench && !meters));
  $('meters').setAttribute('aria-pressed',String(meters));
  $('glassPage').hidden=meters;
  $('meterPage').hidden=!meters;
  $('study').textContent=meters?'METERS / 02':'GLASS / 01';
  $('engine').textContent=meters?'Canvas 2D':renderer?'WebGL 2':'CSS fallback';
  meterStudy.show(meters);
  $('lab').setAttribute('aria-pressed',String(bench));
  $('controls').hidden=bench;
  $('bench').hidden=!bench;
  $('title').textContent=bench?'Glass benchmark':'Glass switch';
  $('kicker').textContent=bench?'03  /  PERFORMANCE':'01  /  MATERIAL STUDY';
  $('tag').textContent=bench?'Four windows per side':'Simulated feedback';
  $('footer').textContent=bench?'Intervals measure browser scheduling only':'Local simulation · No equipment connected';
  if(meters){
    cancelAnimationFrame(raf);raf=0;
    $('title').textContent='Level meters';
    $('kicker').textContent='02  /  AUDIO MOTION';
    $('tag').textContent='Tap a meter to enlarge';
    return;
  }
  size();animate();
}
$('meters').onclick=()=>page(false,true);
$('room').onclick=()=>page(false);
$('lab').onclick=$('open').onclick=()=>page(true);
for(const id of ['method','scale','marker','mode','length']){
  $(id).onchange=()=>{
    result=null;$('save').hidden=true;
    $('status').textContent=$('mode').value==='aa'?'Both sides use direct intersections to measure noise.':'A uses direct intersections. B marches rays. Both render the same moving light.';
    $('run').textContent=$('mode').value==='aa'?'Start noise check':'Start comparison';
    size();animate();
  };
}
function lock(on){
  for(const id of ['method','scale','marker','mode','length','room','lab','meters','power']) $(id).disabled=on;
  $('run').textContent=on?'Cancel test':$('mode').value==='aa'?'Start noise check':'Start comparison';
  $('progress').hidden=!on;
  $('save').hidden=on || !result;
}
function stop(reason){
  active=null;
  lock(false);
  $('status').textContent=reason;
  describe();preview();animate();
}
function start(){
  if(active){stop('Cancelled. Partial measurements discarded.');return;}
  if(!renderer || document.hidden) return;
  if(!visible || stage.getBoundingClientRect().top<0){
    stage.scrollIntoView({block:'center'});
    if(!visible){
      requestAnimationFrame(()=>{if(bench && visible && !active) start();});
      return;
    }
  }
  controls.cancel('Ready for commands.');
  result=null;
  const seconds=Number($('length').value);
  active={report:{schema:1,protocol:$('mode').value,scale:Number($('scale').value),pixels:canvas.width,
    marker:$('marker').checked,warmupMs:1000,sampleMs:seconds*1000,windows:[]},start:null};
  $('status').textContent='Keep the sample visible. The light moves automatically during each window.';
  $('progress').value=0;
  lock(true);wake();
}
function sample(now){
  const run=active, report=run.report, i=report.windows.length;
  const side=MotionStats.order[i];
  const index=report.protocol==='ab' && side==='B'?1:0;
  if(run.start===null){
    run.start=now;run.prev=null;run.intervals=[];
    $('progress').value=i;
    $('material').textContent=index?'Ray-marched glass':'Analytical glass';
    $('state').textContent='Window '+(i+1)+' of 8 · '+side;
    $('hint').textContent='1 s warm-up + '+(report.sampleMs/1000)+' s sampling';
  }
  const elapsed=now-run.start;
  if(elapsed>=report.warmupMs){
    if(run.prev===null) run.first=now;
    else if(now>run.prev) run.intervals.push(now-run.prev);
    run.prev=now;
    if(now-run.first>=report.sampleMs){
      if(run.intervals.length<10){stop('Too few samples. Try a longer window or lower pixel scale.');return;}
      report.windows.push({side,intervals:run.intervals,...MotionStats.windowStats(run.intervals)});
      run.start=null;
      if(report.windows.length===8){
        const s=MotionStats.summary(report.windows);
        result={...report,summary:s};
        stop('Median p95 interval · A '+s.aMs.toFixed(2)+' ms / B '+s.bMs.toFixed(2)+' ms. Lower is better. Check repeatability.');
        return;
      }
    }
  }
  renderer.draw(index,elapsed/1000,.68+.24*Math.sin(elapsed*.003),tones[1],report.marker?frame++%256:-1);
  wake();
}
$('run').onclick=start;
$('save').onclick=()=>{
  if(!result) return;
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));
  a.download='glass-'+result.protocol+'.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
function visibility(){
  if(!visible || document.hidden){
    cancelAnimationFrame(raf);raf=0;
    if(active) stop('Sample hidden. Partial measurements discarded.');
  }else animate();
}
document.addEventListener('visibilitychange',visibility);
new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;visibility();}).observe(stage);
new ResizeObserver(size).observe(stage);
window.addEventListener('resize',()=>{if(active) stop('Viewport changed. Repeat the test.');size();});
reduced.addEventListener('change',animate);
window.addEventListener('pagehide',()=>{
  if(active) stop('Navigation interrupted the test.');
  cancelAnimationFrame(raf);raf=0;renderer?.dispose();renderer=null;
});
window.addEventListener('pageshow',e=>{if(e.persisted) connect();});
connect();
