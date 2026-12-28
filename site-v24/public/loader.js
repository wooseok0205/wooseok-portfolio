// Classic logo geometry and timing, isolated from the site's header logo.
function startReferenceLoader(onComplete) {
 const intro = document.querySelector('.loading-intro');
 if (!intro) return onComplete();
 const logo = intro.querySelector('.brand-logo');
 const pieces = [...logo.querySelectorAll('.brand-piece')];
 const reduce = matchMedia('(prefers-reduced-motion: reduce)');
 const mobile = matchMedia('(max-width: 767px)');
 const steps=[
   {from:"IN",to:"IN2",duration:.39532357454299927*1e3,delay:0,easing:"CUSTOM_SPRING",mass:10,stiffness:8e3,damping:750},
   {from:"IN2",to:"IN3",duration:.1599999964237213*1e3,delay:.004000000189989805*1e3,easing:"EASE_OUT"},
   {from:"IN3",to:"IN4",duration:.5199999809265137*1e3,delay:.1599999964237213*1e3,easing:"LINEAR"},
   {from:"IN4",to:"IN",duration:0,delay:.30000001192092896*1e3,easing:"INSTANT"}];
const piece=(z,B,C,r,Y,R,W,K,ut=1)=>({x:z,y:B,h:C,rotation:r,sx:Y,sy:R,tx:W,ty:K,opacity:ut}),middleBar=(z,B,C,r)=>piece(198.5,z+B/2,B,0,.22440943121910095,C,.3779527246952057,r),movingBar=(z,B,C,r,Y,R,W=.6889763474464417)=>piece(z,B,C,r,.22440946102142334,Y,W,R),curvedBar=(z,B,C,r,Y)=>piece(z,B,C,r,.24483934044837952,Y,.06224728748202324,.6358381509780884),seamPatch=(z,B,C)=>piece(275.5,z+B/2,B,0,1,1,0,0,C);
 const poses=[
   [middleBar(17,156,.9017341136932373,.09826589375734329),movingBar(275.5,95,156,0,.9017341136932373,.09826589375734329),curvedBar(121.5,141.5,63,0,.364161878824234),seamPatch(148,9,0)],
   [middleBar(0,173,1,0),movingBar(121.5,86.5,173,0,1,0),curvedBar(275.5,141.5,63,0,.3641618490219116),seamPatch(148,9,0)],
   [middleBar(16,141,.8150289058685303,.09248554706573486),movingBar(121.5,86.5,141,180,.8150289058685303,.09249260276556015,.6889532804489136),curvedBar(275.5,133.5,47,180,.27167630195617676),seamPatch(148,9,1)],
   [middleBar(16,141,.8150289058685303,.09248554706573486),movingBar(121.5,141.5,63,180,.364161878824234,7048467523418367e-21,.6889532804489136),curvedBar(275.5,39.5,47,180,.27167630195617676),seamPatch(63,94,1)]
 ];
 const interpolate=(z,B,C)=>Object.fromEntries(Object.keys(z).map(r=>{const Y=r;return[Y,z[Y]+(B[Y]-z[Y])*C]}));
function easeOut(z){let B=0,C=1;for(let Y=0;Y<24;Y++){const R=(B+C)/2;3*(1-R)*R*R*.58+R*R*R<z?B=R:C=R}const r=(B+C)/2;return 3*(1-r)*r*r+r*r*r}
function spring(z){const{mass:B,stiffness:C,damping:r}=steps[0],Y=r/(2*B),R=Math.sqrt(C/B),W=Math.sqrt(Y*Y-R*R),K=-Y+W,ut=-Y-W,rt=z/1e3;return 1-(ut*Math.exp(K*rt)-K*Math.exp(ut*rt))/(ut-K)}
 let scale=1, frame=0, start=0, done=false;
 function resize(){
   const rect=logo.getBoundingClientRect();
   scale=Math.max(.001,Math.min(rect.width/211,rect.height/173));
   logo.style.setProperty('--brand-scale',scale);
 }
 function draw(parts){
   parts.forEach((p,i)=>{
     let left=p.x-121.5, top=p.y-p.h/2, height=p.h;
     // Keep the moving patch flush with the third mask at fractional scales.
     if(i===3 && p.opacity>0 && Math.abs(parts[2].rotation-180)<.001){
       const prev=parts[2],bottom=top+height;
       left=prev.x-121.5;
       top=Math.min(top,prev.y+prev.h/2-.75/scale);
       height=bottom-top;
     }
     const style=pieces[i].style;
     style.width='57px';
     style.height=height+'px';
     style.transform='translate('+left+'px,'+top+'px) rotate('+p.rotation+'deg)';
     style.opacity=p.opacity;
     if(i<3){
       style.maskSize=57/p.sx+'px '+p.h/p.sy+'px';
       style.maskPosition=-57*p.tx/p.sx+'px '+(-p.h*p.ty/p.sy)+'px';
     }
   });
 }
 function tick(now){
   if(done || document.hidden || reduce.matches) return;
   let elapsed=now-start;
   for(const [i,step] of steps.entries()){
     const end=step.delay+step.duration;
     if(elapsed<end){
       if(elapsed<step.delay) draw(poses[i]);
       else{
         const ms=elapsed-step.delay, t=Math.min(1,ms/step.duration);
         const amount=i===0?spring(ms):i===1?easeOut(t):t;
         draw(poses[i].map((p,k)=>interpolate(p,poses[(i+1)%4][k],amount)));
       }
       frame=requestAnimationFrame(tick);
       return;
     }
     elapsed-=end;
   }
   draw(poses[0]);
   start=now-elapsed;
   frame=requestAnimationFrame(tick);
 }
 function restart(){
   cancelAnimationFrame(frame);
   draw(poses[0]);
   start=performance.now();
   if(!document.hidden && !reduce.matches) frame=requestAnimationFrame(tick);
 }
 const observer=new ResizeObserver(resize);
 const prevent=e=>e.preventDefault();
 function finish(){
   if(done)return;
   done=true;
   clearTimeout(timer);
   cancelAnimationFrame(frame);
   observer.disconnect();
   document.removeEventListener('visibilitychange',restart);
   reduce.removeEventListener('change',finish);
   window.removeEventListener('wheel',prevent);
   window.removeEventListener('touchmove',prevent);
   intro.remove();
   onComplete();
 }
 intro.addEventListener('animationend',e=>{
   if(e.animationName==='intro-reduced-out' ||
     (e.animationName==='intro-panel-lift' && e.target.dataset.introPanel===(mobile.matches?'3':'5'))) finish();
 });
 window.addEventListener('wheel',prevent,{passive:false});
 window.addEventListener('touchmove',prevent,{passive:false});
 document.addEventListener('visibilitychange',restart);
 reduce.addEventListener('change',finish);
 const timer=setTimeout(finish,reduce.matches?500:2100);
 document.body.classList.add('reference-intro');
 intro.classList.add('running');
 observer.observe(logo);
 resize();
 restart();
}
