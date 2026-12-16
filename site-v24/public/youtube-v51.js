(()=>{
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 let root=null,resize=null,entrances=null,loader=null,playback=null,manualPause=false,frame=0;
 const active=new Set(),states=new Map();
 const blocked=s=>manualPause||document.hidden||!root?.isConnected||(reduced.matches&&!s.userPlay);
 function preview(video){video.classList.remove('is-playing')}
 function load(video){if(!video.getAttribute('src')){video.src=video.dataset.src;video.load()}}
 function offer(video){const s=states.get(video);if(s&&active.has(video)&&!manualPause){s.button.hidden=false}}
 function reveal(video,revision){
  const s=states.get(video);if(!s||s.revision!==revision||!active.has(video)||video.paused||video.readyState<2||blocked(s))return;
  // 'playing' and timeupdate are also used: a delayed frame callback must not leave a moving video invisible.
  video.classList.add('is-playing');s.button.hidden=true;clearTimeout(s.watchdog);s.watchdog=0;
 }
 function retry(video){const s=states.get(video);if(!s||!active.has(video))return;clearTimeout(s.retry);s.retry=setTimeout(()=>play(video),700)}
 function play(video,gesture=false){
  const s=states.get(video);if(!s||!active.has(video))return;
  if(gesture){s.userPlay=true;video.classList.add('is-user-playing')}
  if(blocked(s)){if(reduced.matches&&!manualPause)offer(video);return}
  load(video);if(video.readyState<2&&!gesture)return;if(s.pending)return;
  if(s.restart&&video.readyState>=1){try{video.currentTime=0;s.restart=false}catch{}}
  const revision=s.revision;s.pending=true;
  try{
   const attempt=video.play();
   Promise.resolve(attempt).then(()=>{
    if(states.get(video)!==s)return;s.pending=false;
    if(s.revision!==revision||!active.has(video)||blocked(s)){video.pause();return}
    reveal(video,revision);
    if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(()=>reveal(video,revision));
   }).catch(error=>{
    if(states.get(video)!==s)return;s.pending=false;preview(video);
    if(error.name==='AbortError'){retry(video);return}
    offer(video);
   });
  }catch{s.pending=false;offer(video)}
 }
 function enter(video){
  const s=states.get(video);if(!s||active.has(video))return;
  s.revision++;s.restart=true;s.userPlay=false;video.classList.remove('is-user-playing');preview(video);active.add(video);play(video);
  s.watchdog=setTimeout(()=>{if(active.has(video)&&!manualPause){if(video.paused)play(video);if(video.paused||video.readyState<2)offer(video)}},2000);
 }
 function leave(video){
  const s=states.get(video);if(s){s.revision++;s.restart=true;s.userPlay=false;clearTimeout(s.retry);clearTimeout(s.watchdog);s.button.hidden=true}
  active.delete(video);video.pause();video.classList.remove('is-user-playing');preview(video);
 }
 function reconcile(){
  frame=0;if(!root?.isConnected)return;
  for(const [video] of states){
   const r=video.getBoundingClientRect(),height=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0));
   if(r.height<=0||r.width<=0){leave(video);continue}
   if(r.bottom>=-700&&r.top<=innerHeight+700)load(video);
   if(height>=Math.min(r.height,innerHeight)*.15)enter(video);else if(height<=0)leave(video);
  }
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(reconcile)}
 function size(){
  const stage=root?.querySelector('.yt49-stage');if(!stage?.isConnected)return;
  stage.style.setProperty('--yt49-scale',String(stage.clientWidth/1920));root.querySelectorAll('[data-yt49-font]').forEach(n=>n.style.fontSize=n.dataset.yt49Font);schedule();
 }
 function freeze(){for(const v of active){const s=states.get(v);if(blocked(s)){v.pause();preview(v)}else play(v)}}
 function dispose(){
  resize?.disconnect();entrances?.disconnect();loader?.disconnect();playback?.disconnect();cancelAnimationFrame(frame);frame=0;
  for(const [v,s] of states){v.pause();clearTimeout(s.retry);clearTimeout(s.watchdog);for(const [event,handler] of s.listeners)v.removeEventListener(event,handler);s.button.remove()}
  active.clear();states.clear();root=null;
 }
 function mount(next){
  if(root===next){size();schedule();return}dispose();root=next;manualPause=false;size();resize=new ResizeObserver(size);resize.observe(root);
  if(!reduced.matches){root.classList.add('yt49-ready');entrances=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){e.target.classList.add('is-shown');entrances.unobserve(e.target)}},{threshold:0,rootMargin:'0px 0px -3% 0px'});root.querySelectorAll('.yt49-enter').forEach(n=>entrances.observe(n))}
  loader=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting)load(e.target)},{rootMargin:'700px 0px'});
  playback=new IntersectionObserver(schedule,{threshold:[0,.025,.05,.1,.15,.3,.5,1]});
  root.querySelectorAll('[data-yt49-video]').forEach(video=>{
   video.muted=true;video.defaultMuted=true;video.playsInline=true;
   const button=document.createElement('button');button.type='button';button.className='yt51-play';button.hidden=true;button.textContent='▶ 영상 재생';button.setAttribute('aria-label',video.getAttribute('aria-label')+' 재생');video.parentElement.append(button);
   const s={revision:0,restart:true,pending:false,userPlay:false,button,retry:0,watchdog:0,listeners:[]};states.set(video,s);
   const listen=(event,handler)=>{video.addEventListener(event,handler);s.listeners.push([event,handler])};
   button.addEventListener('click',()=>{if(!active.has(video))active.add(video);manualPause=false;button.hidden=true;play(video,true)});
   listen('loadedmetadata',()=>{if(active.has(video)&&s.restart){try{video.currentTime=0;s.restart=false}catch{}}});
   listen('loadeddata',()=>play(video));listen('canplay',()=>{if(video.paused)play(video)});
   listen('play',()=>{if(!active.has(video)||blocked(s))video.pause()});
   listen('playing',()=>reveal(video,s.revision));listen('timeupdate',()=>reveal(video,s.revision));
   listen('pause',()=>{if(active.has(video)&&!blocked(s))retry(video)});
   for(const event of ['waiting','stalled'])listen(event,()=>{if(!video.classList.contains('is-playing'))preview(video);retry(video)});
   listen('error',()=>{preview(video);offer(video)});loader.observe(video);playback.observe(video);
  });
  root.querySelector('.yt49-motion-toggle')?.addEventListener('click',event=>{manualPause=!manualPause;event.currentTarget.setAttribute('aria-pressed',String(manualPause));event.currentTarget.textContent=manualPause?'유튜브 뮤직 모션 재생하기':'유튜브 뮤직 모션 일시정지';freeze()});
  reconcile();
 }
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',size);addEventListener('pageshow',()=>{if(root){size();reconcile();freeze()}});
 document.addEventListener('visibilitychange',()=>{if(root){reconcile();freeze()}});
 reduced.addEventListener('change',()=>{if(reduced.matches)root?.classList.remove('yt49-ready');if(root)freeze()});
 new MutationObserver(()=>{if(root&&!root.isConnected)dispose()}).observe(document.documentElement,{childList:true,subtree:true});
 window.youtubePortfolioV49={mount};
})();
