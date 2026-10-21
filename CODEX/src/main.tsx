import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'

const asset = (name: string) => `${import.meta.env.BASE_URL}assets/web-frames/${name}.png`
const navigation = [['home', 'Home'], ['about', 'About'], ['projects', 'Selected Projects'], ['gallery', 'Image Gallery'], ['contact', 'Next Chapter']] as const
const projects = [
  { title: 'Brand Philosophy', image: 'project-philosophy', label: '01', alt: '푸른 하늘 아래 데님 모자를 쓴 여성의 여름 패션 포트레이트' },
  { title: 'Art & Logic', image: 'project-logic', label: '02', alt: '햇빛을 받아 반짝이는 푸른 바다의 물결' },
  { title: 'Lasting Connection', image: 'project-connection', label: '03', alt: '밝은 곡선 벽을 배경으로 천을 휘날리며 걸어가는 인물' },
]
const gallery = [
  { title: 'Campaign Imagery', image: 'gallery-campaign', label: '01 / CAMPAIGN', alt: '햇빛이 비쳐 섬세한 결이 드러나는 붉은 꽃잎', crop: true },
  { title: 'Visual Experiments', image: 'gallery-experiments', label: '02 / Visual Experiments', alt: '바닷가에서 빨간 모자와 흰 티셔츠를 입고 앉아 있는 여성', crop: false },
  { title: 'Editorial Visuals', image: 'gallery-editorial', label: '03 / Editorial', alt: '반짝이는 바다를 배경으로 흐릿하게 보이는 인물의 실루엣', crop: false },
  { title: 'OBJECTS', image: 'gallery-objects', label: '04 / OBJECTS', alt: '푸른 하늘 아래 베이지색 건축물과 물 위에 드리운 야자수 그림자', crop: false },
]
function AnimatedText({ text }: { text: string }) {
  return <span className="animated-text" aria-label={text}>{Array.from(text).map((letter, i) => <span aria-hidden="true" key={i} style={{ '--letter': i } as React.CSSProperties}>{letter === ' ' ? '\u00a0' : letter}</span>)}</span>
}
function RollingText({ text }: { text: string }) {
  return <span className="rolling-text"><span>{text}</span><span aria-hidden="true">{text}</span></span>
}
type Work = { title: string; image: string; label: string; alt: string; crop?: boolean }

function SectionHeader({ number, label, aside }: { number: string; label: string; aside: string }) {
  return <div className="section-header"><p>{number} / {label}</p><p>{aside}</p></div>
}
function WorkCard({ item, variant, onOpen }: { item: Work; variant: 'project' | 'gallery'; onOpen: (item: Work) => void }) {
  return <button className={`work-card reveal ${variant}-card`} onClick={() => onOpen(item)} aria-label={`${item.title} 이미지 크게 보기`}>
    <div className={`work-image ${item.crop ? 'campaign-crop' : ''}`}>
      <img src={asset(item.image)} alt={item.alt} loading="lazy" decoding="async" />
      <span className="view-image" aria-hidden="true">↗</span>
    </div>
    <div className="work-caption"><h3><RollingText text={item.title} /></h3><span>{item.label}</span></div>
  </button>
}
// A short, low-opacity echo; the native cursor remains visible.
function CursorTrail() {
  const trail = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = trail.current
    if (!root) return
    const eligible = matchMedia('(min-width: 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
    const dots = [...root.querySelectorAll<HTMLElement>('span')]
    const points = dots.map(() => ({ x: 0, y: 0 }))
    let x = 0, y = 0, frame = 0, previous = 0, lastMove = 0, active = false
    const clear = () => {
      cancelAnimationFrame(frame)
      frame = 0; previous = 0; active = false
      dots.forEach(dot => { dot.style.opacity = '0' })
    }
    const draw = (time: number) => {
      const dt = Math.min(time - (previous || time - 16), 48)
      previous = time
      const fade = Math.max(0, 1 - Math.max(0, time - lastMove - 65) / 280)
      points.forEach((point, i) => {
        const target = i ? points[i - 1] : { x, y }
        const blend = 1 - Math.exp(-dt / (i ? 45 : 24))
        point.x += (target.x - point.x) * blend
        point.y += (target.y - point.y) * blend
        dots[i].style.transform = `translate3d(${point.x.toFixed(2)}px,${point.y.toFixed(2)}px,0) translate(-50%,-50%)`
        dots[i].style.opacity = `${fade * (.18 - i * .026)}`
      })
      if (fade > 0) frame = requestAnimationFrame(draw)
      else { frame = 0; previous = 0; active = false }
    }
    const move = (event: PointerEvent) => {
      if (!eligible.matches || event.pointerType !== 'mouse') return
      x = event.clientX; y = event.clientY
      lastMove = performance.now()
      if (!active) { points.forEach(point => { point.x = x; point.y = y }); active = true }
      if (!frame) frame = requestAnimationFrame(draw)
    }
    const visibility = () => { if (document.hidden) clear() }
    const configure = () => {
      clear()
      window.removeEventListener('pointermove', move)
      if (eligible.matches) window.addEventListener('pointermove', move, { passive: true })
    }
    configure()
    eligible.addEventListener('change', configure)
    document.documentElement.addEventListener('pointerleave', clear)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('blur', clear)
    return () => {
      clear()
      eligible.removeEventListener('change', configure)
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', clear)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('blur', clear)
    }
  }, [])
  return <div ref={trail} className="cursor-trail" aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <span key={i} />)}</div>
}

