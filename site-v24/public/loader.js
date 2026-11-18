// Observed Verris loader: six variants, 800ms per variant, spring k=500/c=80/m=1.
// All assets are local. Branding copy remains Wooseok Jin's.
function startReferenceLoader(onComplete){
 const loader=document.querySelector('.loader');
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){loader.hidden=true;onComplete();return}
 document.body.classList.add('reference-intro');
 loader.addEventListener('wheel',event=>event.preventDefault(),{passive:false});
 loader.addEventListener('touchmove',event=>event.preventDefault(),{passive:false});
 const LINE_WIDTHS=[[119.0,195.0,178.0,163.0,135.0,175.0,94.0,119.0,84.0,65.0,82.0,65.0,74.0,32.0],[170.0,140.0,145.0,109.0,155.0,112.0,165.0,170.0,140.0,187.0,91.0,145.0,170.0,200.0],[119.0,222.0,178.0,163.0,135.0,220.0,240.0,119.0,144.0,65.0,198.0,65.0,74.0,210.0],[170.0,140.0,161.0,131.0,135.0,175.0,193.0,119.0,214.0,193.0,178.0,169.0,175.0,204.0],[160.0,160.0,160.0,160.0,160.0,160.0,160.0,160.0,160.0,160.0,160.0,160.0,160.0,160.0],[160.0,160.0,160.0,160.0,160.0,160.0,160.0,160.0,160.0,160.0,160.0,160.0,160.0,160.0]];
 const BAR_HEIGHTS=[[1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0],[25.0,25.0,25.0,25.0,23.0,21.0,20.0,16.0,14.0,12.0,9.0,5.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0],[25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,23.0,23.0,22.0,20.0,17.0,12.0,11.0,11.0,10.0,7.0,7.0,3.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0],[25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,21.0,22.0,17.0,12.0,10.0,9.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0],[25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0],[25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0,25.0]];
 const progress=['000','023','054','072','100','100'];
 const values=[[0,0,0,0],[1,2,4,3],[6,7,5,8],[9,9,9,9],[10,10,10,10],[10,10,10,10]];
 const slots=[[0,1,2,3],[1,3,0,2],[3,2,1,0],[2,0,3,1],[0,1,2,3]];
 const panels=[...loader.querySelectorAll('.loader-panel')];
 const digits=[...loader.querySelectorAll('.loader-digits span')];
 const copyright=loader.querySelector('.loader-copyright'),about=loader.querySelector('.loader-about');
 const services=loader.querySelector('.loader-services'),serviceItems=[...services.children];
 const loading=loader.querySelector('.loader-loading'),barContainer=loader.querySelector('.loader-bars');
 const lineContainer=loader.querySelector('.loader-lines');
 const lineElements=LINE_WIDTHS[0].map(()=>{const el=document.createElement('i');lineContainer.append(el);return el});
 const barElements=BAR_HEIGHTS[0].map(()=>{const el=document.createElement('i');barContainer.append(el);return el});
 const tracks=[];
 function track(el,initial,render){const t={el,current:{...initial},target:{...initial},velocity:Object.fromEntries(Object.keys(initial).map(k=>[k,0])),render};tracks.push(t);return t}
 const box=(el,v)=>{Object.assign(el.style,{left:v.x+'px',top:v.y+'px',width:v.w+'px',height:v.h+'px'});if('opacity' in v)el.style.opacity=v.opacity};
 const panelTracks=panels.map(el=>track(el,{x:0,y:0,w:0,h:0},box));
 const digitTracks=digits.map(el=>track(el,{x:0,y:0,w:18,h:33.6,opacity:1},box));
 const copyrightTrack=track(copyright,{x:64,y:64},(el,v)=>Object.assign(el.style,{left:v.x+'px',top:v.y+'px'}));
 const aboutTrack=track(about,{x:0,y:64},(el,v)=>Object.assign(el.style,{left:v.x+'px',top:v.y+'px'}));
 const servicesTrack=track(services,{x:64,y:0,h:16.8},(el,v)=>Object.assign(el.style,{left:v.x+'px',top:v.y+'px',height:v.h+'px'}));
 const serviceTracks=serviceItems.map(el=>track(el,{x:0,y:0},(el,v)=>Object.assign(el.style,{left:v.x+'px',top:v.y+'px'})));
 const loadingTrack=track(loading,{x:0,y:0,h:19.8},(el,v)=>{Object.assign(el.style,{left:v.x+'px',top:v.y+'px',height:v.h+'px'});barContainer.style.height=Math.max(1,v.h-18.8)+'px'});
 const lineTracks=lineElements.map((el,i)=>track(el,{w:LINE_WIDTHS[0][i]},(el,v)=>el.style.width=v.w+'px'));
 const barTracks=barElements.map((el,i)=>track(el,{h:BAR_HEIGHTS[0][i]},(el,v)=>el.style.height=v.h+'px'));
 function target(t,next,immediate=false){Object.assign(t.target,next);if(immediate){Object.assign(t.current,next);for(const k in t.velocity)t.velocity[k]=0}}
 let phase=0,finished=false;
 function setPhase(next,immediate=false){
  phase=next;loader.dataset.phase=String(next);loader.dataset.progress=progress[next];
  loader.querySelector('#load-status').textContent='Loading '+progress[next]+'%';
  const w=loader.clientWidth,h=loader.clientHeight,mobile=innerWidth<810,pad=mobile?24:64;
  const exiting=next===5,gridWidth=next>=4?64:48,cell=(gridWidth-12)/2;
  const initPanels=[{x:0,y:0,w:w/2,h:h/2},{x:w/2,y:0,w:w/2,h:h/2},{x:0,y:h/2,w:w/2,h:h/2},{x:w/2,y:h/2,w:w/2,h:h/2}];
  const exitPanels=[{x:-600,y:-400,w:600,h:400},{x:w,y:-400,w:600,h:400},{x:-600,y:h,w:600,h:400},{x:w,y:h,w:600,h:400}];
  panelTracks.forEach((t,i)=>target(t,(exiting?exitPanels:initPanels)[i],immediate));
  digitTracks.forEach((t,i)=>{
   digits[i].textContent=values[next][i];
   if(!exiting){const slot=slots[next][i];target(t,{x:w/2-gridWidth/2+(slot%2)*(cell+12),y:h/2-33.6+Math.floor(slot/2)*33.6,w:cell,h:33.6,opacity:1},immediate)}
   else{const right=i===1||i===3,bottom=i>=2;target(t,{x:right?w+64-25.445:-64,y:bottom?h+64-33.6:-64,w:25.445,h:33.6,opacity:0},immediate)}
  });
  target(copyrightTrack,{x:exiting?-160:64,y:exiting?-105:64},immediate);
  target(aboutTrack,{x:exiting?w+2:w-64-240,y:exiting?-73:64},immediate);
  const count=Math.min(4,next+1),serviceHeight=count*16.8+(count-1)*2;
  target(servicesTrack,{x:exiting?-240:64,y:exiting?h+73-serviceHeight:h-64-serviceHeight,h:serviceHeight},immediate);
  serviceTracks.forEach((t,i)=>target(t,{x:i<count?0:-200,y:Math.min(i,count-1)*18.8},immediate));
  const graphHeight=next===0?1:25,loadingHeight=graphHeight+18.8;
  target(loadingTrack,{x:exiting?w:w-pad-160,y:exiting?h+43-loadingHeight:h-pad-loadingHeight,h:loadingHeight},immediate);
  lineTracks.forEach((t,i)=>target(t,{w:LINE_WIDTHS[next][i]},immediate));
  barTracks.forEach((t,i)=>target(t,{h:BAR_HEIGHTS[next][i]},immediate));
  if(exiting)loader.classList.add('loader-exiting');
 }
 const r1=(-80+Math.sqrt(4400))/2,r2=(-80-Math.sqrt(4400))/2;
 function update(dt){for(const t of tracks){for(const k in t.current){const error=t.current[k]-t.target[k],v=t.velocity[k],a=(v-r2*error)/(r1-r2),b=(r1*error-v)/(r1-r2);t.current[k]=t.target[k]+a*Math.exp(r1*dt)+b*Math.exp(r2*dt);t.velocity[k]=a*r1*Math.exp(r1*dt)+b*r2*Math.exp(r2*dt)}t.render(t.el,t.current)}}
 setPhase(0,true);update(0);
 const resize=()=>{if(!finished){setPhase(phase,true);update(0)}};addEventListener('resize',resize);
 Promise.all([document.fonts.load('700 24px LoaderSpace'),document.fonts.load('500 12px LoaderInter')]).catch(()=>{}).then(()=>{
  const started=performance.now();let previous=started;
  function tick(now){
   if(finished)return;const elapsed=now-started;let cursor=previous;
   while(phase<5&&started+(phase+1)*800<=now){const boundary=started+(phase+1)*800;update(Math.max(0,(boundary-cursor)/1000));cursor=boundary;setPhase(phase+1)}
   update(Math.max(0,(now-cursor)/1000));previous=now;
   if(elapsed<5400)requestAnimationFrame(tick);
   else{finished=true;removeEventListener('resize',resize);loader.hidden=true;loader.dataset.phase='complete';onComplete()}
  }
  requestAnimationFrame(tick);
 });
}
