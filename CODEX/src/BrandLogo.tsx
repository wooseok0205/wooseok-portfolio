import { useEffect, useRef } from 'react'

// Exported prototype values are seconds; retain the original precision in milliseconds.
export const LOGO_TRANSITIONS = [
  { from: 'IN', to: 'IN2', duration: 0.39532357454299927 * 1000, delay: 0, easing: 'CUSTOM_SPRING', mass: 10, stiffness: 8000, damping: 750 },
  { from: 'IN2', to: 'IN3', duration: 0.1599999964237213 * 1000, delay: 0.004000000189989805 * 1000, easing: 'EASE_OUT' },
  { from: 'IN3', to: 'IN4', duration: 0.5199999809265137 * 1000, delay: 0.1599999964237213 * 1000, easing: 'LINEAR' },
  { from: 'IN4', to: 'IN', duration: 0, delay: 0.30000001192092896 * 1000, easing: 'INSTANT' },
] as const

type Piece = { x: number; y: number; h: number; rotation: number; sx: number; sy: number; tx: number; ty: number; opacity: number }
const piece = (x: number, y: number, h: number, rotation: number, sx: number, sy: number, tx: number, ty: number, opacity = 1): Piece => ({ x, y, h, rotation, sx, sy, tx, ty, opacity })
// Centers are calculated from Figma's rotated bounds; crop matrices stay in local space.
const pillar = (y: number, h: number, sy: number, ty: number) => piece(198.5, y + h / 2, h, 0, .22440943121910095, sy, .3779527246952057, ty)
const right = (x: number, y: number, h: number, rotation: number, sy: number, ty: number, tx = .6889763474464417) => piece(x, y, h, rotation, .22440946102142334, sy, tx, ty)
const left = (x: number, y: number, h: number, rotation: number, sy: number) => piece(x, y, h, rotation, .24483934044837952, sy, .06224728748202324, .6358381509780884)
const patch = (y: number, h: number, opacity: number) => piece(275.5, y + h / 2, h, 0, 1, 1, 0, 0, opacity)
const STATES: Piece[][] = [
  [pillar(17, 156, .9017341136932373, .09826589375734329), right(275.5, 95, 156, 0, .9017341136932373, .09826589375734329), left(121.5, 141.5, 63, 0, .364161878824234), patch(148, 9, 0)],
  [pillar(0, 173, 1, 0), right(121.5, 86.5, 173, 0, 1, 0), left(275.5, 141.5, 63, 0, .3641618490219116), patch(148, 9, 0)],
  [pillar(16, 141, .8150289058685303, .09248554706573486), right(121.5, 86.5, 141, 180, .8150289058685303, .09249260276556015, .6889532804489136), left(275.5, 133.5, 47, 180, .27167630195617676), patch(148, 9, 1)],
  [pillar(16, 141, .8150289058685303, .09248554706573486), right(121.5, 141.5, 63, 180, .364161878824234, .000007048467523418367, .6889532804489136), left(275.5, 39.5, 47, 180, .27167630195617676), patch(63, 94, 1)],
]
const mix = (a: Piece, b: Piece, t: number): Piece => Object.fromEntries(Object.keys(a).map(key => { const k = key as keyof Piece; return [k, a[k] + (b[k] - a[k]) * t] })) as Piece

function easeOut(x: number) {
  // Figma EASE_OUT = cubic-bezier(0, 0, .58, 1), solved by time, not parameter.
  let lo = 0, hi = 1
  for (let i = 0; i < 24; i++) {
    const t = (lo + hi) / 2
    if (3 * (1 - t) * t * t * .58 + t * t * t < x) lo = t; else hi = t
  }
  const t = (lo + hi) / 2
  return 3 * (1 - t) * t * t + t * t * t
}
function spring(ms: number) {
  const { mass, stiffness, damping } = LOGO_TRANSITIONS[0]
  const alpha = damping / (2 * mass), omega = Math.sqrt(stiffness / mass)
  const beta = Math.sqrt(alpha * alpha - omega * omega)
  const r1 = -alpha + beta, r2 = -alpha - beta, t = ms / 1000
  return 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1)
}