function App() {
  const [dark, setDark] = useState(false)
  const [menu, setMenu] = useState(false)
  const [preview, setPreview] = useState<Work | null>(null)
  const menuPanel = useRef<HTMLDivElement>(null)
  const navigationRef = useRef<HTMLElement>(null)
  const navMotion = useRef<HTMLDivElement>(null)
  const lightbox = useRef<HTMLDialogElement>(null)
  const hero = useRef<HTMLElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target) }
    }), { threshold: .12 })
    document.querySelectorAll('.reveal, .animated-text, .about-copy').forEach(el => observer.observe(el))
    let frame = 0
    const images = [...document.querySelectorAll<HTMLElement>('.gallery-card .work-image')]
    const update = () => {
      frame = 0
      images.forEach(el => {
        const rect = el.getBoundingClientRect()
        const offset = reduced.matches ? 0 : Math.max(-35, Math.min(35, (innerHeight / 2 - rect.top - rect.height / 2) * .055))
        el.style.setProperty('--image-drift', `${offset}px`)
      })
    }
    const scroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    addEventListener('scroll', scroll, { passive: true })
    addEventListener('resize', scroll)
    reduced.addEventListener('change', update)
    return () => { observer.disconnect(); removeEventListener('scroll', scroll); removeEventListener('resize', scroll); reduced.removeEventListener('change', update); cancelAnimationFrame(frame) }
  }, [])

  useEffect(() => {
    const sections = [...document.querySelectorAll<HTMLElement>('.stack-section')]
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    const measure = () => {
      const main = document.querySelector('.stacked-main')
      let start = (main?.getBoundingClientRect().top || 0) + window.scrollY
      sections.forEach((section, index) => {
        const height = section.getBoundingClientRect().height
        section.dataset.stackStart = `${start}`
        start += height
        // Tall content remains readable before its bottom edge pins to the viewport.
        section.style.setProperty('--pin-top', `${Math.min(0, innerHeight - height)}px`)
        section.style.setProperty('--layer', `${index + 1}`)
      })
      schedule()
    }
    const update = () => {
      frame = 0
      sections.forEach((section, index) => {
        const next = sections[index + 1]
        const cover = next ? Math.max(0, Math.min(1, 1 - next.getBoundingClientRect().top / innerHeight)) : 0
        section.style.setProperty('--cover', `${reduced.matches ? 0 : cover}`)
        section.inert = cover >= 1
      })
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    const resizeObserver = new ResizeObserver(measure)
    sections.forEach(section => resizeObserver.observe(section))
    measure()
    const syncHash = () => {
      const target = sections.find(section => `#${section.id}` === window.location.hash)
      if (target) window.scrollTo({ top: Number(target.dataset.stackStart), behavior: reduced.matches ? 'instant' : 'smooth' })
    }
    if (window.location.hash) syncHash()
    addEventListener('hashchange', syncHash)
    addEventListener('popstate', syncHash)
    addEventListener('resize', measure)
    addEventListener('scroll', schedule, { passive: true })
    reduced.addEventListener('change', schedule)
    return () => {
      resizeObserver.disconnect()
      sections.forEach(section => { section.inert = false })
      removeEventListener('hashchange', syncHash)
      removeEventListener('popstate', syncHash)
      removeEventListener('resize', measure)
      removeEventListener('scroll', schedule)
      reduced.removeEventListener('change', schedule)
      cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    const wrapper = navMotion.current
    const header = navigationRef.current
    if (!wrapper || !header) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let previousY = Math.max(0, window.scrollY)
    let current = parseFloat(wrapper.style.getPropertyValue('--nav-shift')) || 0
    let target = menu || preview ? 0 : current
    let limit = 100, frame = 0, lastTime = 0
    const measure = () => { limit = header.offsetHeight + parseFloat(getComputedStyle(header).top) + 16 }
    const animate = (time: number) => {
      const dt = Math.min(time - (lastTime || time - 16), 64)
      lastTime = time
      const easing = 1 - Math.exp(-dt / (target > current ? 85 : 105))
      current = reduced.matches ? target : current + (target - current) * easing
      const settled = Math.abs(target - current) < .1
      if (settled) current = target
      wrapper.style.setProperty('--nav-shift', `${current.toFixed(2)}px`)
      frame = settled ? 0 : requestAnimationFrame(animate)
      if (settled) lastTime = 0
    }
    const start = () => { if (!frame) frame = requestAnimationFrame(animate) }
    const show = () => { target = 0; start() }
    const scroll = () => {
      const y = Math.max(0, Math.min(window.scrollY, document.documentElement.scrollHeight - innerHeight))
      const delta = y - previousY
      previousY = y
      if (menu || preview || y < 8) { show(); return }
      if (delta < -.35) show()
      else if (delta > .35) { target = Math.max(-limit, Math.min(0, target - delta * 1.15)); start() }
    }
    const resizeObserver = new ResizeObserver(measure)
    resizeObserver.observe(header)
    measure()
    if (menu || preview) show()
    wrapper.addEventListener('focusin', show)
    addEventListener('scroll', scroll, { passive: true })
    addEventListener('resize', measure)
    return () => {
      resizeObserver.disconnect()
      wrapper.removeEventListener('focusin', show)
      removeEventListener('scroll', scroll)
      removeEventListener('resize', measure)
      cancelAnimationFrame(frame)
    }
  }, [menu, preview])

  useEffect(() => {
    const element = hero.current
    const portrait = element?.querySelector<HTMLImageElement>('.hero-portrait')
    if (!element || !portrait) return
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const pointer = matchMedia('(hover: hover) and (pointer: fine)')
    let targetX = 0, targetY = 0, currentX = 0, currentY = 0
    let frame = 0, lastTime = 0
    const animate = (time: number) => {
      const blend = 1 - Math.exp(-Math.min(time - (lastTime || time - 16), 64) / 130)
      lastTime = time
      currentX += (targetX - currentX) * blend
      currentY += (targetY - currentY) * blend
      const settled = Math.abs(targetX - currentX) + Math.abs(targetY - currentY) < .02
      if (settled) { currentX = targetX; currentY = targetY }
      portrait.style.setProperty('--pointer-x', `${currentX.toFixed(3)}px`)
      portrait.style.setProperty('--pointer-y', `${currentY.toFixed(3)}px`)
      frame = settled ? 0 : requestAnimationFrame(animate)
      if (settled) lastTime = 0
    }
    const start = () => { if (!frame) frame = requestAnimationFrame(animate) }
    const move = (event: PointerEvent) => {
      if (motion.matches || !pointer.matches || event.pointerType !== 'mouse') return
      const rect = element.getBoundingClientRect()
      targetX = (Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)) * 2 - 1) * 14
      targetY = (Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)) * 2 - 1) * 10
      start()
    }
    const leave = () => { targetX = 0; targetY = 0; start() }
    const reset = () => {
      cancelAnimationFrame(frame)
      frame = 0; lastTime = 0
      targetX = targetY = currentX = currentY = 0
      portrait.style.setProperty('--pointer-x', '0px')
      portrait.style.setProperty('--pointer-y', '0px')
    }
    element.addEventListener('pointermove', move, { passive: true })
    element.addEventListener('pointerleave', leave)
    window.addEventListener('blur', leave)
    window.addEventListener('resize', reset)
    motion.addEventListener('change', reset)
    pointer.addEventListener('change', reset)
    return () => {
      reset()
      element.removeEventListener('pointermove', move)
      element.removeEventListener('pointerleave', leave)
      window.removeEventListener('blur', leave)
      window.removeEventListener('resize', reset)
      motion.removeEventListener('change', reset)
      pointer.removeEventListener('change', reset)
    }
  }, [])

  useEffect(() => {
    const element = hero.current
    const portrait = element?.querySelector<HTMLImageElement>('.hero-portrait')
    if (!element || !portrait) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0, previous = 0, current = 0, target = 0
    const animate = (time: number) => {
      const dt = Math.min(time - (previous || time - 16), 64)
      previous = time
      current += (target - current) * (1 - Math.exp(-dt / 160))
      const settled = Math.abs(target - current) < .02
      if (settled) current = target
      portrait.style.setProperty('--parallax', `${current.toFixed(3)}px`)
      frame = settled ? 0 : requestAnimationFrame(animate)
      if (settled) previous = 0
    }
    const update = () => {
      const distance = Math.max(0, window.scrollY - Number(element.dataset.stackStart || 0))
      target = reduced.matches ? 0 : Math.min(innerWidth < 768 ? 12 : 24, distance * .035)
      if (reduced.matches) {
        cancelAnimationFrame(frame); frame = 0; previous = 0; current = 0
        portrait.style.setProperty('--parallax', '0px')
      } else if (!frame) frame = requestAnimationFrame(animate)
    }
    update()
    addEventListener('scroll', update, { passive: true })
    addEventListener('resize', update)
    reduced.addEventListener('change', update)
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener('scroll', update)
      removeEventListener('resize', update)
      reduced.removeEventListener('change', update)
      portrait.style.removeProperty('--parallax')
    }
  }, [])

  useEffect(() => {
    if (!menu) return
    menuPanel.current?.querySelector<HTMLAnchorElement>('a')?.focus({ preventScroll: true })
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setMenu(false); trigger.current?.focus() }
    }
    const outside = (event: PointerEvent) => {
      if (!navigationRef.current?.contains(event.target as Node)) setMenu(false)
    }
    document.addEventListener('keydown', keydown)
    document.addEventListener('pointerdown', outside)
    return () => { document.removeEventListener('keydown', keydown); document.removeEventListener('pointerdown', outside) }
  }, [menu])
  useEffect(() => {
    if (preview) lightbox.current?.showModal()
    else lightbox.current?.close()
  }, [preview])
  useEffect(() => {
    document.body.style.overflow = preview ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [preview])

  const closeMenu = () => { setMenu(false); trigger.current?.focus({ preventScroll: true }) }
  const navigateSection = (event: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const section = document.getElementById(id)
    if (!section) return
    event.preventDefault()
    if (menu) closeMenu()
    if (window.location.hash !== `#${id}`) window.history.pushState(null, '', `#${id}`)
    window.scrollTo({ top: Number(section.dataset.stackStart || 0), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }
  const reloadHome = () => {
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
    document.documentElement.style.scrollBehavior = 'auto'
    window.scrollTo(0, 0)
    window.location.reload()
  }
  return <div className={`site ${dark ? 'dark-theme' : ''}`}>
    <CursorTrail />
    <a className="skip-link" href="#about" onClick={event => navigateSection(event, 'about')}>본문 바로가기</a>
    <button className="site-logo" onClick={reloadHome} aria-label="홈페이지 새로고침" title="홈페이지 새로고침"><svg viewBox="105 -1361 2052.6 1361" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet"><path fill="currentColor" transform="translate(0 0) scale(1 -1)" d="M876 1361H1429V437Q1429 216 1328 112Q1217 0 966 0H876ZM105 467H710V0H645Q358 0 232 92Q105 183 105 395Z" /><path fill="currentColor" transform="translate(714.8 0) scale(1 -1)" d="M159 1361H697V0H159Z" /><path fill="currentColor" transform="translate(751.5999999999999 0) scale(1 -1)" d="M853 1361H943Q1311 1361 1382 1112Q1406 1030 1406 924V0H853ZM127 1361H665V0H127Z" /></svg></button>
    <div ref={navMotion} className="navigation-motion">
    <header ref={navigationRef} className={`navigation ${menu ? 'menu-open' : ''}`}>
      <div className="navigation-bar">
      <button className="nav-icon theme-toggle" onClick={() => setDark(value => !value)} aria-label={dark ? '밝은 테마로 전환' : '어두운 테마로 전환'} aria-pressed={dark}><span className={`theme-glyph ${dark ? 'is-dark' : ''}`} aria-hidden="true"><span className="theme-state theme-sun"><span className="sun-glyph">☼</span></span><span className="theme-state theme-moon"><img className="moon-icon" src={`${import.meta.env.BASE_URL}assets/icons/moon-balanced.svg`} width="28" height="28" alt="" /></span></span></button>
      <a className="nav-brand" href="#home" onClick={event => navigateSection(event, 'home')} aria-label="Wooseok Jin, 처음으로">PORTFOLIO</a>
      <button ref={trigger} className="nav-icon menu-toggle" onClick={() => setMenu(!menu)} aria-label={menu ? '메뉴 닫기' : '메뉴 열기'} aria-controls="navigation-panel" aria-expanded={menu}><span /><span /><span /></button>
      </div>
      <div id="navigation-panel" ref={menuPanel} className="navigation-panel" inert={!menu} aria-hidden={!menu}>
        <p>NAVIGATION</p><nav aria-label="주 메뉴">{navigation.map(([id, title]) => <a key={id} href={`#${id}`} onClick={event => navigateSection(event, id)}><RollingText text={title.toUpperCase()} /></a>)}</nav>
        <p className="menu-signature">WOOSEOK JIN.<br /><small>BETWEEN ART &amp; LOGIC</small></p>
      </div>
    </header>
    </div>
    <main className="stacked-main">
      <section id="home" ref={hero} className="hero stack-section" aria-labelledby="hero-title" data-figma-node="7361:258">
        <p className="hero-side-name hero-wooseok">WOOSEOK</p>
        <p className="hero-side-name hero-jin">JIN</p>
        <img className="hero-portrait" src={asset('hero-figma-v3')} alt="빨간 니트를 입고 고개를 돌린 여성의 패션 포트레이트" width="868" height="1024" fetchPriority="high" />
        <div className="hero-copy"><h1 id="hero-title"><AnimatedText text="BETWEEN" /><br /><AnimatedText text="ART & LOGIC" /></h1><p className="hero-tagline reveal">Translating brand philosophy into visual language.</p></div>
        <div className="hero-meta hero-meta-left"><p>01 / PORTFOLIO<br /><br />2026</p></div>
        <div className="hero-meta hero-meta-right"><p>PRODUCT · BX DESIGN</p></div>
      </section>
      <section id="about" className="section about stack-section" aria-labelledby="about-title" data-figma-node="7387:295">
        <SectionHeader number="02" label="PROFILE" aside="BX DESIGNER / WOOSEOK JIN" />
        <h2 id="about-title"><AnimatedText text="About" /></h2>
        <p className="about-copy">브랜드가 가진 아이디어, 철학과 사용자의 경험 사이에서,<br className="desktop-break" /> 감각과 논리를 연결하여 오래 지속되는 브랜드를 제작하며, 사람과 브랜드 사이에 연결을 구성하는 데 중점을 둡니다.</p>
      </section>
      <section id="projects" className="section projects stack-section" aria-labelledby="projects-title" data-figma-node="7355:275">
        <SectionHeader number="03" label="SELECTED PROJECTS" aside="BRAND THINKING · EXPERIENCE · VISUAL LANGUAGE" />
        <h2 id="projects-title"><AnimatedText text="Selected Projects" /></h2>
        <p className="section-description reveal">브랜드의 본질을 발견하고, 경험과 비주얼로 확장한 작업을 담았습니다.</p>
        <div className="project-grid">{projects.map(item => <WorkCard key={item.image} item={item} variant="project" onOpen={setPreview} />)}</div>
      </section>
      <section id="gallery" className="section gallery stack-section" aria-labelledby="gallery-title" data-figma-node="7355:289">
        <SectionHeader number="04" label="IMAGE GALLERY" aside="A VISUAL EXPLORATION" />
        <h2 id="gallery-title"><AnimatedText text="Image Gallery" /></h2>
        <p className="section-description reveal">브랜드의 분위기와 감각을 이미지, 오브젝트, 빛과 움직임으로 탐구합니다.</p>
        <div className="gallery-grid">{[gallery.slice(0, 2), gallery.slice(2)].map((column, index) => <div key={index} className={`gallery-column ${index ? 'offset' : ''}`}>{column.map(item => <WorkCard key={item.image} item={item} variant="gallery" onOpen={setPreview} />)}</div>)}</div>
      </section>
      <section id="contact" className="section cta stack-section" aria-labelledby="cta-title" data-figma-node="7355:328">
        <SectionHeader number="05" label="NEXT CHAPTER" aside="WOOSEOK JIN." />
        <div className="cta-content"><p className="cta-kicker">From thought to experience.</p><h2 id="cta-title"><AnimatedText text="LET’S SHAPE" /><br /><AnimatedText text="WHAT COMES NEXT." /></h2><p className="cta-description">브랜드의 철학을 경험으로 이어갑니다.</p><a className="cta-button" href="#projects" onClick={event => navigateSection(event, 'projects')}><RollingText text="작업 둘러보기" /> <span className="cta-arrow" aria-hidden="true">↗</span></a></div>
        <div className="contact-film" aria-hidden="true"><div className="film-track">{[0,1].map(copy => <div className="film-set" key={copy}>{[...projects, gallery[0], gallery[3]].map(item => <img key={item.image} src={asset(item.image)} alt="" loading="lazy" />)}</div>)}</div></div>
        <footer><p>© 2026 WOOSEOK JIN.</p><p>BETWEEN ART &amp; LOGIC</p><a href="#home" onClick={event => navigateSection(event, 'home')}>BACK TO TOP ↑</a></footer>
      </section>
    </main>
    <dialog ref={lightbox} className="lightbox" aria-labelledby="lightbox-title" onCancel={() => setPreview(null)} onClose={() => setPreview(null)} onClick={e => { if (e.target === e.currentTarget) setPreview(null) }}>
      {preview && <div className="lightbox-panel"><button className="close-button" onClick={() => setPreview(null)} aria-label="확대 이미지 닫기" autoFocus>×</button><img src={asset(preview.image)} alt={preview.alt} /><div className="lightbox-caption"><p>{preview.label}</p><h2 id="lightbox-title">{preview.title}</h2></div></div>}
    </dialog>
  </div>
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>)
