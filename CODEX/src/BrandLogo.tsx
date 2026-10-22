import { useEffect, useRef } from 'react'

type Pose = { x: number; width: number; height: number; lower: number; upper: number }
const SHORT: Pose = { x: 0, width: 60, height: 48, lower: 60, upper: 0 }
const TALL: Pose = { x: 156, width: 59, height: 143, lower: 0, upper: 59 }
const LEG_MS = 950
const ease = (n: number) => { const x = Math.max(0, Math.min(1, n)); return x * x * x * (x * (x * 6 - 15) + 10) }
const mix = (a: Pose, b: Pose, t: number): Pose => ({ x: a.x + (b.x - a.x) * t, width: a.width + (b.width - a.width) * t, height: a.height + (b.height - a.height) * t, lower: a.lower + (b.lower - a.lower) * t, upper: a.upper + (b.upper - a.upper) * t })

/** The fixed pillar and two native shape layers share this motion in both locations. */
export function BrandLogo({ autoplay = false }: { autoplay?: boolean }) {
  const root = useRef<HTMLSpanElement>(null)
  const left = useRef<HTMLSpanElement>(null)
  const right = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const host = root.current, a = left.current, b = right.current
    if (!host || !a || !b) return
    const button = host.closest('button')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let poses = [{ ...SHORT }, { ...TALL }], from = poses.map(p => ({ ...p }))
    let frame = 0, started = 0, active = false, returning = false, hovered = false, focused = false
    const paint = () => {
      ;[a, b].forEach((element, i) => {
        const p = poses[i]
        element.style.transform = `translate3d(${p.x.toFixed(3)}px,0,0)`
        element.style.width = `${p.width.toFixed(3)}px`
        element.style.height = `${p.height.toFixed(3)}px`
        element.style.borderTopRightRadius = `${p.upper.toFixed(3)}px ${(p.upper * 50 / 59).toFixed(3)}px`
        element.style.borderBottomLeftRadius = `${p.lower.toFixed(3)}px ${(p.lower * .8).toFixed(3)}px`
      })
    }
    const stop = () => {
      cancelAnimationFrame(frame); frame = 0; active = false; returning = false
      poses = [{ ...SHORT }, { ...TALL }]; paint(); host.dataset.state = 'rest'
    }
    const animate = (time: number) => {
      frame = 0
      if (reduced.matches || document.hidden) { stop(); return }
      const elapsed = time - started
      if (returning) {
        const progress = ease(elapsed / 430)
        poses = [mix(from[0], SHORT, progress), mix(from[1], TALL, progress)]
        paint()
        if (elapsed >= 430) { stop(); return }
      } else if (active) {
        const leg = Math.floor(elapsed / LEG_MS), phase = (elapsed % LEG_MS) / LEG_MS
        const travel = ease(phase / .6)
        const position = leg % 2 ? 1 - travel : travel
        // Arrive as the opposite shape, then recover each piece's own original shape.
        const morph = phase <= .6 ? travel : 1 - ease((phase - .6) / .29)
        const shortShape = mix(SHORT, { ...TALL, x: 0 }, morph)
        const tallShape = mix(TALL, { ...SHORT, x: 156 }, morph)
        shortShape.x = 30 + 155.5 * position - shortShape.width / 2
        tallShape.x = 185.5 - 155.5 * position - tallShape.width / 2
        const enter = ease(elapsed / 180)
        poses = [mix(from[0], shortShape, enter), mix(from[1], tallShape, enter)]
        paint()
      } else return
      frame = requestAnimationFrame(animate)
    }
    const start = () => {
      if (active || reduced.matches || document.hidden) return
      cancelAnimationFrame(frame); from = poses.map(p => ({ ...p }))
      active = true; returning = false; started = performance.now(); host.dataset.state = 'loop'
      frame = requestAnimationFrame(animate)
    }
    const leave = () => {
      if (!active || autoplay || hovered || focused) return
      cancelAnimationFrame(frame); from = poses.map(p => ({ ...p }))
      active = false; returning = true; started = performance.now(); host.dataset.state = 'return'
      frame = requestAnimationFrame(animate)
    }
    const enter = () => { hovered = true; start() }
    const exit = () => { hovered = false; leave() }
    const focus = () => { focused = true; start() }
    const blur = () => { focused = false; leave() }
    const visibility = () => { if (document.hidden) stop(); else if (autoplay || hovered || focused) start() }
    const preference = () => { if (reduced.matches) stop(); else if (autoplay || hovered || focused) start() }
    const measure = () => {
      const rect = host.getBoundingClientRect()
      host.style.setProperty('--brand-scale', `${Math.min(rect.width / 215, rect.height / 143)}`)
    }
    const observer = new ResizeObserver(measure); observer.observe(host)
    measure(); paint()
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

  return <span ref={root} className="brand-logo" data-state="rest" aria-hidden="true">
    <span className="brand-logo-stage">
      <span ref={left} className="brand-shape brand-shape-left" />
      <span className="brand-shape brand-shape-pillar" />
      <span ref={right} className="brand-shape brand-shape-right" />
    </span>
  </span>
}
