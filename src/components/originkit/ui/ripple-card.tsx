/* eslint-disable */
// Delivered by Originkit · stack: nextjs · styling: tailwind
"use client"
import { useEffect, useRef, type CSSProperties } from "react"

/**
 * RippleCard: a framed card that leans toward the pointer and turns wet
 * wherever it passes. The trail is a soft, noisy-edged patch of water that
 * ripples outward, bends the picture beneath it, splits its colours at the
 * wet edge and catches a glossy highlight from a light that swings with the
 * lean, then dries off on its own.
 *
 * Two WebGL2 passes. A 160×217 "wetness" map keeps the trail: every frame it
 * decays and the pointer's latest segment is stamped in as a Gaussian
 * capsule. The card pass reads that map as a height field (wetness plus a
 * travelling sine of it, so rings run outward from each stroke), refracts the
 * picture through its slope per colour channel, tints the wet area with the
 * Water Color and adds a Blinn highlight.
 *
 * The picture is a painted gradient (or the Image, when one is set) in a 3:4
 * window. An Image covers that window and Y Offset picks which band of its
 * crop shows; on the gradient it slides the composition up or down.
 *
 * Departures from a page demo, so it behaves as a component:
 * - The frame paces at 60 fps and stops once the springs rest and the water
 *   has dried; it also pauses off screen and in hidden tabs.
 * - The pointer is mapped through the card's full transform (Placement and
 *   the lean), so the trail lands under the cursor at any scale or zoom.
 * - The drop shadow scales with the card, so a smaller frame keeps the same
 *   look instead of a shadow sized for the reference frame.
 *
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 800
 */

// ---------------------------------------------------------------- defaults

type ImageValue = string | { src?: string; srcSet?: string; alt?: string } | null | undefined

/** Gradient stops: ground, upper-left disc, pools of colour, lower-right disc. */
const DEFAULT_COLORS = ["#d4e7eb", "#f2654d", "#b8552b", "#e7a47c", "#f7c548"]

const DEFAULT_CARD = {
    /** Border width, % of the card width. */
    border: 4.2,
    borderColor: "#f7f7f8",
    /** Paper grain and cloud on the border, %. */
    paper: 100,
    /** Drop shadow strength, %. */
    shadow: 85,
    /** Soft-light glare that follows the pointer, %. */
    glare: 28,
}

const DEFAULT_LIQUID = {
    refract: 1.6,
    ripples: 4,
    speed: 3,
    wave: 0.5,
    chroma: 0.5,
    specular: 1.4,
    gloss: 90,
    tint: 0.3,
    water: "#d4e5fa",
}

const DEFAULT_PLACEMENT = { x: 0, y: 0, angle: 0, tilt: 0 }

// Card size at the 1200×800 reference frame: the reference's card, which
// fills the frame's height less an 8% margin with a 3:4 picture window.
const DEFAULT_SIZE = { scale: 100, cardWidth: 515, cardHeight: 672, radius: 15 }

const DEFAULT_ENTRANCE = {
    /** Draw one wet stroke across the card after it appears. */
    animate: false,
    /** Seconds before that stroke starts. */
    delay: 0.35,
    /** Repeat it after this many idle seconds; 0 never repeats. */
    replay: 0,
}

const DEFAULT_BRUSH = {
    /** Brush radius, % of the card width. */
    size: 18,
    strength: 1,
    edgeNoise: 0.7,
    /** Seconds the water takes to dry (the decay time constant). */
    fade: 1.2,
}

const DEFAULT_ADVANCED = {
    perspective: 1100,
    spring: 170,
    damping: 18,
}

export interface RippleCardProps {
    /** Optional picture. When set it replaces the gradient, covering the card's 3:4 window. */
    image?: ImageValue
    /** Gradient colours, used when no Image is set. */
    colors?: string[]
    /** Which band of the picture shows: −250 bottom edge flush, 0 centred, 250 top edge flush. */
    offsetY?: number
    background?: string
    /** How big the whole card draws in its frame; 100% is the reference framing. */
    scale?: number
    /** Card width in px at the 1200×800 reference frame; scales with the frame. */
    cardWidth?: number
    /** Card height in px at the 1200×800 reference frame; scales with the frame. */
    cardHeight?: number
    /** Corner radius in px at the reference frame. */
    radius?: number
    card?: Partial<typeof DEFAULT_CARD>
    liquid?: Partial<typeof DEFAULT_LIQUID>
    placement?: Partial<typeof DEFAULT_PLACEMENT>
    /** One wet stroke across the card after it appears, and again when idle. */
    entrance?: Partial<typeof DEFAULT_ENTRANCE>
    brush?: Partial<typeof DEFAULT_BRUSH>
    /** How far the card leans toward the pointer, in degrees. */
    lean?: number
    advanced?: Partial<typeof DEFAULT_ADVANCED>
    style?: CSSProperties
}

interface Settings {
    image: string
    colors: string[]
    offsetY: number
    scale: number
    cardWidth: number
    cardHeight: number
    radius: number
    card: typeof DEFAULT_CARD
    liquid: typeof DEFAULT_LIQUID
    placement: typeof DEFAULT_PLACEMENT
    entrance: typeof DEFAULT_ENTRANCE
    brush: typeof DEFAULT_BRUSH
    lean: number
    advanced: typeof DEFAULT_ADVANCED
}

// The frame the composition was laid out in. Shadow offsets are sized for a
// card in this frame and scale with it.
const REF_W = 1200
const REF_H = 800
const REF_ASPECT = REF_W / REF_H
const FRAME_MS = 1000 / 60
// Wetness map size, roughly the card's own proportions.
const MASK_W = 160
const MASK_H = 217
// Proportions the gradient was composed for (width / height); its discs are
// sized against this so a wide card does not balloon them.
const PICTURE_ASPECT = 0.75
// How far Y Offset at ±250 slides the gradient, as a share of its height.
const GRADIENT_SLIDE = 0.25
// Length of the intro / replay stroke.
const PLAY_MS = 1300

