/** Finite, sampled 170/20 damped spring. Browser interpolates; no application RAF. */
export function springEase(duration=.9){
 const omega=Math.sqrt(170),zeta=20/(2*omega),wd=omega*Math.sqrt(1-zeta*zeta);
 const values=Array.from({length:61},(_,i)=>{
  if(i===60)return '1';
  const t=i/60*duration;
  return (1-Math.exp(-zeta*omega*t)*(Math.cos(wd*t)+zeta*omega/wd*Math.sin(wd*t))).toFixed(4);
 });
 return `linear(${values.join(',')})`;
}
export const roomSpring=springEase();
