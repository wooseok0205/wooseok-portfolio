(()=>{
 const duration=17.64,reduce=matchMedia('(prefers-reduced-motion:reduce)');
 let root=null,resizeObserver=null,videoObserver=null,epoch=0,pausedAt=0,pausedTotal=0,manualPause=false,raf=0;
 const active=new Set();
 const phase=()=>epoch?((performance.now()-epoch-pausedTotal-(pausedAt?performance.now()-pausedAt:0))/1000)%duration:0;
 function sync(video){if(video.readyState>=2&&Math.abs(video.currentTime-phase())>.25)video.currentTime=Math.min(phase(),Math.max(0,video.duration-.05))}
 function tick(){raf=0;if(!root?.isConnected){dispose();return}for(const video of active)if(!video.paused)sync(video);if(active.size&&!reduce.matches&&!manualPause&&!document.hidden)raf=requestAnimationFrame(tick)}
 function play(video){if(reduce.matches||manualPause||document.hidden)return;if(!epoch){epoch=performance.now();pausedTotal=0;pausedAt=0}const run=()=>{if(!active.has(video))return;sync(video);video.play().catch(()=>{});if(!raf)raf=requestAnimationFrame(tick)};if(!video.getAttribute('src')){video.src=video.dataset.src;video.load()}if(video.readyState>=2)run();else video.addEventListener('loadeddata',run,{once:true})}
 function size(){if(!root?.isConnected)return;root.style.setProperty('--dadok-scale',String(root.clientWidth/1920));root.querySelectorAll('[data-dadok-font]').forEach(n=>n.style.fontSize=n.dataset.dadokFont)}
 function dispose(){if(raf)cancelAnimationFrame(raf);raf=0;resizeObserver?.disconnect();videoObserver?.disconnect();for(const v of active)v.pause();active.clear();root=null}
 function freeze(on){if(on&&!pausedAt)pausedAt=performance.now();else if(!on&&pausedAt){pausedTotal+=performance.now()-pausedAt;pausedAt=0}for(const v of active)on?v.pause():play(v)}
 function mount(next){if(root===next){size();return}dispose();root=next;epoch=0;pausedAt=0;pausedTotal=0;manualPause=false;size();resizeObserver=new ResizeObserver(size);resizeObserver.observe(root);videoObserver=new IntersectionObserver(entries=>{for(const e of entries){const video=e.target;if(e.isIntersecting){active.add(video);play(video)}else{active.delete(video);video.pause()}}},{rootMargin:'100px 0px',threshold:0});root.querySelectorAll('[data-dadok-video]').forEach(v=>{v.muted=true;videoObserver.observe(v)});const toggle=root.querySelector('.dadok-motion-toggle');toggle.addEventListener('click',()=>{manualPause=!manualPause;toggle.setAttribute('aria-pressed',String(manualPause));toggle.textContent=manualPause?'다독 모션 재생하기':'다독 모션 일시정지';freeze(manualPause||reduce.matches||document.hidden)})}
 addEventListener('resize',size);document.addEventListener('visibilitychange',()=>{if(root)freeze(document.hidden||manualPause||reduce.matches)});reduce.addEventListener('change',()=>{if(root)freeze(reduce.matches||manualPause||document.hidden)});
 window.dadokPortfolio={mount};
})();