// ---------------------------------------------------------------- shaders

const VERT = `#version 300 es
out vec2 vUv;
void main(){
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

// Wetness map: decay what is there, then stamp the pointer's latest segment
// as a capsule whose radius wobbles with two octaves of value noise.
const MASK_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uPrev;
uniform vec2 uA, uB;
uniform float uAspect, uRadius, uAmount, uMul, uSub, uTime, uNoise;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
float segDist(vec2 p, vec2 a, vec2 b){
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-8), 0.0, 1.0);
  return length(pa - ba * h);
}
void main(){
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  vec2 q = vec2(uv.x, uv.y * uAspect);
  float v = max(texture(uPrev, vUv).r * uMul - uSub, 0.0);
  if (uAmount > 0.0) {
    float d = segDist(q, vec2(uA.x, uA.y * uAspect), vec2(uB.x, uB.y * uAspect));
    float n = vnoise(q * 7.0 + uTime * 0.6) * 0.6 + vnoise(q * 15.0 - uTime * 0.4) * 0.4;
    float r = uRadius * max(0.15, 1.0 + (n - 0.5) * uNoise);
    float s = exp(-(d * d) / (r * r)) * uAmount;
    v = 1.0 - (1.0 - v) * (1.0 - s);
  }
  o = vec4(v, 0.0, 0.0, 1.0);
}`

