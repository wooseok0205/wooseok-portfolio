import { useEffect, useRef } from 'react'

const vertexSource = `
attribute vec2 aPosition;
varying vec2 vUV;
void main() {
  vUV = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`

const fragmentSource = `
precision mediump float;
uniform sampler2D uImage;
uniform vec2 uSize;
uniform float uTime;
uniform vec4 uRipples[8];
uniform vec2 uDirections[8];
varying vec2 vUV;
void main() {
  vec2 aspect = vec2(uSize.x / uSize.y, 1.0);
  vec2 displacement = vec2(0.0);
  for (int i = 0; i < 8; i++) {
    vec4 ripple = uRipples[i];
    float age = max(0.0, uTime - ripple.z);
    float fade = smoothstep(0.0, 0.06, age) * (1.0 - smoothstep(0.35, 1.45, age));
    vec2 delta = (vUV - ripple.xy) * aspect;
    float distance = length(delta);
    float radius = 0.025 + age * 0.16;
    float ring = exp(-pow((distance - radius) / 0.052, 2.0));
    float locality = 1.0 - smoothstep(0.22, 0.34, distance);
    float wave = sin((distance - radius) * 92.0) * ring;
    vec2 radial = delta / max(distance, 0.001);
    // A small directional wake follows recent pointer positions, never the whole plane.
    vec2 wakeDelta = delta + uDirections[i] * age * 0.035;
    float wake = exp(-dot(wakeDelta, wakeDelta) * 210.0) * exp(-age * 4.0);
    displacement += (radial * wave * 1.7 + uDirections[i] * wake * 0.45)
      * ripple.w * fade * locality;
  }
  // Bound the cumulative displacement even during fast pointer sweeps.
  vec2 offset = clamp(displacement, vec2(-3.5), vec2(3.5)) / uSize;
  vec2 uv = vUV + offset;
  vec4 color = texture2D(uImage, clamp(uv, vec2(0.0), vec2(1.0)));
  float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  gl_FragColor = color * inside;
}`

