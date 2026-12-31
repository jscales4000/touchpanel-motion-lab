// Add a descriptor here to register another Canvas 2D experiment.
// Keep IDs public, generic and versioned. They are written into measurement exports.
const motionEffects = [{
  id:'orbit-v1',
  title:'Orbit field',
  variants:['Live gradients','Cached sprites'],
  description:'A builds each glow on every frame. B reuses the same glow as a sprite.',
  create(){
    const colors=['#94fff1','#97baff','#ffd5a3'];
    const sprites=new Map();
    function glow(ctx,color,r){
      const fill=ctx.createRadialGradient(r,r,0,r,r,r);
      fill.addColorStop(0,'#ffffff');
      fill.addColorStop(.19,color);
      fill.addColorStop(.34,color+'7d');
      fill.addColorStop(1,color+'00');
      ctx.fillStyle=fill;
      ctx.fillRect(0,0,2*r,2*r);
    }
    return {
      draw(ctx,side,t,n){
        ctx.translate(n/2,n/2);
        const r=Math.max(3,Math.round(n*.029));
        ctx.globalCompositeOperation='lighter';
        for(let i=0;i<108;i++){
          const layer=i%3;
          const color=colors[layer];
          const angle=i*2.39996+t*(.37+layer*.16);
          const distance=n*(.241+layer*.046+.037*Math.sin(5*angle-2*t+layer)+.009*Math.cos(i*7));
          const x=Math.round(distance*Math.cos(angle))-r;
          const y=Math.round(distance*Math.sin(angle))-r;
          if(side==='A'){
            ctx.save();ctx.translate(x,y);glow(ctx,color,r);ctx.restore();
          }else{
            let tile=sprites.get(color);
            if(!tile || tile.width!==r*2){
              tile=document.createElement('canvas');
              tile.width=tile.height=r*2;
              glow(tile.getContext('2d'),color,r);
              sprites.set(color,tile);
            }
            ctx.drawImage(tile,x,y);
          }
        }
      },
      dispose(){sprites.clear();}
    };
  }
}];