// Card pass: the wetness map as a rippling height field over the picture.
const LIQUID_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uImg, uMask;
uniform vec2 uRes, uTilt;
uniform float uTime;
uniform float REFRACT, RIPPLES, SPEED, WAVE, CHROMA, SPECULAR, GLOSS, TINT;
uniform vec3 WATER;
vec3 plain(vec2 uv){ return texture(uImg, uv).rgb; }
float mask(vec2 uv){ return texture(uMask, vec2(uv.x, 1.0 - uv.y)).r; }
float hgt(vec2 uv){
  float m = mask(uv);
  return m + WAVE * m * sin(m * RIPPLES * 6.2831 - uTime * SPEED) / 6.2831;
}
void main(){
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  vec2 e = 1.5 / vec2(textureSize(uMask, 0));
  vec2 grad = vec2(hgt(uv + vec2(e.x, 0.0)) - hgt(uv - vec2(e.x, 0.0)),
                   hgt(uv + vec2(0.0, e.y)) - hgt(uv - vec2(0.0, e.y))) / (2.0 * e);
  vec2 asp = vec2(1.0, uRes.x / uRes.y);
  vec2 gw = grad * asp;
  vec2 d = gw * asp * REFRACT * 0.004;

  vec3 col;
  col.r = plain(uv - d * (1.0 + CHROMA)).r;
  col.g = plain(uv - d).g;
  col.b = plain(uv - d * (1.0 - CHROMA * 0.8)).b;

  vec3 n = normalize(vec3(-gw * 0.06, 1.0));
  vec3 Ld = normalize(vec3(-0.5 + uTilt.x * 0.6, -0.6 + uTilt.y * 0.6, 0.65));
  vec3 H = normalize(Ld + vec3(0.0, 0.0, 1.0));
  float spec = pow(max(dot(n, H), 0.0), GLOSS);
  float inside = smoothstep(0.0, 0.08, mask(uv));
  col = mix(col, col * WATER * 1.08 + WATER * 0.02, TINT * inside);
  col += spec * SPECULAR * inside;
  o = vec4(min(col, vec3(1.0)), 1.0);
}`

// ---------------------------------------------------------------- helpers

function imageOf(v: ImageValue): string {
    if (!v) return ""
    if (typeof v === "string") return v
    return v.src || ""
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

// Colours arrive as hex, rgb()/rgba() or a Framer token `var(--x, rgb(...))`.
// The browser's own parser normalises them; results are cached per string.
const rgbCache = new Map<string, [number, number, number]>()
let probe: CanvasRenderingContext2D | null = null
function rgbOf(c: string): [number, number, number] {
    const hit = rgbCache.get(c)
    if (hit) return hit
    let src = c.trim()
    if (src.startsWith("var(") && src.includes(",")) src = src.slice(src.indexOf(",") + 1, src.lastIndexOf(")")).trim()
    let out: [number, number, number] = [1, 1, 1]
    if (!probe) probe = document.createElement("canvas").getContext("2d")
    if (probe) {
        probe.fillStyle = "#ffffff"
        probe.fillStyle = src
        const s = String(probe.fillStyle)
        if (s[0] === "#") {
            const n = parseInt(s.slice(1, 7), 16)
            out = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
        } else {
            const m = s.match(/[\d.]+/g)
            if (m && m.length >= 3) out = [+m[0] / 255, +m[1] / 255, +m[2] / 255]
        }
    }
    rgbCache.set(c, out)
    return out
}
const rgba = (c: [number, number, number], a: number) =>
    `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a})`

// Where each gradient colour sits, in shares of the picture's width (x, r)
// and height (y). The first colour is the ground, the second a crisp disc at
// the upper left, the last (from four colours on) a crisp disc low on the
// right, and every colour between them a soft pool. The crisp edges matter:
// the water bends whatever detail lies under it, and a gradient with no edge
// refracts into itself, so the liquid would show only as shine.
const DISC_A = [0.05, 0.22, 0.27]
const DISC_B = [0.98, 0.76, 0.17]
const POOLS = [
    [0.64, 0.36, 0.62],
    [0.36, 0.66, 0.5],
    [0.8, 0.1, 0.36],
    [0.18, 0.96, 0.42],
]

// `shift` slides the whole composition down (positive) or up, in px; the
// ground's own gradient pads past its ends, so no edge shows.
function paintGradient(c: CanvasRenderingContext2D, w: number, h: number, list: string[], shift: number) {
    const cols = list.filter((s) => typeof s === "string" && s.trim()).length ? list.filter((s) => s.trim()) : DEFAULT_COLORS
    const g0 = rgbOf(cols[0])
    const u = Math.min(w, h * PICTURE_ASPECT)
    const lg = c.createLinearGradient(0, shift, 0, h + shift)
    lg.addColorStop(0, rgba(g0, 1))
    lg.addColorStop(1, rgba([g0[0] + (1 - g0[0]) * 0.35, g0[1] + (1 - g0[1]) * 0.35, g0[2] + (1 - g0[2]) * 0.35], 1))
    c.fillStyle = lg
    c.fillRect(0, 0, w, h)
    const rest = cols.slice(1)
    const disc = (col: string, d: number[]) => {
        c.fillStyle = rgba(rgbOf(col), 1)
        c.beginPath()
        c.arc(d[0] * w, d[1] * h + shift, d[2] * u, 0, Math.PI * 2)
        c.fill()
    }
    if (rest.length) disc(rest[0], DISC_A)
    const twoDiscs = rest.length >= 3
    if (twoDiscs) disc(rest[rest.length - 1], DISC_B)
    const pools = rest.slice(1, twoDiscs ? -1 : undefined)
    pools.forEach((col, i) => {
        const p = POOLS[i % POOLS.length]
        const lap = Math.floor(i / POOLS.length)
        const x = ((p[0] + lap * 0.37) % 1) * w
        const y = ((p[1] + lap * 0.29) % 1) * h + shift
        const r = p[2] * u
        const k = rgbOf(col)
        const rg = c.createRadialGradient(x, y, 0, x, y, r)
        rg.addColorStop(0, rgba(k, 1))
        rg.addColorStop(0.45, rgba(k, 0.7))
        rg.addColorStop(1, rgba(k, 0))
        c.fillStyle = rg
        c.fillRect(0, 0, w, h)
    })
}

// Rotation R = Rz(angle) · Rx(ax) · Ry(ay), row-major 3×3, CSS conventions
// (y down, positive rotateX tips the top away).
function rotation(R: Float64Array, az: number, ax: number, ay: number) {
    const d = Math.PI / 180
    const cz = Math.cos(az * d), sz = Math.sin(az * d)
    const cx = Math.cos(ax * d), sx = Math.sin(ax * d)
    const cy = Math.cos(ay * d), sy = Math.sin(ay * d)
    const a00 = cy, a02 = sy
    const a10 = sx * sy, a11 = cx, a12 = -sx * cy
    R[0] = cz * a00 - sz * a10
    R[1] = -sz * a11
    R[2] = cz * a02 - sz * a12
    R[3] = sz * a00 + cz * a10
    R[4] = cz * a11
    R[5] = sz * a02 + cz * a12
    R[6] = -cx * sy
    R[7] = sx
    R[8] = cx * cy
}

// translate(ox, oy) · perspective(P) · R, as a CSS matrix3d (column-major).
function cssMatrix(R: Float64Array, P: number, ox: number, oy: number) {
    const k = -1 / P
    const w0 = k * R[6], w1 = k * R[7], w2 = k * R[8]
    return (
        `matrix3d(${R[0] + ox * w0},${R[3] + oy * w0},${R[6]},${w0},` +
        `${R[1] + ox * w1},${R[4] + oy * w1},${R[7]},${w1},` +
        `${R[2] + ox * w2},${R[5] + oy * w2},${R[8]},${w2},${ox},${oy},0,1)`
    )
}

// The card-plane point (relative to the card centre) that the matrix above
// projects onto frame point (sx, sy), also relative to the untransformed
// card centre. Solves the 2×2 projective system exactly.
function unproject(R: Float64Array, P: number, ox: number, oy: number, sx: number, sy: number, out: Float64Array) {
    const a = sx - ox, b = sy - oy, k = 1 / P
    const a11 = R[0] + a * R[6] * k, a12 = R[1] + a * R[7] * k
    const a21 = R[3] + b * R[6] * k, a22 = R[4] + b * R[7] * k
    const det = a11 * a22 - a12 * a21 || 1e-9
    out[0] = (a * a22 - a12 * b) / det
    out[1] = (a11 * b - a * a21) / det
}

// Path of the intro stroke across the card, in card uv.
function introPath(e: number, out: Float64Array) {
    const t = e * e * (3 - 2 * e)
    out[0] = 0.18 + 0.64 * t + 0.07 * Math.sin(9 * e)
    out[1] = 0.22 + 0.56 * t + 0.1 * Math.sin(5.5 * e + 1)
}

// Paper border: a fine grain tile, a soft cloud, and a light sheen across it.
function paperImage(r: number) {
    return (
        `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${(0.07 * r).toFixed(3)} 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>"),` +
        `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='700' height='900'><filter id='c'><feTurbulence type='fractalNoise' baseFrequency='.006 .009' numOctaves='3' seed='7'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 -2.4 0 1.35'/></filter><rect width='100%' height='100%' filter='url(%23c)' opacity='${(0.5 * r).toFixed(3)}'/></svg>"),` +
        `linear-gradient(165deg, rgba(255,255,255,${(0.35 * r).toFixed(3)}) 0%, rgba(0,0,0,${(0.04 * r).toFixed(3)}) 52%, rgba(255,255,255,${(0.15 * r).toFixed(3)}) 100%)`
    )
}

// ---------------------------------------------------------------- engine

interface Els {
    root: HTMLDivElement
    wrap: HTMLDivElement
    card: HTMLDivElement
    inner: HTMLDivElement
    glare: HTMLDivElement
    spot: HTMLDivElement
    canvas: HTMLCanvasElement
}
interface Prog {
    p: WebGLProgram
    u: Record<string, WebGLUniformLocation | null>
}
interface Target {
    tex: WebGLTexture
    fbo: WebGLFramebuffer
}
interface Engine {
    update(): void
    dispose(): void
}

