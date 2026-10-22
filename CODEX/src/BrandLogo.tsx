import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'

// Figma IN 7423:453 → OUT 7423:457: Smart Animate, custom spring.
export const LOGO_MOTION = { duration: 395.32357454299927, mass: 10, stiffness: 8000, damping: 750 } as const
const source = `${import.meta.env.BASE_URL}assets/brand/figma-logo-source.png`

// Preserve the actual overdamped spring rather than substituting a generic ease.
function springEasing() {
  const { mass, stiffness, damping, duration } = LOGO_MOTION
  const discriminant = Math.sqrt(damping * damping - 4 * mass * stiffness)
  const r1 = (-damping + discriminant) / (2 * mass)
  const r2 = (-damping - discriminant) / (2 * mass)
  const position = (time: number) => 1 - (-r2 * Math.exp(r1 * time) + r1 * Math.exp(r2 * time)) / (r1 - r2)
  const end = position(duration / 1000)
  return `linear(${Array.from({ length: 41 }, (_, i) => (position(duration * i / 40000) / end).toFixed(6)).join(',')})`
}
const motionStyle = { '--brand-duration': `${LOGO_MOTION.duration}ms`, '--brand-ease': springEasing() } as CSSProperties

/** One persistent three-part logo, shared by the refresh button and loading intro. */
export function BrandLogo({ autoplay = false }: { autoplay?: boolean }) {
  const root = useRef<HTMLSpanElement>(null)
  const [expanded, setExpanded] = useState(false)
  const id = useId().replace(/:/g, '')

  useEffect(() => {
    let mounted = true, timer = 0
    const button = root.current?.closest('button')
    const open = () => setExpanded(true)
    const close = () => setExpanded(false)
    if (autoplay) {
      const image = new Image()
      image.src = source
      image.decode().catch(() => undefined).then(() => {
        if (!mounted) return
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) open()
        else timer = window.setTimeout(open, 80)
      })
    } else {
      button?.addEventListener('pointerenter', open)
      button?.addEventListener('pointerleave', close)
      button?.addEventListener('focus', open)
      button?.addEventListener('blur', close)
      button?.addEventListener('pointerdown', open)
    }
    return () => {
      mounted = false; clearTimeout(timer)
      button?.removeEventListener('pointerenter', open)
      button?.removeEventListener('pointerleave', close)
      button?.removeEventListener('focus', open)
      button?.removeEventListener('blur', close)
      button?.removeEventListener('pointerdown', open)
    }
  }, [autoplay])

  return <span ref={root} className="brand-logo" data-state={expanded ? 'out' : 'in'} style={motionStyle} aria-hidden="true">
    <svg width="215" height="143" viewBox="92 15 215 143" preserveAspectRatio="xMidYMid meet" focusable="false">
      <defs>
        <clipPath id={`${id}-i`}><rect x="0" y="0" width="96" height="173" /></clipPath>
        <clipPath id={`${id}-n`}><rect x="0" y="0" width="79" height="173" /></clipPath>
        <clipPath id={`${id}-j`}><rect x="0" y="0" width="74" height="173" /></clipPath>
      </defs>
      <g transform="translate(152 0)"><g clipPath={`url(#${id}-i)`}><image href={source} x="-79" y="0" width="254" height="173" preserveAspectRatio="none" /></g></g>
      <g className="brand-logo-n"><g transform="translate(248 0)"><g clipPath={`url(#${id}-n)`}><image href={source} x="-175" y="0" width="254" height="173" preserveAspectRatio="none" /></g></g></g>
      <g className="brand-logo-j"><g transform="translate(78 0)"><g clipPath={`url(#${id}-j)`}><image href={source} x="0" y="0" width="240.974355" height="173" preserveAspectRatio="none" /></g></g></g>
    </svg>
  </span>
}