/** The original image owns layout and accessible text; the canvas only replaces its pixels. */
export function PortraitRipple({ src }: { src: string }) {
  const imageRef = useRef<HTMLImageElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const image = imageRef.current
    const canvas = canvasRef.current
    const hero = image?.parentElement
    if (!image || !canvas || !hero) return
    const eligible = matchMedia('(min-width: 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
    let disposeRenderer: (() => void) | undefined

    const configure = () => {
      disposeRenderer?.()
      disposeRenderer = undefined
      canvas.dataset.rippleStatus = 'disabled'
      if (!eligible.matches || !image.complete || !image.naturalWidth) return
      const gl = canvas.getContext('webgl', {
        alpha: true, premultipliedAlpha: true, antialias: false,
        depth: false, stencil: false, preserveDrawingBuffer: false,
      })
      if (!gl || gl.isContextLost()) { canvas.dataset.rippleStatus = 'fallback'; return }
      const resources: { shaders: WebGLShader[]; program?: WebGLProgram; buffer?: WebGLBuffer; texture?: WebGLTexture } = { shaders: [] }
      const release = () => {
        if (resources.texture) gl.deleteTexture(resources.texture)
        if (resources.buffer) gl.deleteBuffer(resources.buffer)
        if (resources.program) gl.deleteProgram(resources.program)
        resources.shaders.forEach(shader => gl.deleteShader(shader))
      }
      const compile = (type: number, source: string) => {
        const shader = gl.createShader(type)
        if (!shader) throw new Error('Shader unavailable')
        resources.shaders.push(shader)
        gl.shaderSource(shader, source); gl.compileShader(shader)
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error('Shader compilation failed')
        return shader
      }
      try {
        const vertex = compile(gl.VERTEX_SHADER, vertexSource)
        const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource)
        const program = gl.createProgram()
        if (!program) throw new Error('Program unavailable')
        resources.program = program
        gl.attachShader(program, vertex); gl.attachShader(program, fragment); gl.linkProgram(program)
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Program link failed')
        gl.useProgram(program)
        const buffer = gl.createBuffer()
        const texture = gl.createTexture()
        if (!buffer || !texture) throw new Error('GPU resource unavailable')
        resources.buffer = buffer; resources.texture = texture
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
        const position = gl.getAttribLocation(program, 'aPosition')
        gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture)
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
        gl.uniform1i(gl.getUniformLocation(program, 'uImage'), 0)
        const sizeUniform = gl.getUniformLocation(program, 'uSize')
        const timeUniform = gl.getUniformLocation(program, 'uTime')
        const rippleUniform = gl.getUniformLocation(program, 'uRipples[0]')
        const directionUniform = gl.getUniformLocation(program, 'uDirections[0]')
        const ripples = new Float32Array(8 * 4)
        const directions = new Float32Array(8 * 2)
        let frame = 0, slot = 0, lastEmission = -Infinity, lastInput = -Infinity
        let previousX = 0, previousY = 0, hasPrevious = false, visible = true
        const origin = performance.now()
        const time = () => (performance.now() - origin) / 1000
        const hide = () => {
          cancelAnimationFrame(frame); frame = 0; hasPrevious = false
          ripples.fill(0); directions.fill(0)
          image.classList.remove('ripple-active'); canvas.classList.remove('ripple-active')
        }
        const draw = () => {
          frame = 0
          if (!visible || document.hidden || gl.isContextLost()) { hide(); return }
          const now = time()
          if (now - lastInput > 1.5) { hide(); return }
          gl.uniform1f(timeUniform, now)
          gl.uniform4fv(rippleUniform, ripples); gl.uniform2fv(directionUniform, directions)
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
          image.classList.add('ripple-active'); canvas.classList.add('ripple-active')
          frame = requestAnimationFrame(draw)
        }
        const measure = () => {
          hide()
          const rect = image.getBoundingClientRect()
          const parent = hero.getBoundingClientRect()
          canvas.style.left = `${rect.left - parent.left}px`
          canvas.style.top = `${rect.top - parent.top}px`
          canvas.style.width = `${rect.width}px`; canvas.style.height = `${rect.height}px`
          const ratio = Math.min(devicePixelRatio || 1, 1.5, 1400 / Math.max(rect.width, rect.height, 1))
          canvas.width = Math.max(1, Math.round(rect.width * ratio))
          canvas.height = Math.max(1, Math.round(rect.height * ratio))
          gl.viewport(0, 0, canvas.width, canvas.height)
          gl.uniform2f(sizeUniform, rect.width, rect.height)
        }
        const move = (event: PointerEvent) => {
          if (event.pointerType !== 'mouse' || !visible || document.hidden) return
          const rect = image.getBoundingClientRect()
          const x = event.clientX - rect.left, y = event.clientY - rect.top
          if (x < 0 || y < 0 || x > rect.width || y > rect.height) { hasPrevious = false; return }
          const now = time()
          const dx = hasPrevious ? x - previousX : 0, dy = hasPrevious ? previousY - y : 0
          const distance = Math.hypot(dx, dy)
          if (!hasPrevious) { previousX = x; previousY = y; hasPrevious = true; return }
          if (distance < 2 || now - lastEmission < 0.032) return
          const i = slot * 4
          ripples[i] = x / rect.width; ripples[i + 1] = 1 - y / rect.height
          ripples[i + 2] = now; ripples[i + 3] = Math.min(1, .3 + distance / 55)
          directions[slot * 2] = dx / distance; directions[slot * 2 + 1] = dy / distance
          slot = (slot + 1) % 8
          previousX = x; previousY = y; lastInput = now; lastEmission = now
          if (!frame) frame = requestAnimationFrame(draw)
        }
        const leave = () => { hasPrevious = false }
        const visibility = () => { if (document.hidden) hide() }
        const observer = new ResizeObserver(measure)
        observer.observe(image)
        const intersection = new IntersectionObserver(entries => {
          visible = entries[0].isIntersecting
          if (!visible) hide()
        })
        intersection.observe(hero)
        hero.addEventListener('pointermove', move, { passive: true })
        hero.addEventListener('pointerleave', leave)
        window.addEventListener('blur', hide)
        window.addEventListener('resize', measure)
        document.addEventListener('visibilitychange', visibility)
        measure()
        canvas.dataset.rippleStatus = 'ready'
        disposeRenderer = () => {
          hide(); observer.disconnect(); intersection.disconnect()
          hero.removeEventListener('pointermove', move); hero.removeEventListener('pointerleave', leave)
          window.removeEventListener('blur', hide); window.removeEventListener('resize', measure)
          document.removeEventListener('visibilitychange', visibility)
          release()
        }
      } catch {
        release(); canvas.dataset.rippleStatus = 'fallback'
      }
    }
    const lost = (event: Event) => {
      event.preventDefault()
      disposeRenderer?.(); disposeRenderer = undefined
      canvas.dataset.rippleStatus = 'fallback'
    }
    image.addEventListener('load', configure)
    eligible.addEventListener('change', configure)
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', configure)
    configure()
    return () => {
      disposeRenderer?.()
      image.removeEventListener('load', configure)
      eligible.removeEventListener('change', configure)
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', configure)
    }
  }, [src])

  return <>
    <img ref={imageRef} className="hero-portrait" src={src} alt="빨간 니트를 입고 고개를 돌린 여성의 패션 포트레이트" width="868" height="1024" fetchPriority="high" />
    <canvas ref={canvasRef} className="hero-ripple" aria-hidden="true" />
  </>
}