function createEngine(el: Els, get: () => Settings): Engine {
    const { root, wrap, card, inner, glare, spot, canvas } = el
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false

    let gl: WebGL2RenderingContext | null = null
    let maskP: Prog | null = null
    let liqP: Prog | null = null
    let targets: Target[] = []
    let cur = 0
    let picTex: WebGLTexture | null = null
    const pic = document.createElement("canvas")
    let picKey = ""
    let picOk = false
    let img: HTMLImageElement | null = null
    let imgSrc = ""
    let ready = false

    // Layout, all in layout (untransformed) px of the root.
    let lw = 0, lh = 0, shown = 1
    let cw = 1, ch = 1, cl = 0, ct = 0, iw = 1, ih = 1, bpx = 0

    // Loop.
    let raf = 0, last = 0, due = 0, time = 0
    let dead = false, lost = false, onScreen = true
    let q = 1, rafEma = FRAME_MS, prevRaf = 0, prevDraw = 0, lateEma = 1, drawnN = 0, fastN = 0
    let checkN = 0
    let uVer = -1, ver = 0

    // Lean springs and hover.
    const sp = { rx: 0, ry: 0, vx: 0, vy: 0, hov: 0, vh: 0 }
    const ptr = { cx: 0, cy: 0, fx: 0, fy: 0, has: false, moved: false, inside: false, nx: 0, ny: 0, hasLast: false }
    const lastUv = new Float64Array(2)
    const RP = new Float64Array(9)
    const RF = new Float64Array(9)
    const tmp = new Float64Array(2)
    const S = new Float64Array(2)
    const stA = new Float64Array(2)
    const stB = new Float64Array(2)
    let stAmt = 0
    let energy = 0, linger = 0
    let playT0 = -1
    let introT = 0, idleT = 0
    let prevIntro = get().entrance.animate, prevReplay = get().entrance.replay

    const alive = () => !dead && !lost && onScreen && !document.hidden

    // ---- GL setup
    function shader(type: number, src: string) {
        const g = gl as WebGL2RenderingContext
        const s = g.createShader(type) as WebGLShader
        g.shaderSource(s, src)
        g.compileShader(s)
        if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s) || "shader")
        return s
    }
    function program(frag: string): Prog {
        const g = gl as WebGL2RenderingContext
        const p = g.createProgram() as WebGLProgram
        g.attachShader(p, shader(g.VERTEX_SHADER, VERT))
        g.attachShader(p, shader(g.FRAGMENT_SHADER, frag))
        g.linkProgram(p)
        if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p) || "link")
        const u: Record<string, WebGLUniformLocation | null> = {}
        const n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS) as number
        for (let i = 0; i < n; i++) {
            const a = g.getActiveUniform(p, i)
            if (a) u[a.name.replace(/\[0\]$/, "")] = g.getUniformLocation(p, a.name)
        }
        return { p, u }
    }
    function texture(min: number) {
        const g = gl as WebGL2RenderingContext
        const t = g.createTexture() as WebGLTexture
        g.bindTexture(g.TEXTURE_2D, t)
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, min)
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR)
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE)
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE)
        return t
    }
    function target(half: boolean): Target {
        const g = gl as WebGL2RenderingContext
        const tex = texture(g.LINEAR)
        if (half) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, MASK_W, MASK_H, 0, g.RGBA, g.HALF_FLOAT, null)
        else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, MASK_W, MASK_H, 0, g.RGBA, g.UNSIGNED_BYTE, null)
        const fbo = g.createFramebuffer() as WebGLFramebuffer
        g.bindFramebuffer(g.FRAMEBUFFER, fbo)
        g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tex, 0)
        return { tex, fbo }
    }
    function clearMask() {
        const g = gl
        if (!g) return
        for (const t of targets) {
            g.bindFramebuffer(g.FRAMEBUFFER, t.fbo)
            g.viewport(0, 0, MASK_W, MASK_H)
            g.clearColor(0, 0, 0, 1)
            g.clear(g.COLOR_BUFFER_BIT)
        }
        g.bindFramebuffer(g.FRAMEBUFFER, null)
        energy = 0
        linger = 0
    }
    function init(): boolean {
        gl = canvas.getContext("webgl2", {
            antialias: false,
            alpha: true,
            premultipliedAlpha: true,
            powerPreference: "low-power",
            preserveDrawingBuffer: false,
        })
        if (!gl) return false
        try {
            let half = !!gl.getExtension("EXT_color_buffer_float")
            maskP = program(MASK_FRAG)
            liqP = program(LIQUID_FRAG)
            gl.bindVertexArray(gl.createVertexArray())
            targets = [target(half), target(half)]
            if (half && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
                half = false
                targets = [target(false), target(false)]
            }
            clearMask()
            picTex = texture(gl.LINEAR_MIPMAP_LINEAR)
        } catch {
            gl = null
            return false
        }
        picKey = ""
        picOk = false
        uVer = -1
        return true
    }

    // ---- picture
    function uploadPicture(pw: number, ph: number) {
        const s = get()
        const oy = clamp(s.offsetY, -250, 250)
        // Keyed on the picture actually loaded, not the one requested: while a
        // new Image is still loading the old one stays up, and the new one must
        // repaint when it lands.
        const key = `${pw}x${ph}|${oy}|${img ? img.src : s.colors.join(",")}`
        if (key === picKey) return
        picKey = key
        pic.width = pw
        pic.height = ph
        const c = pic.getContext("2d")
        if (!c) return
        c.imageSmoothingQuality = "high"
        if (img) {
            // Cover the window, then place the crop as a share of its overflow:
            // 0 is centred, 250 puts the picture's top edge flush, −250 its
            // bottom. Every step moves the picture, whatever its shape.
            const r = img.naturalWidth || 1, i = img.naturalHeight || 1
            const k = Math.max(pw / r, ph / i)
            c.drawImage(img, (pw - r * k) / 2, (ph - i * k) * (0.5 - oy / 500), r * k, i * k)
        } else paintGradient(c, pw, ph, s.colors, (oy / 250) * GRADIENT_SLIDE * ph)
        if (!gl || !picTex) return
        gl.bindTexture(gl.TEXTURE_2D, picTex)
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
        try {
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic)
            gl.generateMipmap(gl.TEXTURE_2D)
            picOk = true
            inner.style.backgroundImage = ""
        } catch {
            // A picture served without CORS cannot go to the GPU; show it
            // plainly rather than not at all.
            picOk = false
            if (img) {
                inner.style.backgroundImage = `url("${img.src}")`
                inner.style.backgroundSize = "cover"
                inner.style.backgroundPosition = `50% ${50 - (oy / 250) * 50}%`
            }
        }
        if (!ready) {
            ready = true
            const en = get().entrance
            if (en.animate && !reduce) introT = window.setTimeout(play, Math.max(0, en.delay) * 1000)
            else scheduleIdle()
        }
    }

    function loadImage(src: string) {
        imgSrc = src
        if (!src) {
            img = null
            inner.style.backgroundImage = ""
            layout()
            return
        }
        const im = new Image()
        if (!src.startsWith("data:") && !src.startsWith("blob:")) im.crossOrigin = "anonymous"
        im.decoding = "async"
        im.onload = () => {
            if (dead || imgSrc !== src) return
            img = im
            layout()
            wake()
        }
        im.onerror = () => {
            if (dead || imgSrc !== src) return
            img = null
            layout()
            wake()
        }
        im.src = src
    }

    // ---- layout
    function chrome(s: Settings, unit: number) {
        const o = bpx
        const a = Math.min(Math.max(0, s.radius) * unit, Math.min(cw, ch) / 2)
        const t = clamp(s.card.shadow / 100, 0, 1)
        const r = clamp(s.card.paper / 100, 0, 1)
        const sh = `0 ${40 * unit}px ${80 * unit}px ${-30 * unit}px rgba(0,0,0,${(0.85 * t).toFixed(3)}),0 ${18 * unit}px ${36 * unit}px ${-18 * unit}px rgba(0,0,0,${(0.6 * t).toFixed(3)})`
        card.style.borderRadius = `${a}px`
        card.style.backgroundColor = s.card.borderColor
        card.style.backgroundImage = paperImage(r)
        card.style.backgroundSize = "auto, 100% 100%, 100% 100%"
        card.style.boxShadow = o > 0.5 ? `0 1px 0 rgba(255,255,255,.6) inset,0 -1px 0 rgba(0,0,0,.06) inset,${sh}` : sh
        inner.style.left = inner.style.top = `${o}px`
        inner.style.width = `${Math.max(1, cw - 2 * o)}px`
        inner.style.height = `${Math.max(1, ch - 2 * o)}px`
        inner.style.borderRadius = `${o > 0.5 ? Math.max(0, a - 0.55 * o) : a}px`
        inner.style.boxShadow = o > 0.5 ? "0 0 0 1px rgba(0,0,0,0.05)" : "none"
        glare.style.borderRadius = `${a}px`
    }

    function buffers() {
        const dpr = window.devicePixelRatio || 1
        // Never fewer pixels than the layout box; more when shown zoomed in.
        const full = Math.min(Math.min(2, dpr * clamp(shown, 1, 2)), 2048 / Math.max(iw, ih))
        const k = full * q
        const bw = Math.max(1, Math.round(iw * k)), bh = Math.max(1, Math.round(ih * k))
        const resized = canvas.width !== bw || canvas.height !== bh
        if (resized) {
            canvas.width = bw
            canvas.height = bh
        }
        uploadPicture(Math.max(1, Math.round(iw * full)), Math.max(1, Math.round(ih * full)))
        // Resizing wipes the drawing buffer. Repaint now, in the same task:
        // the next drawn frame may be one the 60 fps pacer skips (every other
        // vsync on a 120 Hz screen, mid-hover), and the browser would show the
        // empty card for that frame, a flicker while Scale or the card size is
        // dragged.
        if (resized) draw(0, false)
    }

    function layout() {
        if (lw < 2 || lh < 2) return
        const s = get()
        const e = clamp(s.card.border / 100, 0, 0.3)
        // One unit for the whole card: px at the reference frame, contained
        // in this frame (Framing), times Scale. Card Width and Height are in
        // those px, so a smaller frame shrinks the card without changing its
        // shape. A card set bigger than the frame is fitted, never cropped.
        let unit = (Math.min(lh, lw / REF_ASPECT) / REF_H) * (Math.max(1, s.scale) / 100)
        let l = Math.max(10, s.cardWidth) * unit
        let n = Math.max(10, s.cardHeight) * unit
        const fit = Math.min(1, lw / l, lh / n)
        unit *= fit
        l = Math.max(1, l * fit)
        n = Math.max(1, n * fit)
        cw = l
        ch = n
        cl = (lw - l) / 2
        ct = (lh - n) / 2
        wrap.style.left = `${cl}px`
        wrap.style.top = `${ct}px`
        wrap.style.width = `${l}px`
        wrap.style.height = `${n}px`
        bpx = Math.min(e * l, 0.3 * Math.min(l, n))
        iw = Math.max(1, l - 2 * bpx)
        ih = Math.max(1, n - 2 * bpx)
        chrome(s, unit)
        if (!gl) {
            // No WebGL: the painted picture itself stands in for the card.
            uploadPicture(Math.max(1, Math.round(iw * Math.min(2, window.devicePixelRatio || 1))), Math.max(1, Math.round(ih * Math.min(2, window.devicePixelRatio || 1))))
            return
        }
        buffers()
    }

    // ---- drawing
    function draw(dt: number, stroke: boolean) {
        const g = gl
        if (!g || !picOk || !maskP || !liqP) return
        const s = get()
        if (dt > 0 && (energy > 0 || stroke)) {
            const fade = Math.max(0.05, s.brush.fade)
            const mul = Math.exp(-dt / fade)
            const sub = (0.1 * dt) / fade
            const amt = stroke ? stAmt : 0
            const u = maskP.u
            const dst = targets[1 - cur]
            g.bindFramebuffer(g.FRAMEBUFFER, dst.fbo)
            g.viewport(0, 0, MASK_W, MASK_H)
            g.useProgram(maskP.p)
            g.activeTexture(g.TEXTURE0)
            g.bindTexture(g.TEXTURE_2D, targets[cur].tex)
            g.uniform1i(u.uPrev, 0)
            g.uniform2f(u.uA, stA[0], stA[1])
            g.uniform2f(u.uB, stB[0], stB[1])
            g.uniform1f(u.uAspect, ih / iw)
            g.uniform1f(u.uRadius, s.brush.size / 100)
            g.uniform1f(u.uAmount, amt)
            g.uniform1f(u.uMul, mul)
            g.uniform1f(u.uSub, sub)
            g.uniform1f(u.uTime, time)
            g.uniform1f(u.uNoise, s.brush.edgeNoise)
            g.drawArrays(g.TRIANGLES, 0, 3)
            cur = 1 - cur
            energy = 1 - (1 - Math.max(energy * mul - sub, 0)) * (1 - amt)
        }
        const u = liqP.u
        g.bindFramebuffer(g.FRAMEBUFFER, null)
        g.viewport(0, 0, canvas.width, canvas.height)
        g.useProgram(liqP.p)
        g.activeTexture(g.TEXTURE0)
        g.bindTexture(g.TEXTURE_2D, picTex)
        g.activeTexture(g.TEXTURE1)
        g.bindTexture(g.TEXTURE_2D, targets[cur].tex)
        if (uVer !== ver) {
            uVer = ver
            const L = s.liquid
            g.uniform1i(u.uImg, 0)
            g.uniform1i(u.uMask, 1)
            g.uniform1f(u.REFRACT, L.refract)
            g.uniform1f(u.RIPPLES, L.ripples)
            g.uniform1f(u.SPEED, L.speed)
            g.uniform1f(u.WAVE, L.wave)
            g.uniform1f(u.CHROMA, L.chroma)
            g.uniform1f(u.SPECULAR, L.specular)
            g.uniform1f(u.GLOSS, Math.max(1, L.gloss))
            g.uniform1f(u.TINT, L.tint)
            const w = rgbOf(L.water)
            g.uniform3f(u.WATER, w[0], w[1], w[2])
        }
        g.uniform2f(u.uRes, canvas.width, canvas.height)
        const lean = s.lean > 0 ? s.lean : 1
        g.uniform2f(u.uTilt, sp.ry / lean, -sp.rx / lean)
        g.uniform1f(u.uTime, time)
        g.drawArrays(g.TRIANGLES, 0, 3)
    }

    // Damped spring, sub-stepped at 240 Hz so any refresh rate moves alike.
    function spring(x: number, v: number, to: number, dt: number, k: number, c: number, out: Float64Array) {
        const n = Math.ceil(dt / (1 / 240))
        const h = dt / n
        for (let i = 0; i < n; i++) {
            v += (k * (to - x) - c * v) * h
            x += v * h
        }
        out[0] = x
        out[1] = v
    }

    function frame(now: number) {
        raf = 0
        if (!alive()) return
        if (prevRaf) rafEma += (now - prevRaf - rafEma) * 0.1
        prevRaf = now
        if (now < due - 3) {
            raf = requestAnimationFrame(frame)
            return
        }
        due = now - due > FRAME_MS ? now + FRAME_MS : due + FRAME_MS
        const dt = Math.min(0.5, Math.max(0.001, (now - last) / 1000))
        last = now
        if (!reduce) time += dt
        const s = get()
        const P = Math.max(50, s.advanced.perspective)
        const pl = s.placement
        const ox = (pl.x / 100) * lw
        const oy = (pl.y / 100) * lh

        // Re-check the on-screen scale now and then: canvas zoom in an editor
        // fires no resize.
        if (++checkN >= 30 || (ptr.has && ptr.moved)) {
            checkN = 0
            const r = root.getBoundingClientRect()
            const sh = lw > 0 && r.width > 0 ? r.width / lw : 1
            if (Math.abs(sh - shown) > 0.05) {
                shown = sh
                if (gl) buffers()
            } else shown = sh
            if (ptr.has && ptr.moved && r.width > 0) {
                const sc = lw / r.width
                ptr.fx = (ptr.cx - r.left) * sc - (cl + cw / 2)
                ptr.fy = (ptr.cy - r.top) * sc - (ct + ch / 2)
                rotation(RP, pl.angle, pl.tilt, 0)
                unproject(RP, P, ox, oy, ptr.fx, ptr.fy, tmp)
                ptr.nx = tmp[0] / (cw / 2)
                ptr.ny = tmp[1] / (ch / 2)
                ptr.inside = Math.abs(ptr.nx) <= 1 && Math.abs(ptr.ny) <= 1
                if (!ptr.inside) ptr.hasLast = false
            }
        }
        if (!ptr.has) ptr.inside = false

        // Where the "hand" is: the intro stroke, else the pointer on the card.
        let active = false, mx = 0, my = 0, haveS = false
        if (playT0 >= 0) {
            const e = (now - playT0) / PLAY_MS
            if (e >= 1) {
                playT0 = -1
                ptr.hasLast = false
            } else {
                introPath(e, S)
                haveS = true
                mx = ((bpx + S[0] * iw) / cw) * 2 - 1
                my = ((bpx + S[1] * ih) / ch) * 2 - 1
                active = true
            }
        }
        if (playT0 < 0 && ptr.inside) {
            mx = ptr.nx
            my = ptr.ny
            active = true
        }

        // Lean toward it.
        const L = reduce ? 0 : s.lean
        const U = active ? -clamp(my, -1, 1) * L : 0
        const I = active ? clamp(mx, -1, 1) * L : 0
        const K = s.advanced.spring, C = s.advanced.damping
        spring(sp.rx, sp.vx, U, dt, K, C, tmp)
        sp.rx = tmp[0]; sp.vx = tmp[1]
        spring(sp.ry, sp.vy, I, dt, K, C, tmp)
        sp.ry = tmp[0]; sp.vy = tmp[1]
        spring(sp.hov, sp.vh, active ? 1 : 0, dt, K, C, tmp)
        sp.hov = tmp[0]; sp.vh = tmp[1]
        rotation(RF, pl.angle, pl.tilt + sp.rx, sp.ry)
        card.style.transform = cssMatrix(RF, P, ox, oy)
        spot.style.transform = `translate(${25 * mx}%, ${25 * my}%)`
        glare.style.opacity = String(clamp(sp.hov, 0, 1) * clamp(s.card.glare / 100, 0, 1))

        // Brush: the pointer's card-plane point through the leaning card.
        if (!haveS && playT0 < 0 && ptr.inside && ptr.moved) {
            unproject(RF, P, ox, oy, ptr.fx, ptr.fy, tmp)
            S[0] = (tmp[0] + cw / 2 - bpx) / iw
            S[1] = (tmp[1] + ch / 2 - bpx) / ih
            haveS = true
        }
        let stroke = false
        if (haveS) {
            if (ptr.hasLast) {
                const d = Math.hypot(S[0] - lastUv[0], (S[1] - lastUv[1]) * (ih / iw))
                if (d > 3e-4) {
                    stA[0] = lastUv[0]; stA[1] = lastUv[1]
                    stB[0] = S[0]; stB[1] = S[1]
                    stAmt = Math.min(0.6, (10 * d + 0.015) * s.brush.strength)
                    stroke = true
                }
            }
            lastUv[0] = S[0]; lastUv[1] = S[1]
            ptr.hasLast = true
        }
        ptr.moved = false
        draw(dt, stroke)

        // Keep resolution where the device can hold the frame rate.
        if (prevDraw) {
            const gap = now - prevDraw
            if (++drawnN > 30) {
                lateEma += (gap / Math.max(FRAME_MS, rafEma) - lateEma) * 0.1
                if (lateEma > 1.4 && q > 0.6) {
                    q = Math.max(0.6, Math.round((q - 0.1) * 10) / 10)
                    lateEma = 1
                    drawnN = 0
                    fastN = 0
                    buffers()
                } else if (lateEma < 1.08 && q < 1 && ++fastN > 120) {
                    q = Math.min(1, Math.round((q + 0.1) * 10) / 10)
                    fastN = 0
                    buffers()
                }
            }
        }
        prevDraw = now

        const settled =
            Math.abs(sp.rx - U) < 0.01 &&
            Math.abs(sp.ry - I) < 0.01 &&
            Math.abs(sp.vx) < 0.02 &&
            Math.abs(sp.vy) < 0.02 &&
            Math.abs(sp.hov - (active ? 1 : 0)) < 0.005
        if (energy > 0) linger = 30
        else if (linger > 0 && --linger === 0) {
            clearMask()
            draw(0, false)
        }
        if (playT0 >= 0 || energy > 0 || linger > 0 || !settled) {
            raf = requestAnimationFrame(frame)
            return
        }
        // At rest: one last frame at full resolution, then nothing.
        if (q < 1) {
            q = 1
            buffers()
            draw(0, false)
        }
        scheduleIdle()
    }

    function wake() {
        if (raf || !alive()) return
        last = performance.now()
        due = 0
        prevRaf = 0
        prevDraw = 0
        drawnN = 0
        raf = requestAnimationFrame(frame)
    }

    function play() {
        window.clearTimeout(introT)
        window.clearTimeout(idleT)
        if (dead) return
        playT0 = performance.now()
        ptr.hasLast = false
        wake()
    }
    function scheduleIdle() {
        window.clearTimeout(idleT)
        const r = get().entrance.replay
        if (!(r > 0) || dead || reduce) return
        idleT = window.setTimeout(() => (ptr.inside ? scheduleIdle() : play()), r * 1000)
    }

    // ---- input
    const onMove = (e: PointerEvent) => {
        // Chrome repeats a move at the same spot after layout; ignore it so a
        // resting cursor does not keep the loop awake.
        if (ptr.has && e.clientX === ptr.cx && e.clientY === ptr.cy) return
        if (!ptr.has) ptr.hasLast = false
        ptr.cx = e.clientX
        ptr.cy = e.clientY
        ptr.has = true
        ptr.moved = true
        window.clearTimeout(idleT)
        wake()
    }
    const onDown = (e: PointerEvent) => {
        if (!ptr.has) ptr.hasLast = false
        ptr.cx = e.clientX
        ptr.cy = e.clientY
        ptr.has = true
        ptr.moved = true
        window.clearTimeout(idleT)
        wake()
    }
    const onLeave = () => {
        ptr.has = false
        ptr.inside = false
        ptr.hasLast = false
        wake()
    }
    const onUp = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") onLeave()
    }
    const onScroll = () => {
        if (!ptr.has) return
        ptr.moved = true
        wake()
    }
    const onVis = () => wake()
    const onLost = (e: Event) => {
        e.preventDefault()
        lost = true
        if (raf) cancelAnimationFrame(raf)
        raf = 0
    }
    const onRestored = () => {
        lost = false
        if (init()) {
            layout()
            wake()
        }
    }
    root.addEventListener("pointermove", onMove)
    root.addEventListener("pointerdown", onDown)
    root.addEventListener("pointerleave", onLeave)
    root.addEventListener("pointercancel", onLeave)
    root.addEventListener("pointerup", onUp)
    window.addEventListener("scroll", onScroll, { passive: true, capture: true })
    document.addEventListener("visibilitychange", onVis)
    canvas.addEventListener("webglcontextlost", onLost)
    canvas.addEventListener("webglcontextrestored", onRestored)

    const ro = new ResizeObserver((entries) => {
        const r = entries[0].contentRect
        lw = r.width
        lh = r.height
        const b = root.getBoundingClientRect()
        shown = lw > 0 && b.width > 0 ? b.width / lw : 1
        layout()
        wake()
    })
    const io = new IntersectionObserver((entries) => {
        onScreen = entries[entries.length - 1].isIntersecting
        if (onScreen) wake()
    })

    if (!init()) {
        // No WebGL2: show the painted picture itself so the card still reads.
        canvas.style.display = "none"
        pic.style.cssText = "display:block;width:100%;height:100%"
        inner.appendChild(pic)
    }
    const s0 = get()
    if (s0.image) loadImage(s0.image)
    ro.observe(root)
    io.observe(root)

    return {
        update() {
            const s = get()
            ver++
            if (s.image !== imgSrc) loadImage(s.image)
            const en = s.entrance
            // Turning Animate on plays the stroke at once, so it can be seen
            // while editing.
            if (en.animate && !prevIntro && ready && !reduce) play()
            prevIntro = en.animate
            if (en.replay !== prevReplay) {
                prevReplay = en.replay
                scheduleIdle()
            }
            layout()
            wake()
        },
        dispose() {
            dead = true
            if (raf) cancelAnimationFrame(raf)
            raf = 0
            window.clearTimeout(introT)
            window.clearTimeout(idleT)
            ro.disconnect()
            io.disconnect()
            root.removeEventListener("pointermove", onMove)
            root.removeEventListener("pointerdown", onDown)
            root.removeEventListener("pointerleave", onLeave)
            root.removeEventListener("pointercancel", onLeave)
            root.removeEventListener("pointerup", onUp)
            window.removeEventListener("scroll", onScroll, { capture: true })
            document.removeEventListener("visibilitychange", onVis)
            canvas.removeEventListener("webglcontextlost", onLost)
            canvas.removeEventListener("webglcontextrestored", onRestored)
            gl?.getExtension("WEBGL_lose_context")?.loseContext()
            gl = null
        },
    }
}

