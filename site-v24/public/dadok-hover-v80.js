(()=>{
 const selector='main[data-home-revision] .project.dadok,main.projects-list-v50 .project50-card.dadok';
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const states=new Map();let loader=null;
 function load(s){
  if(s.follow&&!s.follow.src&&!reduced.matches)s.follow.src='/assets/dadok-hover-v52/second80.mp4';
  if(!s.video.getAttribute('src')){s.video.src='/assets/dadok-hover-v52/motion.mp4';s.video.load()}}
 function show(s,withFrame){if(!s.active||!s.card.isConnected||document.hidden)return;s.video.classList.toggle('has-frame',withFrame);s.layer.classList.add('is-visible')}
 function play(s){
  if(!s.active||!s.card.isConnected||document.hidden)return;
  if(reduced.matches){show(s,false);return}
  load(s);if(s.reset&&s.video.readyState>=1){s.video.currentTime=0;s.reset=false}
  if(s.video.readyState<2||s.pending)return;
  const revision=s.revision;s.pending=true;
  s.video.play().then(()=>{
   s.pending=false;if(!s.active||revision!==s.revision||!s.card.isConnected){s.video.pause();if(s.active&&s.card.isConnected)play(s);return}
   show(s,true);if(s.video.requestVideoFrameCallback)s.video.requestVideoFrameCallback(()=>{if(revision===s.revision)show(s,true)});
  }).catch(()=>{s.pending=false;if(revision===s.revision)show(s,false);else if(s.active)play(s)});
 }
 function scheduleFollow(s){
  if(!s.follow||reduced.matches)return;
  const rev=s.revision;
  s.timer=setTimeout(()=>{
   const v=s.follow;
   if(!s.active||rev!==s.revision||reduced.matches)return;
   v.currentTime=0;
   v.play().then(()=>{
    if(!s.active||rev!==s.revision||reduced.matches)return;
    v.classList.add('active80');
   }).catch(()=>v.classList.remove('active80'));
  },2000);
 }
 function stopFollow(s){
  clearTimeout(s.timer);
  if(s.follow){s.follow.pause();s.follow.classList.remove('active80')}
 }
 function activate(s){if(s.active)return;clearTimeout(s.stop);s.active=true;s.reset=true;s.revision++;play(s);scheduleFollow(s)}
 function deactivate(s){
  stopFollow(s);s.active=false;s.revision++;s.layer.classList.remove('is-visible');clearTimeout(s.stop);
  s.stop=setTimeout(()=>{if(!s.active)s.video.pause()},220);
 }
 function bind(card){
  const layer=document.createElement('span');layer.className='dadok-hover-v52';layer.setAttribute('aria-hidden','true');
  const poster=document.createElement('img');poster.src='/assets/dadok-hover-v52/poster.jpg';poster.alt='';poster.decoding='async';
  const video=document.createElement('video');video.muted=true;video.defaultMuted=true;video.loop=true;video.playsInline=true;video.preload='auto';video.setAttribute('muted','');video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');video.setAttribute('disablepictureinpicture','');video.tabIndex=-1;
  layer.append(poster,video);card.append(layer);
  const s={card,layer,video,active:false,hovered:false,focused:false,reset:true,pending:false,revision:0,stop:0,listeners:[]};if(card.closest('#projects')&&card.matches('.project.dadok')){
   const follow=video.cloneNode(false);
   follow.className='follow80';
   follow.muted=true;
   layer.append(follow);
   s.follow=follow;
  }
  states.set(card,s);
  const listen=(node,type,handler)=>{node.addEventListener(type,handler);s.listeners.push([node,type,handler])};
  const update=()=>{if(s.hovered||s.focused)activate(s);else deactivate(s)};
  listen(card,'pointerenter',event=>{if(event.pointerType==='touch')return;s.hovered=true;update()});
  listen(card,'pointerleave',()=>{s.hovered=false;update()});listen(card,'pointercancel',()=>{s.hovered=false;update()});
  listen(card,'focusin',()=>{s.focused=true;update()});listen(card,'focusout',event=>{if(!card.contains(event.relatedTarget)){s.focused=false;update()}});
  listen(video,'loadedmetadata',()=>{if(s.active&&s.reset){video.currentTime=0;s.reset=false}});
  listen(video,'loadeddata',()=>play(s));listen(video,'canplay',()=>{if(video.paused)play(s)});
  listen(video,'playing',()=>show(s,true));listen(video,'timeupdate',()=>{if(!video.paused)show(s,true)});
  listen(video,'error',()=>show(s,false));
  loader.observe(card);if(card.matches(':hover')&&matchMedia('(hover:hover)').matches){s.hovered=true;activate(s)}
 }
 function unbind(s){stopFollow(s);clearTimeout(s.stop);s.video.pause();loader?.unobserve(s.card);for(const [node,type,fn] of s.listeners)node.removeEventListener(type,fn);s.layer.remove();states.delete(s.card)}
 function mount(){
  if(!loader)loader=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){const s=states.get(e.target);if(s){load(s);loader.unobserve(e.target)}}},{rootMargin:'600px 0px'});
  for(const [card,s] of states)if(!card.isConnected)unbind(s);
  document.querySelectorAll(selector).forEach(card=>{if(!states.has(card))bind(card)});
 }
 document.addEventListener('visibilitychange',()=>{for(const s of states.values()){if(document.hidden){deactivate(s);s.video.pause()}else if(s.hovered||s.focused)activate(s)}});
 addEventListener('blur',()=>{for(const s of states.values()){s.hovered=false;s.focused=false;deactivate(s);s.video.pause()}});
 reduced.addEventListener('change',()=>{for(const s of states.values())if(s.active){stopFollow(s);s.video.pause();play(s);scheduleFollow(s)}});
 window.dadokHoverV52={mount};
})();
