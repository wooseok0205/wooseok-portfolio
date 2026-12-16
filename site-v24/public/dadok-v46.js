(()=>{
 const reduce=matchMedia('(prefers-reduced-motion:reduce)');
 let root=null,resizeObserver=null,loadObserver=null,playObserver=null,manualPause=false;
 const active=new Set(),states=new Map();
 const blocked=()=>reduce.matches||manualPause||document.hidden;
 function preview(video){video.classList.remove('is-playing')}
 function load(video){if(!video.getAttribute('src')){video.src=video.dataset.src;video.load()}}
 function play(video){
  const state=states.get(video);if(!state||!active.has(video)||blocked())return;
  load(video);if(video.readyState<2)return;
  if(state.restart){video.currentTime=0;state.restart=false}
  const revision=state.revision;
  video.play().then(()=>{
   const reveal=()=>{if(states.get(video)?.revision===revision&&active.has(video)&&!video.paused&&!blocked())video.classList.add('is-playing')};
   if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(reveal);else reveal();
  }).catch(()=>preview(video));
 }
 function enter(video){const s=states.get(video);if(!s||active.has(video))return;s.revision++;s.restart=true;preview(video);active.add(video);play(video)}
 function leave(video){const s=states.get(video);if(s){s.revision++;s.restart=true}active.delete(video);video.pause();preview(video)}
 function size(){if(!root?.isConnected)return;root.style.setProperty('--dadok-scale',String(root.clientWidth/1920));root.querySelectorAll('[data-dadok-font]').forEach(n=>n.style.fontSize=n.dataset.dadokFont)}
 function freeze(){for(const v of active){if(blocked()){v.pause();preview(v)}else play(v)}}
 function dispose(){resizeObserver?.disconnect();loadObserver?.disconnect();playObserver?.disconnect();for(const [v,s] of states){v.pause();for(const [event,handler] of s.listeners)v.removeEventListener(event,handler)}active.clear();states.clear();root=null}
 function mount(next){
  if(root===next){size();return}dispose();root=next;manualPause=false;size();resizeObserver=new ResizeObserver(size);resizeObserver.observe(root);
  loadObserver=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){load(e.target);loadObserver.unobserve(e.target)}},{rootMargin:'600px 0px'});
  playObserver=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting&&e.intersectionRatio>=.15)enter(e.target);else if(!e.isIntersecting)leave(e.target)}},{threshold:[0,.15]});
  root.querySelectorAll('[data-dadok-video]').forEach(video=>{
   video.muted=true;const state={revision:0,restart:true,listeners:[]};states.set(video,state);
   const listen=(event,handler)=>{video.addEventListener(event,handler);state.listeners.push([event,handler])};
   listen('loadeddata',()=>play(video));listen('canplay',()=>{if(video.paused)play(video)});
   listen('playing',()=>{const revision=state.revision;const show=()=>{if(state.revision===revision&&active.has(video)&&!blocked()&&!video.paused)video.classList.add('is-playing')};if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(show);else show()});
   for(const event of ['waiting','stalled','error'])listen(event,()=>preview(video));
   loadObserver.observe(video);playObserver.observe(video);
  });
  const toggle=root.querySelector('.dadok-motion-toggle');toggle?.addEventListener('click',()=>{manualPause=!manualPause;toggle.setAttribute('aria-pressed',String(manualPause));toggle.textContent=manualPause?'다독 모션 재생하기':'다독 모션 일시정지';freeze()});
 }
 addEventListener('resize',size);document.addEventListener('visibilitychange',()=>{if(root)freeze()});reduce.addEventListener('change',()=>{if(root)freeze()});
 window.dadokPortfolio={mount};
})();