// ---------------------------------------------------------------- component

export default function RippleCard({
    image,
    colors = ["#d4e7eb","#f2654d","#b8552b","#e7a47c","#f7c548"],
    offsetY = -250,
    background = "#0a0a0b",
    scale = 100,
    cardWidth = 500,
    cardHeight = 600,
    radius = 0,
    card,
    liquid,
    placement,
    entrance,
    brush,
    lean = 11,
    advanced,
    style,
}: RippleCardProps) {
    const settings: Settings = {
        image: imageOf(image),
        colors: Array.isArray(colors) ? colors : DEFAULT_COLORS,
        offsetY,
        scale,
        cardWidth,
        cardHeight,
        radius,
        card: { ...DEFAULT_CARD, ...card },
        liquid: { ...DEFAULT_LIQUID, ...liquid },
        placement: { ...DEFAULT_PLACEMENT, ...placement },
        entrance: { ...DEFAULT_ENTRANCE, ...entrance },
        brush: { ...DEFAULT_BRUSH, ...brush },
        lean,
        advanced: { ...DEFAULT_ADVANCED, ...advanced },
    }
    const sRef = useRef(settings)
    sRef.current = settings
    const key = JSON.stringify(settings)

    const rootRef = useRef<HTMLDivElement>(null)
    const wrapRef = useRef<HTMLDivElement>(null)
    const cardRef = useRef<HTMLDivElement>(null)
    const innerRef = useRef<HTMLDivElement>(null)
    const glareRef = useRef<HTMLDivElement>(null)
    const spotRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const engine = useRef<Engine | null>(null)

    useEffect(() => {
        const root = rootRef.current, wrap = wrapRef.current, cardEl = cardRef.current
        const inner = innerRef.current, glare = glareRef.current, spot = spotRef.current, canvas = canvasRef.current
        if (!root || !wrap || !cardEl || !inner || !glare || !spot || !canvas) return
        const e = createEngine({ root, wrap, card: cardEl, inner, glare, spot, canvas }, () => sRef.current)
        engine.current = e
        return () => {
            e.dispose()
            engine.current = null
        }
    }, [])

    useEffect(() => {
        engine.current?.update()
    }, [key])

    return (
        <div
            ref={rootRef}
            style={{
                position: "relative",
                width: "100%",
                height: "100%",
                aspectRatio: `${REF_W} / ${REF_H}`,
                overflow: "hidden",
                background,
                touchAction: "pan-y",
                ...style,
            }}
        >
            <div ref={wrapRef} style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, userSelect: "none", WebkitUserSelect: "none" }}>
                <div ref={cardRef} style={{ position: "absolute", inset: 0, boxSizing: "border-box" }}>
                    <div ref={innerRef} style={{ position: "absolute", overflow: "hidden", background: "rgba(0,0,0,0.06)" }}>
                        <canvas ref={canvasRef} style={{ display: "block", width: "100%", height: "100%" }} />
                    </div>
                    <div
                        ref={glareRef}
                        style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", opacity: 0, mixBlendMode: "soft-light" }}
                    >
                        <div
                            ref={spotRef}
                            style={{
                                position: "absolute",
                                left: "-50%",
                                top: "-50%",
                                width: "200%",
                                height: "200%",
                                background:
                                    "radial-gradient(circle at 50% 50%,rgba(255,255,255,.9) 0%,rgba(255,255,255,.35) 18%,rgba(255,255,255,0) 42%)",
                            }}
                        />
                    </div>
                </div>
            </div>
        </div>
    )
}

// ---------------------------------------------------------------- controls

// Control order arranged in the builder.
