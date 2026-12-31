// The same simulated signal drives all four views. No microphone is opened.
function createMeterStudy(){
  const el=id=>document.getElementById(id);
  const grid=el('meterGrid');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let shown=false, inView=true, frozen=reduce.matches, muted=false, offline=false, solo=null;
  let raf=0, previous=null, seconds=0, peak=-60;
  function stop(){cancelAnimationFrame(raf);raf=0;previous=null;}
  const cards=['Ribbon','Ladder','Halo','Needle'].map((name,index)=>{
    const card=document.createElement('button');
    card.className='meterCard';
    card.setAttribute('aria-label',name+' level meter');
    card.setAttribute('aria-expanded','false');
    card.innerHTML='<span class="meterHead"><span>'+name+'</span><span class="reading"></span></span><canvas aria-hidden="true"></canvas>';
    grid.append(card);
    card.onclick=()=>enlarge(solo===index?null:index);
    return {card,style:name.toLowerCase(),canvas:card.querySelector('canvas'),label:card.querySelector('.reading')};
  });
  function enlarge(index){
    solo=index;
    grid.classList.toggle('single',solo!==null);
    cards.forEach(({card},i)=>{
      card.hidden=solo!==null && solo!==i;
      card.setAttribute('aria-expanded',String(solo===i));
    });
    el('allMeters').hidden=solo===null;
    resize();
  }
  function resize(){
    if(!shown || document.hidden) return;
    for(const c of cards){
      if(c.card.hidden) continue;
      if(!c.meter)c.meter=new MeterRenderer(c.canvas,c.style);
      else c.meter.resize();
    }
    draw();
  }
  function draw(){
    if(!shown || document.hidden) return;
    const t=seconds;
    const db=Math.min(-.1,-19+9*Math.sin(4*t)+5*Math.sin(10*t)+4*Math.cos(17*t)+3*Math.cos(23*t));
    peak=Math.max(peak,db);
    const status=offline?'disconnected':muted?'muted':'live';
    const text=offline?'No signal':muted?'Muted':Math.round(db)+' dBFS';
    for(const c of cards){
      if(c.card.hidden || !c.meter) continue;
      c.meter.draw({db,peak,clip:false,status});
      if(c.label.textContent!==text)c.label.textContent=text;
    }
  }
  function tick(now){
    raf=0;
    if(!shown || !inView || document.hidden || offline || muted || frozen) return;
    if(previous===null)previous=now;
    const delta=now-previous;
    if(delta>=32){
      const dt=Math.min(delta,200)/1000;
      seconds+=dt;peak-=dt*12;previous=now;draw();
    }
    raf=requestAnimationFrame(tick);
  }
  function sync(){
    stop();
    for(const [id,on,a,b] of [['mute',muted,'Unmute','Mute'],['freeze',frozen,'Resume','Freeze'],['disconnect',offline,'Reconnect','Disconnect']]){
      el(id).setAttribute('aria-pressed',String(on));
      el(id).textContent=on?a:b;
    }
    el('mute').disabled=offline;
    el('freeze').disabled=offline || muted;
    el('meterStatus').textContent='Simulated input · '+(offline?'No signal':muted?'Muted':frozen?'Paused':'Speech');
    if(!shown || document.hidden) return;
    resize();
    if(inView && !frozen && !muted && !offline)raf=requestAnimationFrame(tick);
  }
  el('allMeters').onclick=()=>enlarge(null);
  el('mute').onclick=()=>{muted=!muted;sync();};
  el('freeze').onclick=()=>{frozen=!frozen;sync();};
  el('disconnect').onclick=()=>{offline=!offline;sync();};
  reduce.addEventListener('change',()=>{frozen=reduce.matches;sync();});
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',sync);
  const observer=new ResizeObserver(resize);
  observer.observe(grid);
  new IntersectionObserver(entries=>{
    inView=entries[0].isIntersecting;
    if(shown) sync();
  }).observe(grid);
  return {show(value){
    shown=value;
    if(!value)for(const c of cards){c.meter?.destroy();c.meter=null;}
    sync();
  }};
}
