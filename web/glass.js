/* An orthographic camera looks down -Z at a solid glass sphere. Both programs
   use the same exit intersection, lighting, material and drawing buffer. */
function createGlass(canvas) {
  const gl = canvas.getContext('webgl2', {alpha:true, antialias:false, depth:false, stencil:false, premultipliedAlpha:false});
  if (!gl) throw Error('WebGL 2 unavailable');
  const vertex = `#version 300 es
  void main(){
    vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(p*2.-1.,0.,1.);
  }`;
  const fragment = `precision highp float;
  out vec4 color;
  uniform float size, time, power, code;
  uniform vec3 tint;
  const float R=.64;
  const float PI=3.14159265;
  float entry(vec3 o,vec3 d) {
  #ifdef MARCH
    float t=0.;
    for(int k=0;k<80;k++){
      float dist=length(o+d*t)-R;
      if(dist<.00002) return t;
      t+=dist;
      if(t>3.) break;
    }
    return -1.;
  #else
    float b=dot(o,d);
    float disc=b*b-dot(o,o)+R*R;
    return disc>=0.? -b-sqrt(disc) : -1.;
  #endif
  }
  float stripe(float x,float halfWidth,float softness) {
    return 1.-smoothstep(halfWidth,halfWidth+softness,abs(x));
  }
  vec3 studio(vec3 v) {
    float s=sin(time)*.24;
    vec3 c=vec3(.038,.065,.11)+vec3(.06,.12,.16)*max(v.y,0.);
    c+=vec3(.64,.86,1.)*pow(max(0.,dot(v,normalize(vec3(-.65+s,.85,.23)))),9.);
    c+=vec3(.84,.94,1.)*stripe(v.x+.45*v.y+.34-s,.055,.035)*smoothstep(.24,.72,v.y);
    c+=vec3(1.,.63,.39)*pow(max(0.,dot(v,normalize(vec3(.9,-.37+s,-.35)))),25.);
    c+=vec3(.52,.93,1.)*stripe(v.y+.68,.03,.018)*smoothstep(.30,.85,-v.x);
    return c;
  }
  vec3 plate(vec2 q){
    float d=length(q);
    vec3 base=vec3(.043,.089,.15)+vec3(.05,.09,.14)*(q.y+.5);
    float band=stripe(d-.35,.008,.009)+.42*stripe(d-.30,.002,.005);
    float grid=max(stripe(fract(q.x*11.+.5)-.5,.012,.018),stripe(fract(q.y*11.+.5)-.5,.012,.018));
    return base+vec3(.04,.06,.075)*grid + tint*power*(.2+.65*band+.56*exp(-7.*d*d));
  }
  vec3 lens(vec3 o,vec3 d,float t){
    vec3 p=o+t*d;
    vec3 n=normalize(p);
    vec3 reflected=reflect(d,n);
    vec3 inside=refract(d,n,1./1.48);
    float thickness=-2.*dot(p,inside);
    vec3 back=p+inside*thickness;
    vec3 transmitted=refract(inside,-normalize(back),1.48);
    vec2 uv=back.xy+transmitted.xy*((-.83-back.z)/min(-.01,transmitted.z));
    vec3 through=plate(uv)*exp(-vec3(.94,.36,.24)*thickness);
    float F=.038+.962*pow(1.-clamp(dot(-d,n),0.,1.),5.);
    vec3 light=studio(reflected);
    vec3 c=mix(through,light,F)+light*.54;
    c+=tint*(.12+.86*power)*pow(1.-n.z,1.6);
    c+=vec3(.65,.92,1.)*.48*stripe(n.y+.22*n.x-.62,.002,.018)*smoothstep(.1,.8,-n.x);
    return c;
  }
  void main(){
    vec2 p=gl_FragCoord.xy/size*2.-1.;
    if(code>=0. && p.y>.83 && p.y<.93 && abs(p.x)<.45){
      int i=int((p.x+.45)*10.);
      float v=(i==0 || (int(code)&(1<<(8-i)))!=0) ? 1. : .015;
      color=vec4(vec3(v),1.);return;
    }
    float r=length(p);
    if(r>1.){color=vec4(0.);return;}
    float a=atan(p.y,p.x);
    float shine=.5+.5*cos(a-2.24);
    vec3 c=vec3(.068,.093,.132);
    c+=tint*(.035+.27*power)*exp(-12.*abs(r-.64));
    c*=1.-.75*exp(-13.*abs(length(p+vec2(0.,.044))-.71));
    float alpha=1.-smoothstep(.74,1.,r);
    float tick=1.-smoothstep(.065,.19,abs(sin(60.*a)));
    c+=vec3(.4,.55,.63)*tick*stripe(r-.795,.012+.012*step(.97,cos(12.*a)),.005);
    c+=vec3(.19,.26,.32)*stripe(r-.762,.001,.003);
    if(r<.727){
      float lathe=.04*cos(r*795.);
      float g=pow(abs(cos(a-2.15)),7.);
      c=(vec3(.19,.25,.31)+vec3(.54,.6,.68)*g+lathe)*(.38+.58*smoothstep(.66,.718,r));
      c+=vec3(.47,.64,.75)*stripe(r-.722,.001,.004)*shine;
      if(r<.681)c=vec3(.016,.025,.045)+tint*(.08+power*.75)*stripe(r-.66,.003,.009);
    }
    vec3 o=vec3(p,2.);
    vec3 d=vec3(0.,0.,-1.);
    if(r<.65){
      float t=entry(o,d);
      if(t>0.) c=lens(o,d,t);
    }
    color=vec4(clamp(c,0.,1.),alpha);
  }`;
  function shader(type,src){
    const s=gl.createShader(type);
    gl.shaderSource(s,src);
    gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    return s;
  }
  function build(march){
    const program=gl.createProgram();
    for(const s of [shader(gl.VERTEX_SHADER,vertex),shader(gl.FRAGMENT_SHADER,
      '#version 300 es\n'+(march?'#define MARCH\n':'')+fragment)]){
      gl.attachShader(program,s);
      gl.deleteShader(s);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    const u={};
    for(const name of ['size','power','time','tint','code']) u[name]=gl.getUniformLocation(program,name);
    return {program,u};
  }
  const programs=[build(false),build(true)];
  gl.disable(gl.DITHER);
  return {
    draw(index,seconds,light,tint,code=-1){
      const {program,u}=programs[index];
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.useProgram(program);
      gl.uniform1f(u.size,canvas.width);
      gl.uniform1f(u.time,seconds);
      gl.uniform1f(u.power,light);
      gl.uniform3fv(u.tint,tint);
      gl.uniform1f(u.code,code);
      gl.drawArrays(gl.TRIANGLES,0,3);
    },
    dispose(){for(const p of programs) gl.deleteProgram(p.program);}
  };
}
