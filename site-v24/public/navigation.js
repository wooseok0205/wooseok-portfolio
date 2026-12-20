// Static HTML pages with progressive enhancement. The audio element stays mounted.
(()=>{
 const surface=document.querySelector('.site-surface'),cache=new Map();
 const routes=new Set(['/','/projects/dadok/','/projects/','/about/','/journal/','/contact/',"/journal/ideas-and-constraints/","/journal/team-and-personal-projects/","/journal/design-and-user-experience/","/journal/beyond-art/","/projects/youtube-music/","/projects/sea-life/","/projects/livart/"]);
 let busy=false,pending=null,index=history.state?.index||0;
 history.scrollRestoration='manual';
 history.replaceState({...history.state,index,scroll:scrollY},'');
 function canonical(url){const u=new URL(url,location.href);if(u.pathname.endsWith('/index.html'))u.pathname=u.pathname.slice(0,-10);return u}
 function eligible(a){if(!a||a.target||a.hasAttribute('download')||a.closest('.page-snapshot'))return null;const u=canonical(a.href);return u.origin===location.origin&&routes.has(u.pathname)?u:null}
 async function getPage(url){const key=url.pathname;if(cache.has(key))return cache.get(key);const promise=fetch(key,{headers:{Accept:'text/html'}}).then(async r=>{if(!r.ok)throw new Error('Page not found');const doc=new DOMParser().parseFromString(await r.text(),'text/html');const main=doc.querySelector('.site-surface>main'),footer=doc.querySelector('.site-surface>footer');if(!main||!footer)throw new Error('Incomplete page');const styles=[...doc.querySelectorAll('link[rel~=stylesheet][href]')].map(link=>({href:link.getAttribute('href'),url:new URL(link.getAttribute('href'),url).href,media:link.media}));return {main,footer,page:main.dataset.page,title:doc.title,styles}});cache.set(key,promise);try{return await promise}catch(e){cache.delete(key);throw e}}
 // The router keeps the document head and audio alive. Match the destination's
 // stylesheet manifest before swapping its main content (e.g. SEA LIFE's canvas).
 async function preparePageStyles(page){
  let next=null;const loads=[];
  for(const style of [...page.styles].reverse()){
   let link=[...document.querySelectorAll('link[rel~=stylesheet][href]')].find(item=>item.href===style.url);
   if(link){next=link;continue}
   link=document.createElement('link');link.rel='stylesheet';
   link.setAttribute('href',style.href.startsWith('/')?style.href:style.url);
   if(style.media)link.media=style.media;
   const loading=new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>fail(),8000);
    function cleanup(){clearTimeout(timer);link.removeEventListener('load',done);link.removeEventListener('error',fail)}
    function done(){cleanup();resolve()}
    function fail(){cleanup();link.remove();reject(new Error('Stylesheet failed: '+style.url))}
    link.addEventListener('load',done,{once:true});link.addEventListener('error',fail,{once:true});
   });
   loads.push(loading);document.head.insertBefore(link,next);next=link;
  }
  await Promise.all(loads);
 }
 function currentLinks(){const page=document.body.dataset.page;document.querySelectorAll('.primary-nav a,.mobile-menu nav a,.footer-nav a').forEach(a=>{const u=canonical(a.href);if(u.pathname===(page==='home'?'/':'/'+page+'/'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})}
 currentLinks();
 function status(message){const el=document.querySelector('.route-status');el.textContent=message}
 function oldSnapshot(){const box=document.createElement('div');box.className='page-snapshot';box.inert=true;box.setAttribute('aria-hidden','true');const header=surface.querySelector('header').cloneNode(true);const content=document.createElement('div');content.className='snapshot-content';content.style.top=-scrollY+'px';content.append(surface.querySelector('main').cloneNode(true),surface.querySelector('footer').cloneNode(true));box.append(header,content);box.querySelectorAll('[id]').forEach(n=>n.id='snapshot-'+n.id);return box}
 async function warmImages(page){const urls=[...page.main.querySelectorAll('img:not([loading=lazy])')].slice(0,2).map(img=>img.getAttribute('src'));await Promise.race([Promise.all(urls.map(src=>new Promise(resolve=>{const img=new Image();img.onload=img.onerror=resolve;img.src=src;if(img.complete)resolve()}))),new Promise(resolve=>setTimeout(resolve,1200))])}
 async function navigate(url,{pop=false,restore=0,nextIndex=null}={}){
  if(busy){pending={url,options:{pop,restore,nextIndex}};return}
  if(url.pathname===location.pathname&&!pop){window.portfolio.closeMenu();window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});return}
  busy=true;status('페이지를 불러오는 중입니다.');
  try{
   const page=await getPage(url);await Promise.all([preparePageStyles(page),warmImages(page)]);
   const backward=pop&&nextIndex<index;
   const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
   window.portfolio.closeMenu();window.portfolio.stopScroll();document.body.classList.add('routing');
   document.documentElement.dataset.navDirection=backward?'back':'forward';
   const useNative=typeof document.startViewTransition==='function'&&!reduce;
   const snapshot=!useNative&&!reduce?oldSnapshot():null;
   const update=()=>{
    if(!pop){history.replaceState({...history.state,scroll:scrollY},'');history.pushState({index:++index,scroll:0},'',url.pathname+url.search+url.hash)}else index=nextIndex??index;
    surface.querySelector('main').replaceWith(page.main.cloneNode(true));surface.querySelector('footer').replaceWith(page.footer.cloneNode(true));
    document.title=page.title;document.body.dataset.page=page.page;document.body.classList.remove('reference-intro','booting');document.body.classList.add('loaded');
    document.querySelector('.loader')?.remove();
    window.scrollTo(0,pop?restore:0);window.portfolio.mount();currentLinks();
    const target=[...surface.querySelectorAll('main h1')].find(el=>el.getClientRects().length)||surface.querySelector('main');target.setAttribute('tabindex','-1');target.focus({preventScroll:true});
   };
   if(useNative){const transition=document.startViewTransition(update);await transition.finished.catch(()=>{})}
   else if(snapshot){update();document.body.append(snapshot);const amount=backward?-100:100;const timing={duration:850,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'};const outgoing=snapshot.animate([{transform:'translateX(0)'},{transform:`translateX(${-amount}%)`}],timing);const incoming=surface.animate([{transform:`translateX(${amount}vw)`},{transform:'translateX(0)'}],timing);await Promise.allSettled([outgoing.finished,incoming.finished]);outgoing.cancel();incoming.cancel();snapshot.remove()}
   else update();
   status(page.title+' 페이지로 이동했습니다.');
  }catch(error){status('페이지를 불러오지 못했습니다. 다시 눌러 주세요.');const el=document.createElement('p');el.className='route-failure';el.setAttribute('role','alert');el.textContent='페이지를 불러오지 못했습니다. 다시 눌러 주세요.';document.body.append(el);setTimeout(()=>el.remove(),4000)}
  finally{document.body.classList.remove('routing');busy=false;if(pending){const next=pending;pending=null;navigate(next.url,next.options)}}
 }
 document.addEventListener('click',event=>{if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;const a=event.target.closest('a');const url=eligible(a);if(!url)return;if(url.pathname===location.pathname&&url.hash)return;event.preventDefault();navigate(url)});
 document.addEventListener('pointerover',event=>{const a=event.target.closest('a'),url=eligible(a);if(url&&url.pathname!==location.pathname)getPage(url).catch(()=>{})},{passive:true});
 document.addEventListener('focusin',event=>{const url=eligible(event.target.closest('a'));if(url&&url.pathname!==location.pathname)getPage(url).catch(()=>{})});
 addEventListener('popstate',event=>navigate(canonical(location.href),{pop:true,restore:event.state?.scroll||0,nextIndex:event.state?.index||0}));
 let scrollTimer;addEventListener('scroll',()=>{clearTimeout(scrollTimer);scrollTimer=setTimeout(()=>{if(!busy)history.replaceState({...history.state,index,scroll:scrollY},'')},120)},{passive:true});
 addEventListener('wheel',e=>{if(busy&&document.body.classList.contains('routing'))e.preventDefault()},{passive:false});
 addEventListener('touchmove',e=>{if(busy&&document.body.classList.contains('routing'))e.preventDefault()},{passive:false});
})();