/** One prototype state machine is shared by the header and loading intro. */
export function BrandLogo({ autoplay = false }: { autoplay?: boolean }) {
  const root = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const host = root.current
    if (!host) return
    const layers = Array.from(host.querySelectorAll<HTMLElement>('.brand-piece'))
    const button = host.closest('button'), reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0, started = 0, running = false, hovered = false, focused = false, renderScale = 1
    const paint = (state: Piece[]) => state.forEach((p, i) => {
      const el = layers[i]
      let x = p.x - 93 - 28.5, top = p.y - p.h / 2, height = p.h
      if (i === 3 && p.opacity > 0 && Math.abs(state[2].rotation - 180) < .001) {
        // Both pieces use the same seam anchor. Cover 0.75 CSS px inside the
        // upper piece, independently of responsive stage scale and pixel ratio.
        // The patch's outside bottom edge and all prototype poses stay unchanged.
        const upper = state[2], bottom = top + height
        const join = upper.y + upper.h / 2
        x = upper.x - 93 - 28.5
        top = Math.min(top, join - .75 / renderScale)
        height = bottom - top
      }
      el.style.width = '57px'; el.style.height = `${height}px`
      el.style.transform = `translate(${x}px,${top}px) rotate(${p.rotation}deg)`
      el.style.opacity = `${p.opacity}`
      if (i < 3) {
        el.style.maskSize = `${57 / p.sx}px ${p.h / p.sy}px`
        el.style.maskPosition = `${-57 * p.tx / p.sx}px ${-p.h * p.ty / p.sy}px`
      }
    })
    const reset = () => { cancelAnimationFrame(frame); frame = 0; running = false; paint(STATES[0]); host.dataset.state = 'IN' }
    const tick = (time: number) => {
      if (reduced.matches || document.hidden) { reset(); return }
      let elapsed = time - started
      for (let i = 0; i < LOGO_TRANSITIONS.length; i++) {
        const transition = LOGO_TRANSITIONS[i], span = transition.delay + transition.duration
        if (elapsed < span) {
          host.dataset.state = elapsed < transition.delay ? transition.from : `${transition.from}→${transition.to}`
          if (elapsed < transition.delay) paint(STATES[i])
          else {
            const local = elapsed - transition.delay, progress = Math.min(1, local / transition.duration)
            const easing = i === 0 ? spring(local) : i === 1 ? easeOut(progress) : progress
            paint(STATES[i].map((p, j) => mix(p, STATES[(i + 1) % 4][j], easing)))
          }
          frame = requestAnimationFrame(tick); return
        }
        elapsed -= span
      }
      paint(STATES[0]); host.dataset.state = 'IN'
      // The last Figma transition is instant. Leaving does not invent a return tween.
      if (autoplay || hovered || focused) { started = time - elapsed; frame = requestAnimationFrame(tick) }
      else { frame = 0; running = false }
    }
    const start = () => {
      if (running || reduced.matches || document.hidden) return
      running = true; started = performance.now(); frame = requestAnimationFrame(tick)
    }
    const enter = () => { hovered = true; start() }, exit = () => { hovered = false }
    const focus = () => { focused = true; start() }, blur = () => { focused = false }
    const visibility = () => { if (document.hidden) reset(); else if (autoplay || hovered || focused) start() }
    const preference = () => { if (reduced.matches) reset(); else if (autoplay || hovered || focused) start() }
    const measure = () => { const rect = host.getBoundingClientRect(); renderScale = Math.max(.001, Math.min(rect.width / 211, rect.height / 173)); host.style.setProperty('--brand-scale', `${renderScale}`) }
    const observer = new ResizeObserver(measure); observer.observe(host); measure(); reset()
    button?.addEventListener('pointerenter', enter); button?.addEventListener('pointerleave', exit)
    button?.addEventListener('focus', focus); button?.addEventListener('blur', blur)
    reduced.addEventListener('change', preference); document.addEventListener('visibilitychange', visibility)
    if (autoplay) start()
    return () => {
      cancelAnimationFrame(frame); observer.disconnect()
      button?.removeEventListener('pointerenter', enter); button?.removeEventListener('pointerleave', exit)
      button?.removeEventListener('focus', focus); button?.removeEventListener('blur', blur)
      reduced.removeEventListener('change', preference); document.removeEventListener('visibilitychange', visibility)
    }
  }, [autoplay])
  const source = `${import.meta.env.BASE_URL}assets/brand/figma-logo-20261022-`
  return <span ref={root} className="brand-logo" data-state="IN" aria-hidden="true">
    <span className="brand-logo-stage">
      <span className="brand-piece" style={{ maskImage: `url("${source}a.png")` }} />
      <span className="brand-piece" style={{ maskImage: `url("${source}b.png")` }} />
      <span className="brand-piece" style={{ maskImage: `url("${source}a.png")` }} />
      <span className="brand-piece brand-piece-patch" />
    </span>
  </span>
}
