// Read only the controlled measurement fields. Never echo file or device metadata.
const fs=require('node:fs');
const stats=require('../web/metrics.js');
function read(file,protocol){
  const r=JSON.parse(fs.readFileSync(file,'utf8'));
  if(r.schema===1) r.effect='glass';
  if(![1,2].includes(r.schema) || typeof r.effect!=='string' || !/^[a-z][a-z0-9-]{0,39}$/.test(r.effect) ||
      r.protocol!==protocol || !Number.isInteger(r.pixels) || r.pixels<=0 ||
      ![1,.75,.5].includes(r.scale) || typeof r.marker!=='boolean' || r.warmupMs!==1000 ||
      ![5000,15000].includes(r.sampleMs) || !Array.isArray(r.windows) || r.windows.length!==8)
    throw Error('Invalid report or wrong order. Expected A/A, then A/B.');
  for(const w of r.windows){
    if(!['A','B'].includes(w.side)||!Array.isArray(w.intervals)||w.intervals.length<10 ||
       w.intervals.reduce((n,x)=>n+x,0)<r.sampleMs-.01) throw Error('Incomplete window');
    stats.windowStats(w.intervals);
  }
  return {r,s:stats.summary(r.windows)};
}
function compare(first,second){
  const aa=read(first,'aa'), ab=read(second,'ab');
  for(const key of ['effect','pixels','scale','marker','sampleMs','warmupMs'])
    if(aa.r[key]!==ab.r[key]) throw Error('Settings differ. Repeat at matching settings.');
  const noise=aa.r.windows.map(w=>stats.windowStats(w.intervals).p95Ms);
  const spread=Math.max(...noise)-Math.min(...noise);
  const rounded=s=>Object.fromEntries(Object.entries(s).map(([k,v])=>[k,v.toFixed(2)]));
  console.table({'A/A':rounded(aa.s),'A/B':rounded(ab.s)});
  console.log('A/A p95 range (ms)',spread.toFixed(2));
  console.log(Math.abs(ab.s.deltaMs)<=spread?'No separation beyond observed A/A spread.':
    'Difference exceeds this noise screen. Repeat independently and check image quality.');
  console.log('Positive delta means B had longer scheduling intervals. This is a descriptive screen only.');
}
try{
  if(process.argv.length!==4) throw Error('Usage: node tools/compare.cjs baseline.json comparison.json');
  compare(...process.argv.slice(2));
}catch(e){
  console.error(e.code?'Could not read report.':e instanceof SyntaxError?'Invalid JSON.':e.message);
  process.exitCode=1;
}
