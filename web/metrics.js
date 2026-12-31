const MotionStats=(()=>{
  function median(samples){
    if(!samples.length || !samples.every(Number.isFinite)) throw Error('Invalid samples');
    const a=[...samples].sort((x,y)=>x-y), i=Math.floor(a.length/2);
    return a.length%2 ? a[i] : (a[i-1]+a[i])/2;
  }
  function windowStats(intervals){
    if(!intervals.length || !intervals.every(v=>v>0 && Number.isFinite(v))) throw Error('Invalid interval');
    const a=[...intervals].sort((x,y)=>x-y);
    return {count:a.length,medianMs:median(a),p95Ms:a[Math.ceil(.95*a.length)-1],
      over33:a.filter(x=>x>33.4).length};
  }
  const order='ABBAABBA';
  function summary(windows){
    if(windows.map(w=>w.side).join('')!==order) throw Error('Incomplete sequence');
    const side=s=>median(windows.filter(w=>w.side===s).map(w=>windowStats(w.intervals).p95Ms));
    const a=side('A'), b=side('B');
    return {aMs:a,bMs:b,deltaMs:b-a};
  }
  return {order,median,windowStats,summary};
})();
if(typeof module!=='undefined') module.exports=MotionStats;
