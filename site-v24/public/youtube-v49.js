(()=>{
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 let root=null,resize=null,entrances=null,loader=null,playback=null,manualPause=false;
 const active=new Set(),states=new Map();
 const blocked=()=>reduced.matches||manualPause||document.hidden||!root?.isConnected;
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
 function size(){const stage=root?.querySelector('.yt49-stage');if(stage?.isConnected){stage.style.setProperty('--yt49-scale',String(stage.clientWidth/1920));root.querySelectorAll('[data-yt49-font]').forEach(n=>n.style.fontSize=n.dataset.yt49Font)}}
 function freeze(){for(const v of active){if(blocked()){v.pause();preview(v)}else play(v)}}
 function dispose(){resize?.disconnect();entrances?.disconnect();loader?.disconnect();playback?.disconnect();for(const [v,s] of states){v.pause();for(const [event,handler] of s.listeners)v.removeEventListener(event,handler)}active.clear();states.clear();root=null}
 function mount(next){
  if(root===next){size();return}dispose();root=next;manualPause=false;size();resize=new ResizeObserver(size);resize.observe(root);
  if(!reduced.matches){root.classList.add('yt49-ready');entrances=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){e.target.classList.add('is-shown');entrances.unobserve(e.target)}},{threshold:0,rootMargin:'0px 0px -3% 0px'});root.querySelectorAll('.yt49-enter').forEach(n=>entrances.observe(n))}
  loader=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){load(e.target);loader.unobserve(e.target)}},{rootMargin:'700px 0px'});
  // Entry is relative to the smaller of the viewport and media height. Tall sections can always start.
  playback=new IntersectionObserver(entries=>{for(const e of entries){const required=Math.min(e.boundingClientRect.height,e.rootBounds?.height||innerHeight)*.15;if(e.isIntersecting&&e.intersectionRect.height>=required)enter(e.target);else if(!e.isIntersecting)leave(e.target)}},{threshold:[0,.025,.05,.1,.15]});
  root.querySelectorAll('[data-yt49-video]').forEach(video=>{
   video.muted=true;const state={revision:0,restart:true,listeners:[]};states.set(video,state);
   const listen=(event,handler)=>{video.addEventListener(event,handler);state.listeners.push([event,handler])};
   listen('loadeddata',()=>play(video));listen('canplay',()=>{if(video.paused)play(video)});
   listen('playing',()=>{const revision=state.revision;const show=()=>{if(state.revision===revision&&active.has(video)&&!blocked()&&!video.paused)video.classList.add('is-playing')};if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(show);else show()});
   for(const event of ['waiting','stalled','error'])listen(event,()=>preview(video));
   loader.observe(video);playback.observe(video);
  });
  root.querySelector('.yt49-motion-toggle')?.addEventListener('click',event=>{manualPause=!manualPause;event.currentTarget.setAttribute('aria-pressed',String(manualPause));event.currentTarget.textContent=manualPause?'유튜브 뮤직 모션 재생하기':'유튜브 뮤직 모션 일시정지';freeze()});
 }
 addEventListener('resize',size);document.addEventListener('visibilitychange',()=>{if(root)freeze()});reduced.addEventListener('change',()=>{if(reduced.matches)root?.classList.remove('yt49-ready');if(root)freeze()});
 // Navigation replaces the detail page; stop detached media immediately.
 new MutationObserver(()=>{if(root&&!root.isConnected)dispose()}).observe(document.documentElement,{childList:true,subtree:true});
 window.youtubePortfolioV49={mount};
})();
