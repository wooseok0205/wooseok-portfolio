(()=>{
// The five 60 fps clips share one six-second timeline and one decoder.
// Only empty margins and the repeated final frame were removed.
let distances;
if('DecompressionStream' in window){
  fetch('/assets/hero72/contours.bin').then(res=>{
    if(!res.ok)throw Error(res.status);
    return new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }).then(buffer=>{
    if(buffer.byteLength===90*5*128*128)distances=new Uint8Array(buffer);
  }).catch(()=>{}); // The analytic profile also works offline.
}
const fragment=`
precision highp float;
varying vec2 uv;
uniform float p,aspect,returnPhase;
uniform vec4 lens;
uniform vec3 ripple;
uniform vec3 magnet;
// Pull the film along the local outward direction. The wide base and
// tapered tip share the same continuous coordinates as the original clip.
vec2 attract(vec2 point,vec2 center){
  if(magnet.z<=0.)return point;
  vec2 metric=vec2(aspect,1.);
  vec2 axis=(magnet.xy-center)*metric;
  float distanceToCenter=length(axis);
  axis/=max(distanceToCenter,.0001);
  // Only the magnetic field gains range. Preserve the near-field profile
  // until the V95 extension limit, then widen the falloff for distant cursors.
  const float magneticRange=1.05;
  float fieldScale=mix(1.,magneticRange,smoothstep(3.02,5.82,distanceToCenter/lens.w));
  vec2 local=(point-magnet.xy)*metric/(lens.w*fieldScale);
  float along=dot(local,axis);
  float across=dot(local,vec2(-axis.y,axis.x));
  // Extend the neck with cursor distance, keeping the root on this side.
  float radius=distanceToCenter/lens.w;
  float stretch=min(2.18,max(0.,radius-.84));
  float lengthToRoot=stretch+1.35;
  float width=1.80*mix(.225,1.04,smoothstep(.0,lengthToRoot,-along));
  float tip=exp(-1.35*across*across/(width*width));
  float pull=smoothstep(-lengthToRoot,-.10,along)*(1.-smoothstep(-.10,.36,along));
  float strength=smoothstep(.28,1.48,radius);
  float reach=mix(.97,stretch,smoothstep(1.81,2.25,radius));
  return point-axis/metric*(lens.w*reach*strength*tip*pull*magnet.z);
}
vec2 refractAt(vec2 point){
  vec2 metric=vec2(aspect,1.);
  // Extend reach independently of peak displacement and wave amplitude.
  const float reach=1.15;
  vec2 d=(point-lens.xy)*metric/reach;
  float r=length(d)/lens.w;
  float k=1.-smoothstep(.12,1.,r);
  vec2 offset=d*k*lens.z*(.825-1.32*smoothstep(.36,.85,r));
  if(ripple.z<1.){
    vec2 delta=(point-ripple.xy)*metric;
    float dist=length(delta);
    float t=ripple.z;
    float front=(dist/lens.w-reach*3.2*t*(1.35-.35*t))/.32;
    float wave=sin(front*3.6)*exp(-front*front*.52);
    offset+=delta/max(.001,dist)*lens.w*.36*wave*smoothstep(0.,.065,t)*(1.-t)*(1.-t);
  }
  return point-offset/metric;
}
uniform sampler2D film,fields;
uniform float phase,clockAngle;
vec2 turn(vec2 q,float deg){
  float r=radians(deg);
  return mat2(cos(r),sin(r),-sin(r),cos(r))*q;
}
vec3 clipAt(vec2 pos,vec4 crop,vec4 tile){
  vec2 u=(pos-crop.xy)/crop.zw;
  if(min(u.x,u.y)<0.||max(u.x,u.y)>1.)return vec3(0.);
  return texture2D(film,(tile.xy+clamp(u*tile.zw,vec2(1.),tile.zw-1.))/vec2(2552.,2144.)).rgb;
}
// Bend only during travel. At a stop each clip is sampled without a warp.
vec2 bend(vec2 q,float f){
  float pulse=4.*f*(1.-f);
  return q+pulse*vec2(35.*sin(q.y*.009+f*3.),25.*sin(q.x*.008-f*3.));
}
// The 5 signed silhouettes are sampled at 15 Hz and interpolated using
// the decoded video timestamp. The sign of one field defines visibility.
float field(vec2 x,float layer){
  vec2 uv0=clamp(.5+x/1152.,.004,.996);
  vec2 st=vec2(uv0.x,(layer+uv0.y)*.1);
  float d=mix(texture2D(fields,st).r,texture2D(fields,st+vec2(0.,.5)).r,phase);
  return (d*255.-128.)*(9./7.);
}
vec3 glass(float d,vec2 q,float f){
  float z=d/110.+.18*sin(q.y*.008+f*3.)+.12*cos(q.x*.012);
  vec3 col=mix(vec3(1.),vec3(.38,.75,1.),smoothstep(.04,.22,z));
  col=mix(col,vec3(.22,.22,.88),smoothstep(.22,.28,z));
  col=mix(col,vec3(1.,.22,.28),smoothstep(.28,.33,z));
  col=mix(col,vec3(1.,.96,.22),smoothstep(.33,.41,z));
  return mix(col,vec3(1.),smoothstep(.41,.49,z));
}
vec3 morph(vec3 src,vec3 dst,vec2 x,vec2 y,vec2 q,float f,float layer){
  float u=smoothstep(.06,.94,f);
  float pulse=4.*u*(1.-u);
  float d0=field(x,layer),d1=field(y,layer+1.);
  float angle=layer<1.?-180.*f:layer<3.?95.*f:106.*f;
  vec2 v=turn(q,angle+38.);
  float t=phase<0.?0.:clockAngle;
  float ridge=sin(.021*v.x+.65*sin(v.y*.016+t)+t);
  v.y+=ridge*90.+24.*sin(.011*v.x-t);
  v.x+=30.*sin(.016*v.y+t);
  float waist=236.-length(v*vec2(.82,1.13));
  float distance=mix(d0,d1,u);
  float guide=smoothstep(.0,.99,pulse);
  distance=mix(distance,waist*.62,phase<0.?1.:guide);
  float alpha=smoothstep(-4.,4.,distance);
  vec3 face=f<.5?src:dst;
  float strength=max(face.r,max(face.g,face.b));
  float bridge=smoothstep(.0,.34,min(f,1.-f));
  float tonal=distance*.50+39.*ridge+12.*cos(.014*v.y+t);
  vec3 tint=mix(glass(tonal,v,f),face,smoothstep(.12,.55,strength)*(1.-bridge));
  return mix(face,alpha*tint,smoothstep(.0,.19,min(f,1.-f)));
}
vec3 start(vec2 q){
  return clipAt((q+vec2(954.,532.))*2.,vec4(1270.,390.,1280.,1320.),vec4(0.,1264.,800.,824.));
}
vec3 leftSide(vec2 q){
  vec2 z=q+vec2(53.,570.);
  float tail=max(0.,-z.x);
  z.y+=tail*(.7+.5*sin(q.y*.01));
  z.x=abs(z.x);
  return (1.-smoothstep(0.,230.,tail))*clipAt(z*vec2(3748./1920.,2176./1115.),vec4(0.,80.,1160.,2020.),vec4(0.,0.,724.,1262.));
}
vec3 rightSide(vec2 q){
  vec2 z=q+vec2(1822.,438.);
  float tail=max(0.,z.x-1920.);
  z.y+=tail*(.6+.38*sin(q.y*.012));
  z.x=1920.-abs(z.x-1920.);
  float top=max(0.,-z.y);
  z.y=abs(z.y);
  return (1.-smoothstep(0.,210.,tail+top))*clipAt(z*vec2(3748./1920.,2176./1115.),vec4(2468.,0.,1280.,1760.),vec4(728.,0.,800.,1100.));
}
vec3 third(vec2 q){
  return clipAt((q+vec2(514.,577.))*vec2(3748./1920.,2176./1115.),vec4(186.,200.,1632.,1856.),vec4(1532.,0.,1020.,1160.));
}
vec3 last(vec2 q){
  return clipAt((q+vec2(991.,577.))*vec2(3748./1920.,2176./1115.),vec4(1200.,410.,1344.,1410.),vec4(804.,1264.,840.,880.));
}
// Screen-space frost: stationary seeds avoid flashing as the film advances.
// Sample the same moving surface throughout the exit, including at f=0.
vec2 grain(vec2 xy){
  vec3 h=fract(xy.xyx*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yzx+33.33);
  return fract((h.xx+h.yz)*h.zy)-.5;
}
vec3 bloomExit(vec2 q,float size){
  float f=clamp((p-4.9)/1.25,0.,1.);
  float rotation=smoothstep(0.,.42,f);
  vec2 cell=floor(gl_FragCoord.xy);
  vec2 noise=grain(cell)+grain(cell+57.1)+grain(cell+129.3);
  vec2 point=turn(q+noise*vec2(65.,39.)*rotation,32.*rotation)/size;
  return last(point)*(1.-smoothstep(.035,.245,f));
}
void main(){
  vec2 sampleUV=refractAt(uv);
  if(returnPhase>0.){
    float size=min(aspect/1920.*(aspect<1.?1.25:1.),1./1030.)*672.;
    float rise=smoothstep(.41,1.,returnPhase);
    vec2 coord=.5+(attract(sampleUV,vec2(.5))-vec2(.5,.5+.42*(1.-rise)))*vec2(aspect,1.)/size;
    gl_FragColor=vec4(texture2D(film,clamp(coord,0.,1.)).rgb*smoothstep(.49,.64,returnPhase-.36*clamp((.87-coord.y)/.74,0.,1.)),1.);
    return;
  }
  float a=smoothstep(0.,1.012,p),b=smoothstep(1.42,2.52,p),c=smoothstep(3.42,4.49,p);
  float phone=1.-smoothstep(.65,1.65,aspect);
  vec2 screen=vec2(aspect,1.)*mix(1040.,1115.,a);
  float unit=min(1.,screen.x/1050.);
  float gap=(1.-phone)*.038*a*(1.-b);
  vec2 l=mix(vec2(.497,.512),vec2(.0276-gap,.511+.27*phone),a);
  l.x-=b*(.64+.4*phone);
  vec2 r=mix(vec2(.949+gap,.393-.18*phone),vec2(.2678+.21*phone,.518-.14*phone),b);
  r=mix(r,vec2(.5163-.0163*phone,.518-.1*phone),c);
  r+=vec2(.58+.26*phone,-.24)*(1.-a);
  float size3=mix(.751,.701,phone);
  float size4=mix(.963,.899,phone);
  vec3 col=vec3(0.);
  if(b<1.){
    vec2 q=(attract(sampleUV,l)-l)*screen/unit;
    vec2 v=bend(q,a);
    if(a<=0.)col=start(q);
    else if(a>=1.)col=leftSide(q);
    else {
      vec2 x=turn(v,-180.*a)/(1.+.31*a),y=turn(v,180.*(1.-a))/(.74+.26*a);
      col=morph(start(x),leftSide(y),x,y,q,a,0.);
    }
  }
  vec2 q=(attract(sampleUV,r)-r)*screen/unit;
  if(b<=0.)col+=rightSide(q);
  else if(b<1.){
    vec2 v=bend(q,b);
    vec2 x=turn(v,95.*b)/(1.-.24*b),y=turn(v,-95.*(1.-b))/mix(1.,size3,b);
    col+=morph(rightSide(x),third(y),x,y,q,b,2.);
  }else if(c<=0.)col+=third(q/size3);
  else if(c>=1.)col+=p<=4.9?last(q/size4):bloomExit(q,size4);
  else{
    vec2 v=bend(q,c);
    vec2 x=turn(v,106.*c)/size3,y=turn(v,-106.*(1.-c))/size4;
    col+=morph(third(x),last(y),x,y,q,c,3.);
  }

  gl_FragColor=vec4(col,1.);
}`;
// Stable seeds keep particle travel reversible. The moving texture changes
// color and silhouette but never drives the position of the scroll front.
function particlePass(gl,attach,program,image){
  const particles=gl.createProgram();
  attach(gl.VERTEX_SHADER,`
    precision highp float;
    attribute vec2 seed;
    uniform sampler2D photo,film;
    uniform vec2 screen,crop;
    uniform float amount,spacing,driftTime;
    varying vec4 tint;
    vec2 rotateBy(vec2 v,float a){
      return mat2(cos(a),sin(a),-sin(a),cos(a))*v;
    }
    vec3 hash(vec2 p){
      vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
      v+=dot(v,v.yzx+33.33);
      return fract((v.xxy+v.yzz)*v.zyx);
    }
    void main(){
      vec3 rnd=hash(seed*3571.);
      vec2 source=(seed-.5)*screen;
      vec3 ink=texture2D(photo,.5+(seed-.5)*crop).rgb;
      if(amount<0.)ink*=1.-.60*smoothstep(.50,.97,seed.y);
      if(amount<0.){
        // Negative progress is the outward trip. Each seed has a fixed
        // destination on the cover, so scrolling back retraces its path.
        float f=-amount;
        float arrival=.39+.52*(1.-seed.y)+.08*rnd.x;
        float u=clamp((f-.055*rnd.z)/(arrival-.055*rnd.z),0.,1.);
        float t=smoothstep(.05,1.,u);
        float spread=sin(3.14159265*u);
        float phone=1.-smoothstep(.65,1.65,screen.x/screen.y);
        float unit=min(screen.y/1115.,screen.x/1050.);
        vec2 tile=clamp(seed+(rnd.yz-.5)*.28,.002,.998);
        vec3 glass=texture2D(film,(vec2(804.,1264.)+tile*vec2(840.,880.))/vec2(2552.,2144.)).rgb;
        vec2 origin=(vec2(1200.,410.)+tile*vec2(1344.,1410.))*vec2(1920./3748.,1115./2176.)-vec2(991.,577.);
        origin*=mix(.963,.899,phone)*unit;
        vec2 center=vec2(.0163*(1.-phone),.018-.1*phone)*screen;
        float turn=-radians(32.)*smoothstep(0.,.42,f);
        vec2 pos=mix(center+rotateBy(origin,turn),source,t);
        vec2 flow=vec2(.065*sin(9.*seed.y+5.*u),.085+.05*cos(seed.x*9.-u*5.));
        pos+=spread*min(screen.x,screen.y)*(flow+(rnd.yz-.5)*(.13+.23*rnd.x));
        gl_Position=vec4(pos/screen*vec2(2.,-2.),0.,1.);
        gl_PointSize=max(1.3,spacing*mix(.80,1.33,smoothstep(.65,1.,u)));
        float weight=smoothstep(.08,.83,t);
        float alpha=smoothstep(0.,.17,f)*(1.-smoothstep(arrival,arrival+.10,f));
        alpha*=mix(smoothstep(.01,.2,max(glass.r,max(glass.g,glass.b))),1.,weight);
        tint=vec4(mix(glass,ink*(1.+spread*1.5),weight),alpha);
        return;
      }
      // Finish breaking up the whole image before any row starts orbiting.
      float release=(1.-seed.y)*.31+.034*rnd.z;
      float lift=smoothstep(release,release+.06,amount);
      float row=clamp(1.-seed.y+.035*(rnd.x-.5),0.,1.);
      float local=clamp((amount-.41-.36*row)/.23,0.,1.);
      float orbit=smoothstep(0.,1.,local);
      float settle=smoothstep(.42,1.,local);
      vec2 tile=clamp(.5+(seed-.5)*.74+(rnd.xy-.5)*.11,.002,.998);
      vec3 glass=texture2D(film,tile).rgb;
      float scale=min(screen.x/1920.*(screen.x<screen.y?1.25:1.),screen.y/1030.);
      vec2 target=(tile-.5)*672.*scale;
      float radius=min(screen.x,screen.y);
      vec2 cloud=source*vec2(.93,.92)+radius*(rnd.xy-.5)*.14;
      float t=driftTime;
      float z=.55*sin(6.28*rnd.z+t*.84)+.45*sin(seed.x*9.+seed.y*6.-t);
      float wave=sin(seed.y*10.+t*.84+sin(seed.x*7.-t*.6));
      cloud*=1.+.105*z;
      cloud+=radius*(.053*vec2(wave,cos(seed.x*11.+t*.79+wave))+
        .023*vec2(cos(t*1.4+rnd.x*6.28),sin(t*1.6+rnd.y*6.28)));
      vec2 center=vec2(0.,screen.y*.42*(1.-smoothstep(.41,1.,amount)));
      vec2 pos=mix(source,cloud,lift);
      float squeeze=1.-.42*smoothstep(0.,.32,local);
      pos=center+rotateBy(mix((pos-center)*squeeze,target,settle),6.2831853*orbit);
      gl_Position=vec4(pos/screen*vec2(2.,-2.),0.,1.);
      gl_PointSize=max(1.4,spacing*mix(1.30,.85+.34*z,lift));
      float weight=smoothstep(.12,.96,settle);
      float alpha=smoothstep(release,release+.04,amount)*(1.-smoothstep(.91,1.,local));
      alpha*=mix(1.,smoothstep(.01,.2,max(glass.r,max(glass.g,glass.b))),weight);
      tint=vec4(mix(ink*(1.+lift*(1.55+.65*z)),glass,weight),alpha);
    }`,particles);
  attach(gl.FRAGMENT_SHADER,`
    precision mediump float;
    varying vec4 tint;
    void main(){
      float edge=1.-smoothstep(.26,.5,length(gl_PointCoord-.5));
      gl_FragColor=vec4(tint.rgb,tint.a*edge);
    }`,particles);
  gl.linkProgram(particles);
  if(!gl.getProgramParameter(particles,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(particles));
  const seed=gl.getAttribLocation(particles,'seed');
  const uniform=name=>gl.getUniformLocation(particles,name);
  const grid=gl.createBuffer();
  const photo=gl.createTexture();
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D,photo);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.activeTexture(gl.TEXTURE0);
  let width,height,count,revision=image.revision;
  return (w,h,value)=>{
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D,photo);
    if(image.revision!==revision){
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      revision=image.revision;
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.useProgram(particles);
    gl.bindBuffer(gl.ARRAY_BUFFER,grid);
    if(width!==w||height!==h){
      width=w;height=h;
      const step=Math.max(1.8,Math.sqrt(w*h/(w<h?110000:255000)));
      const cols=Math.ceil(w/step),rows=Math.ceil(h/step);
      count=cols*rows;
      const data=new Float32Array(count*2);
      for(let i=0;i<count;i++){
        data[2*i]=(i%cols+.5)/cols;
        data[2*i+1]=(Math.floor(i/cols)+.5)/rows;
      }
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
      const ratio=image.revision?1:(w/h)/(image.naturalWidth/image.naturalHeight);
      gl.uniform2f(uniform('crop'),Math.min(1,ratio),Math.min(1,1/ratio));
      gl.uniform2f(uniform('screen'),w,h);
      gl.uniform1f(uniform('spacing'),step);
      gl.uniform1i(uniform('photo'),2);
      gl.uniform1i(uniform('film'),0);
    }
    gl.uniform1f(uniform('amount'),value);
    gl.uniform1f(uniform('driftTime'),performance.now()*.001);
    gl.enableVertexAttribArray(seed);
    gl.vertexAttribPointer(seed,2,gl.FLOAT,false,0,0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.POINTS,0,count);
    gl.disable(gl.BLEND);
    gl.useProgram(program);
  };
}
function renderer(canvas){
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false});
  if(!gl)return fallback(canvas);
  const program=gl.createProgram();
  function attach(type,source,destination=program){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(destination,shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER,'attribute vec2 a; varying vec2 uv; void main(){uv=.5+a*vec2(.5,-.5);gl_Position=vec4(a,0.,1.);}');
  attach(gl.FRAGMENT_SHADER,fragment);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(program,'a');
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  const progress=gl.getUniformLocation(program,'p'),ratio=gl.getUniformLocation(program,'aspect');
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  const fieldTexture=gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D,fieldTexture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,128,1280,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  gl.uniform1i(gl.getUniformLocation(program,'fields'),1);
  const phase=gl.getUniformLocation(program,'phase');
  gl.activeTexture(gl.TEXTURE0);
  const clockAngle=gl.getUniformLocation(program,'clockAngle');
  let prev=-1;
  function sampleFields(time){
    if(!distances){gl.uniform1f(phase,-1);return}
    const pos=(time*15)%90,index=Math.floor(pos);
    if(prev!==index){
      gl.activeTexture(gl.TEXTURE1);
      const size=128*640;
      for(let i=0;i<2;i++){
        const begin=((index+i)%90)*size;
        gl.texSubImage2D(gl.TEXTURE_2D,0,0,i*640,128,640,gl.LUMINANCE,gl.UNSIGNED_BYTE,distances.subarray(begin,begin+size));
      }
      gl.activeTexture(gl.TEXTURE0);
      prev=index;
    }
    gl.uniform1f(phase,pos-index);
  }
  let uploaded=null;
  const passes=new Map();
  const supportsPoints=gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)>=2;
  const returning=gl.getUniformLocation(program,"returnPhase");
  const magnet=gl.getUniformLocation(program,'magnet');
  const lens=gl.getUniformLocation(program,'lens'),wave=gl.getUniformLocation(program,'ripple');
  const pixel=new Uint8Array(4);
  return (p,source,dirty,time,amount,image,fx)=>{
    gl.uniform3f(magnet,fx.mx,fx.my,fx.power);
    gl.uniform4f(lens,fx.x,fx.y,fx.power,fx.radius);
    gl.uniform3f(wave,fx.cx,fx.cy,fx.age);
    gl.uniform1f(returning,amount);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    gl.uniform1f(clockAngle,time*Math.PI/3);
    sampleFields(time);
    if(source!==uploaded||dirty){
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
      uploaded=source;
    }
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform1f(progress,p);
    gl.uniform1f(ratio,canvas.width/canvas.height);
    gl.drawArrays(gl.TRIANGLES,0,3);
    if(fx.tap){
      const [x,y]=fx.tap;
      fx.tap=null;
      gl.readPixels(Math.floor(x*canvas.width),canvas.height-1-Math.floor(y*canvas.height),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
      if(Math.max(pixel[0],pixel[1],pixel[2])>12){
        fx.cx=x;fx.cy=y;fx.start=performance.now();fx.age=0;
      }
    }
    if(amount!==0&&Math.abs(amount)<1&&(image.naturalWidth||image.revision)&&supportsPoints){
      if(!passes.has(image))passes.set(image,particlePass(gl,attach,program,image));
      passes.get(image)(canvas.width,canvas.height,amount);
    }
  };
}
function fallback(canvas){
  const ctx=canvas.getContext('2d');
  return (p,img,dirty,time,amount)=>{
    if(amount>0){const w=canvas.width,h=canvas.height,size=Math.min(w/1920*(w<h?1.25:1),h/1030)*672;ctx.clearRect(0,0,w,h);ctx.drawImage(img,(w-size)/2,(h-size)/2+h*.42*(1-ease((amount-.41)/.59)),size,size);return}
    const a=ease(p/1.012),b=ease((p-1.42)/1.1),c=ease((p-3.42)/1.07);
    const {width:w,height:h}=canvas,k=(img.videoWidth||img.naturalWidth)/2552;
    const phone=1-ease(w/h-.65),unit=Math.min(h/(1040+75*a),w/1050);
    ctx.clearRect(0,0,w,h);
    function tile(x,y,angle,scale,alpha,sx,sy,sw,sh,dx,dy,dw,dh,incoming=false){
      if(alpha<=0)return;
      ctx.save();ctx.translate(x*w,y*h);
      // Use complementary curved clips on 2D-only browsers, never two
      // translucent images over the same part of the canvas.
      if(alpha<1){
        const fraction=incoming?alpha:1-alpha;
        const edge=(incoming?1:-1)*1500*unit;
        ctx.beginPath();
        ctx.moveTo(edge,-1500*unit);
        for(let row=-1500;row<=1500;row+=10){
          const wave=70*Math.sin(row*.012+fraction*4);
          ctx.lineTo(((.5-fraction)*1850+wave)*unit,row*unit);
        }
        ctx.lineTo(edge,1500*unit);
        ctx.closePath();ctx.clip();
      }
      ctx.rotate(angle*Math.PI/180);
      ctx.scale(unit*scale,unit*scale);
      ctx.drawImage(img,sx*k,sy*k,sw*k,sh*k,dx,dy,dw,dh);
      ctx.restore();
    }
    const x=.497-(.492-.023*phone)*a-.8*b,y=.512+.27*phone*a;
    tile(x,y,180*a,1+.31*a,1-a,0,1264,800,824,-319,-337,640,660);
    tile(x,y,180*(a-1),.74+.26*a,a,0,0,724,1262,-53,-529,594,1035,true);
    const u=.972-.023*phone+(.58+.26*phone)*(1-a)-(.704-.233*phone)*b+(.248-.226*phone)*c;
    const v=.393-.18*phone-.24*(1-a)+(.125+.04*phone)*b+.04*phone*c;
    tile(u,v,-95*b,1-.24*b,1-b,728,0,800,1100,-558,-438,656,902);
    tile(u,v,95*(1-b)-106*c,1-(.249+.05*phone)*b,b-c,1532,0,1020,1160,-419,-475,836,951,b<1);
    const f=ease((p-4.9)/1.25);
    tile(u,v+f*(360+180*f)*unit/h,106*(1-c)-32*f,(.963-.064*phone)*(1+f*(1.25+.5*f)),c,804,1264,840,880,-376,-367,688,723,true);
  };
}
function ease(v){
  v=Math.min(1,Math.max(0,v));
  return v*v*(3-2*v);
}
// Sample brightness from the original chrome silhouette. Keep the settled
// points on a cached layer and only animate loose grains at the fingertips.
function setupContact(work){
  const box=work.querySelector('.mail87'),title=box.querySelector('h2'),row=box.querySelector('.address87');
  const copy=row.querySelector('button'),label=row.querySelector('output');
  const hands=box.querySelectorAll('.hands87 img');
  let timer;
  copy.onclick=async()=>{
    const address=row.querySelector('a').textContent;
    let ok=false;
    try{await navigator.clipboard.writeText(address);ok=true}
    catch{
      const field=document.createElement('textarea');
      field.value=address;field.style.cssText='position:fixed;top:0;opacity:0';
      box.append(field);field.select();
      try{ok=document.execCommand('copy')}catch{}
      field.remove();copy.focus({preventScroll:true});
    }
    clearTimeout(timer);
    label.textContent=ok?'복사 완료':'주소를 선택해 복사해 주세요';
    timer=setTimeout(()=>label.textContent='',1800);
  };
  return (phase,reduced)=>{
    box.hidden=phase<=.41;
    const arrive=ease((phase-.41)/.59);
    hands.forEach((hand,i)=>{
      hand.style.translate=(i?1:-1)*(1-arrive)*117+'% 0';
      hand.style.opacity=arrive===0?0:reduced?arrive:1;
    });
    box.classList.toggle('complete',phase>=1);
    title.inert=row.inert=phase<1;
  };
}
customElements.define('fluid-hero',class extends HTMLElement{
  connectedCallback(){
    if(this.closest('.page-snapshot'))return;
    const stage=this.firstElementChild,canvas=this.querySelector('canvas'),button=this.querySelector('button');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const video=document.createElement('video'),poster=new Image();
    const mobile=matchMedia('(max-width: 767px)').matches;
    video.loop=true;
    video.muted=true;
    video.playsInline=true;
    video.preload='auto';
    let draw=renderer(canvas),progress=0,visible=false,frame=0,dirty=true,playing=false,active=true;
    let mediaTime=0,amount=0,dadok=0;
    const mail=document.createElement('video'),still=new Image();
    mail.muted=true;mail.playsInline=true;mail.loop=true;mail.preload='auto';
    const fx={mx:0,my:0,vx:0,vy:0,x:0,y:0,cx:0,cy:0,power:0,age:1,start:-Infinity,radius:.14,tap:null};
    let target=null,prev=0;
    const enabled=()=>visible&&!reduced.matches&&(amount===1||(!amount&&progress<=4.9));
    const leave=()=>{target=null;schedule()};
    function interact(e){
      const click=e.type==='click';
      if(!enabled()||e.target.closest('a,button,nav,input,[role="button"]')||(!click&&e.pointerType==='touch'))return leave();
      const rect=canvas.getBoundingClientRect();
      const x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height;
      if(x<0||x>=1||y<0||y>=1)return leave();
      if(click)fx.tap=[x,y];
      else{
        if(!target&&fx.power<.01){fx.mx=fx.x=x;fx.my=fx.y=y;fx.vx=fx.vy=0}
        target={x,y};
      }
      schedule();
    }
    const events=new AbortController();
    for(const type of ['pointermove','click'])window.addEventListener(type,interact,{passive:true,signal:events.signal});
    window.addEventListener('blur',leave,{signal:events.signal});
    document.documentElement.addEventListener('pointerleave',leave,{signal:events.signal});
    function resetFx(){
      target=fx.tap=null;fx.power=0;fx.age=1;fx.start=-Infinity;
    }
    const paint=()=>{
      frame=0;
      if(!visible||!active)return;
      if(!enabled())resetFx();
      const now=performance.now(),dt=Math.min(40,now-prev);prev=now;
      const follow=1-Math.exp(-dt/55);
      if(target){fx.x+=(target.x-fx.x)*follow;fx.y+=(target.y-fx.y)*follow}
      // Substep the damped spring to keep the trailing tip stable at low fps.
      if(target){
        const steps=Math.ceil(dt/8);
        for(let i=0;i<steps;i++){
          const h=dt/(1000*steps);
          fx.vx+=((target.x-fx.mx)*650-fx.vx*36)*h;
          fx.vy+=((target.y-fx.my)*650-fx.vy*36)*h;
          fx.mx+=fx.vx*h;fx.my+=fx.vy*h;
        }
      }
      fx.power+=((target?1:0)-fx.power)*(1-Math.exp(-dt/(target?95:115)));
      if(!target&&fx.power<.001)fx.power=0;
      fx.age=Math.min(1,(now-fx.start)/1200);
      fx.radius=Math.min(.155,128/stage.offsetHeight,.195*canvas.width/canvas.height);
      const source=amount>0?(mail.readyState>=2&&!reduced.matches?mail:still.naturalWidth?still:null):video.readyState>=2?video:poster.naturalWidth?poster:null;
      if(source)draw(amount>0?0:progress,source,dirty,source===poster?0:video.requestVideoFrameCallback?mediaTime:video.currentTime,amount||(reduced.matches?0:-dadok),amount?musicImage:cover,fx);
      dirty=false;
      if(fx.age<1||(!target&&fx.power)||target&&(Math.abs(target.x-fx.mx)+Math.abs(target.y-fx.my)>.0001||fx.power<.999||Math.abs(target.x-fx.x)+Math.abs(target.y-fx.y)>.0001))schedule();
      if(amount>0&&!mail.paused&&!mail.requestVideoFrameCallback||playing&&!video.requestVideoFrameCallback){dirty=true;schedule()}
    };
    const schedule=()=>{if(active&&visible&&!frame)frame=requestAnimationFrame(paint)};
    const fresh=()=>{dirty=true;schedule()};
    const tick=(_,metadata)=>{if(active){mediaTime=metadata.mediaTime;fresh();video.requestVideoFrameCallback(tick)}};
    if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(tick);
    still.onload=fresh;
    still.src='/assets/mail87/poster.jpg';
    mail.onloadeddata=fresh;
    const tickMail=()=>{if(active){if(amount>0)fresh();mail.requestVideoFrameCallback(tickMail)}};
    if(mail.requestVideoFrameCallback)mail.requestVideoFrameCallback(tickMail);
    let mailPlaying=false;
    const resume=()=>{
      if(!active||!visible||(progress>=6.149&&!amount)||reduced.matches||document.hidden)return;
      if(!video.hasAttribute('src'))video.src='/assets/hero71/'+(mobile?'small':'hero')+'.mp4';
      video.play().catch(()=>{if(active&&visible)document.addEventListener('pointerdown',resume,{once:true})});
    };
    const sync=()=>{
      const playMail=visible&&amount>0&&!document.hidden&&!reduced.matches;
      if(playMail!==mailPlaying){
        mailPlaying=playMail;
        if(playMail)mail.play().catch(()=>{mailPlaying=false});else mail.pause();
      }
      const next=visible&&progress<6.149&&!amount&&!document.hidden&&!reduced.matches;
      if(next===playing)return;
      playing=next;
      if(playing)resume();else video.pause();
    };
    document.addEventListener('visibilitychange',sync);
    poster.onload=fresh;
    poster.src='/assets/hero71/small.png';
    video.onloadeddata=fresh;
    video.onerror=()=>{
      if(active&&!video.src.endsWith('/small.mp4')){
        video.src='/assets/hero71/small.mp4';
        resume();
      }
    };
    if(!reduced.matches)video.src='/assets/hero71/'+(mobile?'small':'hero')+'.mp4';
    const captions=this.querySelectorAll('.fluid-title span,.fluid-story h2,.fluid-story p,.fluid-points');
    const cues=[[.45,.84,1.42,1.76],[.85,1.18,1.49,1.83],[2.32,2.62,3.42,3.72],[2.78,3.09,3.49,3.79],[4.23,4.57,4.91,5.31]];
    const work=this.nextElementSibling;
    const contact=setupContact(work);
    const panels=[...work.querySelectorAll('.step78')];
    const cards=panels.map(el=>el.querySelector('a'));
    const cover=cards[0].querySelector('.project-card-image');
    cover.addEventListener('load',fresh,{once:true});
    const photo=cards[2].querySelector('.project-card-image');
    // The same decoded image supplies both the card and its particle colors.
    const preview=cards[2].querySelector('.music-preview86');
    const artwork=photo.parentElement;
    artwork.querySelector('.music103')?.remove();
    const sheet=document.createElement('canvas');
    sheet.className='music103';
    sheet.setAttribute('aria-hidden','true');
    artwork.append(sheet);
    let musicImage=preview;
    function fitMusic(){
      if(!active)return;
      const img=photo.naturalWidth?photo:preview;
      const w=canvas.width,h=canvas.height;
      if(!img.naturalWidth||!w||!h)return;
      sheet.width=w;sheet.height=h;
      const ctx=sheet.getContext('2d');
      const sw=img.naturalWidth,sh=img.naturalHeight;
      // Preserve the reference frame (2766 x 1836), keeping the top margin.
      const scale=Math.min(w/sw,h/(sw*1836/2766));
      const dw=Math.round(sw*scale),dh=Math.round(sh*scale);
      const x=Math.floor((w-dw)/2),y=Math.max(0,Math.floor((h-dh)/2));
      ctx.imageSmoothingQuality='high';
      // Extend only the outer fabric and wall. Never duplicate the lettering.
      ctx.filter='saturate(115%)';
      ctx.drawImage(img,x,y,dw,dh);
      ctx.filter='none';
      function extend(horizontal,reverse,gap,margin){
        if(gap<=0)return;
        const edge=document.createElement('canvas');
        edge.width=horizontal?margin:w;
        edge.height=horizontal?h:margin;
        const sx=horizontal?x+(reverse?dw-margin:0):0;
        const sy=horizontal?0:y+(reverse?dh-margin:0);
        edge.getContext('2d').drawImage(sheet,sx,sy,edge.width,edge.height,0,0,edge.width,edge.height);
        const span=margin+gap;
        const origin=reverse?(horizontal?w:h)-span:0;
        ctx.save();
        ctx.beginPath();
        ctx.rect(horizontal?origin:0,horizontal?0:origin,horizontal?span:w,horizontal?h:span);
        ctx.clip();
        ctx.drawImage(edge,horizontal?origin:0,horizontal?0:origin,horizontal?span:w,horizontal?h:span);
        if(!horizontal){
          const fade=document.createElement('canvas');
          fade.width=w;fade.height=span;
          const fc=fade.getContext('2d');
          const pad=Math.ceil(w*.22);
          fc.filter='blur('+Math.max(2,w*.085)+'px)';
          fc.drawImage(edge,-pad,-pad,w+2*pad,span+2*pad);
          fc.globalCompositeOperation='destination-in';
          const mask=fc.createLinearGradient(0,reverse?0:span,0,reverse?span:0);
          mask.addColorStop(0,'transparent');mask.addColorStop(.26,'black');
          fc.fillStyle=mask;fc.fillRect(0,0,w,span);
          ctx.drawImage(fade,0,origin);
        }
        const from=reverse?origin:span,to=reverse?origin+span:0;
        const shade=ctx.createLinearGradient(horizontal?from:0,horizontal?0:from,horizontal?to:0,horizontal?0:to);
        shade.addColorStop(0,'rgba(10,0,0,0)');
        shade.addColorStop(1,horizontal?'rgba(10,0,0,.18)':'rgba(10,0,0,.90)');
        ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);ctx.restore();
      }
      const side=Math.max(1,Math.floor(.037*dw));
      extend(true,false,x,side);extend(true,true,w-dw-x,side);
      extend(false,false,y,Math.max(1,Math.floor(dh*.052)));
      extend(false,true,h-dh-y,Math.max(1,Math.floor(dh*.09)));
      sheet.revision=(sheet.revision||0)+1;
      musicImage=sheet;
      preview.style.display='none';
      fresh();
    }
    for(const img of [preview,photo])img.addEventListener('load',fitMusic,{once:true,signal:events.signal});
    fitMusic();
    function revealProjects(){
      const y=Math.round(-this.parentElement.getBoundingClientRect().top);
      const stops=window.portfolio.sceneStops(this);
      dadok=Math.min(1,Math.max(0,(y-stops[2])/(stops[3]-stops[2])));
      const phase=stops[6]-y<=1?1:Math.max(0,(y-stops[5])/(stops[6]-stops[5]));
      amount=phase<.31?phase*.41/.31:.41+(phase-.31)*.59/.69;
      if(phase===1)amount=1;
      contact(amount,reduced.matches);
      if(y>=stops[3]&&!mail.hasAttribute('src')&&!reduced.matches)mail.src='/assets/mail87/mail.mp4';

      const edge=100*(1-amount/.31);
      const mask=amount&&!reduced.matches?
        'linear-gradient(to bottom,black '+edge+'%,transparent '+(edge+19)+'%)':'none';
      panels[2].style.maskImage=mask;
      cards[2].querySelector('.project-hover').style.opacity=amount>0?'0':'';
      panels.forEach((panel,i)=>{
        const end=stops[i+3];
        const start=stops[i+2];
        const shown=y>start&&(i===2?amount<1:y<stops[i+4]);
        panel.classList.toggle('shown',shown);
        panel.inert=!shown||(i===0&&dadok<1)||(i===2&&amount>.37);
        if(!shown)return;
        const f=Math.min(1,(y-start)/(end-start));
        const t=ease(f);
        if(i===0){
          // The leading edge follows the landing time of each particle row.
          const front=100*(1-(f-.36)/.53);
          panel.style.maskImage=f>=1||reduced.matches?'none':
            'linear-gradient(to bottom,transparent '+front+'%,black '+(front+20)+'%)';
          panel.style.opacity=reduced.matches?t:1;
        }else{
          panel.style.opacity=reduced.matches?t*(1-amount):1;
          panel.style.transform=reduced.matches?'none':'translateY('+100*(1-t)+'%)';
        }
      });
      return y>=stops[3]&&!amount;
    }
    const update=()=>{
      const rect=this.getBoundingClientRect(),h=stage.offsetHeight;
      const covered=revealProjects.call(this);
      visible=rect.bottom>0&&rect.top<h&&!covered;
      const v=-rect.top/(rect.height-h);
      document.getElementById('header').classList.toggle('hero-row',v>0);
      progress=Math.max(0,Math.min(6.15,v*6.15));
      this.style.setProperty('--leave',1-ease(progress/.33));
      button.inert=progress>=.33;
      captions.forEach((el,i)=>{
        const [start,end,out,finish]=cues[i];
        const enter=ease((progress-start)/(end-start)),exit=ease((progress-out)/(finish-out));
        el.style.opacity=enter*(1-exit);
        el.style.transform='translateY('+((1-enter-exit)*(reduced.matches?0:42))+'px)';
      });
      sync();schedule();
    };
    const resize=new ResizeObserver(()=>{
      const factor=Math.min(devicePixelRatio,2,2000/stage.offsetWidth);
      canvas.width=Math.round(stage.offsetWidth*factor);
      canvas.height=Math.round(stage.offsetHeight*factor);
      fitMusic();
      update();
    });
    resize.observe(stage);
    button.onclick=()=>window.portfolio.goTo(scrollY+this.getBoundingClientRect().top+(this.offsetHeight-stage.offsetHeight)*1.24/6.15);
    canvas.onwebglcontextlost=e=>e.preventDefault();
    canvas.onwebglcontextrestored=()=>{draw=renderer(canvas);fresh();update()};
    addEventListener('scroll',resetFx,{passive:true,signal:events.signal});
    addEventListener('scroll',update,{passive:true});
    reduced.addEventListener('change',update);
    this.clean=()=>{
      document.getElementById('header')?.classList.remove('hero-row');

      events.abort();active=false;mail.pause();mail.removeAttribute('src');mail.load();
      document.removeEventListener('pointerdown',resume);
      document.removeEventListener('visibilitychange',sync);
      video.pause();video.removeAttribute('src');video.load();
      resize.disconnect();
      cancelAnimationFrame(frame);
      removeEventListener('scroll',update);
      reduced.removeEventListener('change',update);
    };
  }
  disconnectedCallback(){this.clean?.()}
});
})();
