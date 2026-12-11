/* eslint-disable */
// Delivered by Originkit · stack: nextjs · styling: tailwind
"use client";

import * as React from "react"
import { useEffect, useRef } from "react"
/** Tuning values. Stripped at publish; the tuned values are baked in here. */
const ADVANCED_DEFAULTS = {
    cycle: 15,
    turn: 50,
    pitch: 20,
    tilt: 15,
    ringSize: 40,
    bandWidth: 18,
    bandThickness: 8,
    fold: 100,
    twist: 100,
    saddle: 100,
    lobes: 80,
    lineCount: 14,
    lineSharpness: 24,
    rimSharpness: 4,
    rimBrightness: 160,
    dispersion: 70,
    filmShift: 60,
    glow: 100,
    glowRadius: 10,
    glassTint: "#222040",
    glassOpacity: 45,
    haloColor: "#A04020",
    // Was 15: the halo drew a red ring behind the glass. Off by default; the
    // Halo controls still bring it back.
    haloOpacity: 0,
    haloRadius: 22,
    haloOffset: 8,
    haze: 25,
    floorY: 82,
    reflectionBrightness: 90,
    reflectionBlur: 28,
    streaks: 60,
    offsetY: 0,
    quality: 80,
    grain: 0,
    vignette: 0,
    hover: 100,
}

// ── moved controls (builder) ──
/**
 * Controls moved in the builder: into Advanced, out of it, or into groups of
 * their own. The code reads each one where it was first written, so the props
 * are put back in that shape before anything reads them.
 */
const MOVED_CONTROLS: { into: Record<string, string>; out: Record<string, string> } = {"into":{},"out":{"hover":"advanced"}}
const GROUP_FALLBACKS: Record<string, any> = { advanced: ADVANCED_DEFAULTS }
function withMovedControls(props: any): any {
    const out = { ...props }
    for (const [k, g] of Object.entries(MOVED_CONTROLS.into)) out[k] = props?.[g]?.[k] ?? GROUP_FALLBACKS[g]?.[k]
    for (const [k, g] of Object.entries(MOVED_CONTROLS.out)) {
        if (out[k] !== undefined) out[g] = { ...(out[g] ?? {}), [k]: out[k] }
    }
    return out
}
// ── /moved controls ──

const VERT = `#version 300 es
void main() {
    vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

const SCENE_FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec2 uCenter;
uniform float uPhase;
uniform float uScale;
uniform float uMorph;
uniform float uIrid;
uniform vec2 uMouse;
uniform float uHover;
uniform vec3 uShape;
uniform vec4 uWarp;
uniform vec3 uTurn;
uniform vec2 uLines;
uniform vec4 uRim;
uniform vec4 uTint;
out vec4 fragColor;

const float TAU = 6.2831853;
vec3 gInfo = vec3(0.0);

mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// Closed glass band: a flattened torus whose space is bent, twisted and
// saddled by terms periodic in uPhase (one cycle = 2π), so the loop is seamless.
float sdf(vec3 p) {
    p /= uScale;
    float T = uPhase;
    float m = uMorph;
    p.xz *= rot(uTurn.x * sin(T) + uMouse.x * uTurn.y * uHover);
    p.yz *= rot(uTurn.z + 0.35 * uTurn.x * sin(T + 1.3) - uMouse.y * uTurn.y * uHover);
    p.yz *= rot(m * uWarp.x * 0.9 * sin(2.1 * p.x + T + 0.4));
    p.xz *= rot(m * uWarp.y * 0.8 * sin(2.0 * p.y - 2.0 * T + 0.7));
    float th = atan(p.y, p.x);
    float r = length(p.xy);
    p.z += m * uWarp.z * r * (0.32 * sin(2.0 * th + T) + 0.18 * sin(3.0 * th - 2.0 * T + 1.0));
    float R = uShape.x * (1.0 + m * uWarp.w * (0.2 * cos(3.0 * th - 2.0 * T) + 0.1 * sin(2.0 * th + 3.0 * T)));
    vec2 q = vec2(r - R, p.z);
    q = rot(m * uWarp.z * 0.9 * sin(th + 3.0 * T)) * q;
    vec2 ab = vec2(uShape.y * (1.0 + 0.35 * m * sin(2.0 * th - T + 2.0)), uShape.z);
    float k0 = length(q / ab);
    float k1 = length(q / (ab * ab));
    float d = k0 * (k0 - 1.0) / max(k1, 1e-4);
    gInfo = vec3(q.x / ab.x, q.y / ab.y, th);
    return d * uScale;
}

vec3 nrm(vec3 p) {
    vec2 e = vec2(1.0, -1.0) * 0.0015 * uScale;
    return normalize(e.xyy * sdf(p + e.xyy) + e.yyx * sdf(p + e.yyx) + e.yxy * sdf(p + e.yxy) + e.xxx * sdf(p + e.xxx));
}

float marchOut(vec3 ro, vec3 rd, float t, float tmax, int steps) {
    for (int i = 0; i < 128; i++) {
        if (i >= steps) break;
        float d = sdf(ro + rd * t);
        if (d < 0.001) return t;
        t += max(d * 0.45, 0.002);
        if (t > tmax) return -1.0;
    }
    return -1.0;
}

float marchIn(vec3 ro, vec3 rd, float tmax, int steps) {
    float t = 0.0;
    for (int i = 0; i < 64; i++) {
        if (i >= steps) break;
        float d = -sdf(ro + rd * t);
        if (d < 0.001) return t;
        t += max(d * 0.5, 0.002);
        if (t > tmax) return -1.0;
    }
    return -1.0;
}

vec3 film(float h) {
    vec3 pal = 0.5 + 0.5 * cos(TAU * (h + vec3(0.0, 0.33, 0.67)));
    return max(mix(vec3(1.0), pal, uIrid), 0.0);
}

// Studio surroundings the glass reflects and refracts: thin strip lights,
// a soft top box and vertical bars. Mostly dark, so the glass reads clear.
float envI(vec3 d) {
    float a = atan(d.x, d.z);
    float e = d.y;
    float top = smoothstep(0.35, 0.9, e) * 1.4;
    float band = pow(0.5 + 0.5 * cos(e * 11.0 + 0.8 * sin(a * 2.0 + uPhase)), 22.0) * 1.3;
    float vert = pow(0.5 + 0.5 * cos(a * 5.0 + 0.6 * e), 40.0) * smoothstep(-0.3, 0.4, e) * 1.1;
    float side = smoothstep(0.6, 0.95, abs(d.x)) * 0.5;
    return top + band + vert + side;
}

vec3 envCol(vec3 d, float h) {
    return envI(d) * film(h + 0.18 * d.y + 0.12 * atan(d.x, d.z));
}

// Light leaving the glass, refracted per channel so the colours split.
vec3 spectral(vec3 rdi, vec3 nOut, float h) {
    float dsp = uRim.z * 0.05 * clamp(uIrid, 0.0, 1.4);
    vec3 dr = refract(rdi, -nOut, 1.47 - dsp);
    vec3 dg = refract(rdi, -nOut, 1.47);
    vec3 db = refract(rdi, -nOut, 1.47 + dsp);
    if (dot(dr, dr) < 0.01) dr = reflect(rdi, -nOut);
    if (dot(dg, dg) < 0.01) dg = reflect(rdi, -nOut);
    if (dot(db, db) < 0.01) db = reflect(rdi, -nOut);
    return vec3(envCol(dr, h).r, envCol(dg, h).g, envCol(db, h).b);
}

vec3 shade(vec3 p, vec3 n, vec3 rd, float w) {
    sdf(p);
    vec3 inf = gInfo;
    float T = uPhase;
    float g = 1.0 - abs(dot(n, rd));
    float ang = atan(n.y, n.x) / TAU;
    float rim = (pow(g, uRim.x) * uRim.y + pow(g, uRim.x * 4.0) * uRim.y * 1.5) * (1.0 + 0.25 * uHover);
    vec3 rimCol = mix(film(0.95 - ang + uRim.w * g), vec3(1.0), pow(g, 14.0));
    float s = inf.x;
    vec3 ph = s * uLines.x * 0.5 + vec3(-1.0, 0.0, 1.0) * uRim.z * 0.09 * clamp(uIrid, 0.0, 1.0) + 0.06 * sin(inf.z * 3.0 + T);
    vec3 ln = pow(0.5 + 0.5 * cos(TAU * ph), vec3(uLines.y));
    float pool = 0.55 + 0.45 * sin(inf.z * 2.0 + T * 2.0 + s * 2.5);
    vec3 lineCol = ln * film(s * 0.35 + uRim.w * g + 0.25 * sin(inf.z + T)) * (0.25 + 0.9 * g) * pool;
    float F = 0.04 + 0.96 * pow(g, 5.0);
    vec3 refl = envCol(reflect(rd, n), s * 0.3 + uRim.w * g + 0.2) * (0.15 + F * 1.4);
    vec3 L = normalize(vec3(-0.45, 0.8, 0.55));
    vec3 L2 = normalize(vec3(0.6, -0.3, 0.7));
    vec3 rr = reflect(rd, n);
    float spec = pow(max(dot(rr, L), 0.0), 48.0) * 1.2 + pow(max(dot(rr, L2), 0.0), 64.0) * 0.6;
    vec3 tint = uTint.rgb * uTint.a * (0.4 + 0.6 * g);
    return w * (rim * rimCol + lineCol * 0.7 + refl + spec + tint);
}

void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y - uCenter;
    vec3 ro = vec3(0.0, 0.0, 3.5);
    vec3 rd = normalize(vec3(uv, -1.6));
    float br = 1.35 * uScale;
    float b = dot(ro, rd);
    float h = b * b - (dot(ro, ro) - br * br);
    if (h < 0.0) { fragColor = vec4(0.0); return; }
    h = sqrt(h);
    float t0 = max(-b - h, 0.0);
    float t1 = -b + h;
    vec3 col = vec3(0.0);
    float a = 0.0;
    float t = marchOut(ro, rd, t0, t1, 100);
    if (t > 0.0) {
        vec3 p = ro + rd * t;
        vec3 n = nrm(p);
        col += shade(p, n, rd, 1.0);
        a = 1.0;
        float g = 1.0 - abs(dot(n, rd));
        float F = 0.04 + 0.96 * pow(g, 5.0);
        float hue = uRim.w * g + 0.1 * sin(uPhase);
        vec3 rdi = refract(rd, n, 1.0 / 1.47);
        vec3 pi = p - n * 0.004 * uScale;
        float ti = marchIn(pi, rdi, 1.6 * uScale, 48);
        if (ti > 0.0) {
            vec3 p2 = pi + rdi * ti;
            vec3 n2 = nrm(p2);
            col += shade(p2, n2, rdi, 0.55);
            vec3 trans = spectral(rdi, n2, hue) * (1.0 - F);
            vec3 rdo = refract(rdi, -n2, 1.47);
            if (dot(rdo, rdo) < 0.01) rdo = reflect(rdi, -n2);
            vec3 p3o = p2 + n2 * 0.004 * uScale;
            float t3 = marchOut(p3o, rdo, 0.0, 2.6 * uScale, 64);
            if (t3 > 0.0) {
                vec3 p3 = p3o + rdo * t3;
                col += shade(p3, nrm(p3), rdo, 0.45);
                col += trans * 0.4;
            } else {
                col += trans * 0.8;
            }
        } else {
            col += envCol(rdi, hue) * 0.3 * (1.0 - F);
        }
    }
    fragColor = vec4(col, a);
}`

const COMP_FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform sampler2D uTex;
uniform vec3 uBg;
uniform vec2 uCenter;
uniform vec4 uRing;
uniform vec3 uRingCol;
uniform float uHaze;
uniform vec4 uFloor;
uniform vec2 uGlow;
uniform vec2 uFx;
uniform float uTime;
uniform float uScale;
uniform float uOcc;
out vec4 fragColor;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main() {
    vec2 fc = gl_FragCoord.xy;
    vec2 tuv = fc / uRes;
    vec2 P = (fc - 0.5 * uRes) / uRes.y;
    vec4 obj = texture(uTex, tuv);
    vec3 col = uBg * (1.0 - obj.a * uOcc * 0.5);

    vec2 hp = (P - uCenter) / max(uScale, 0.1);
    col += vec3(0.051, 0.031, 0.024) * uHaze * exp(-dot(hp, hp) / 0.12);

    // Halo ring behind the glass; skipped entirely at zero opacity.
    if (uRing.z > 0.0) {
        float rdist = abs(length(P - vec2(uCenter.x, uRing.y)) - uRing.x);
        float ring = exp(-pow(rdist / uRing.w, 2.0)) + 0.25 * exp(-rdist / (uRing.w * 4.0));
        col += uRingCol * uRing.z * ring * (1.0 - obj.a * uOcc * 1.5);
    }

    col += obj.rgb;

    vec3 bl = vec3(0.0);
    for (int i = 0; i < 12; i++) {
        float an = float(i) * 0.5235988;
        vec2 o = vec2(cos(an), sin(an)) * uGlow.y / uRes;
        vec3 s1 = texture(uTex, tuv + o).rgb;
        vec3 s2 = texture(uTex, tuv + o * 2.2).rgb;
        bl += max(s1 - 0.3, 0.0) * 0.7 + max(s2 - 0.3, 0.0) * 0.3;
    }
    col += bl / 12.0 * uGlow.x;

    float fy = uFloor.x;
    if (P.y < fy) {
        float dy = fy - P.y;
        float band = 0.5 + 0.5 * cos(6.2831853 * P.y / 0.0167);
        float jit = (hash(vec2(floor(fc.y / 2.0), 1.0)) - 0.5) * 0.012 * uFloor.w;
        vec3 acc = vec3(0.0);
        for (int k = 0; k < 7; k++) {
            float sy = fy + dy + (float(k) - 3.0) / 3.0 * uFloor.y;
            vec2 suv = vec2((P.x + jit) * uRes.y / uRes.x + 0.5, sy + 0.5);
            acc += texture(uTex, suv).rgb;
        }
        acc /= 7.0;
        float fade = exp(-dy * 4.0 / max(uScale, 0.3));
        col += acc * uFloor.z * fade * mix(1.0, 0.35 + 0.65 * band, uFloor.w);
    }

    vec2 vq = (tuv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    col *= 1.0 - uFx.y * smoothstep(0.25, 0.95, length(vq) * 0.9);
    col += (hash(fc + fract(uTime) * 97.0) - 0.5) * uFx.x * 0.15;
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
    const s = gl.createShader(type)
    if (!s) throw new Error("Could not create shader")
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(s)
        gl.deleteShader(s)
        throw new Error(log || "Shader compile failed")
    }
    return s
}

function makeProgram(gl: WebGL2RenderingContext, fs: string) {
    const v = compile(gl, gl.VERTEX_SHADER, VERT)
    const f = compile(gl, gl.FRAGMENT_SHADER, fs)
    const prog = gl.createProgram()
    if (!prog) throw new Error("Could not create program")
    gl.attachShader(prog, v)
    gl.attachShader(prog, f)
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || "Link failed")
    gl.deleteShader(v)
    gl.deleteShader(f)
    return prog
}

function uniforms(gl: WebGL2RenderingContext, prog: WebGLProgram, names: string[]) {
    const out: Record<string, WebGLUniformLocation> = {}
    for (const n of names) {
        const l = gl.getUniformLocation(prog, n)
        if (l === null) throw new Error(`Uniform ${n} not found`)
        out[n] = l
    }
    return out
}

function parseRgb(input: any): [number, number, number] {
    if (typeof input !== "string") return [0, 0, 0]
    let s = input.trim()
    const v = s.match(/^var\([^,]+,\s*(.+)\)$/)
    if (v) s = v[1].trim()
    if (s[0] === "#") {
        let h = s.slice(1)
        if (h.length === 3 || h.length === 4) h = h.split("").map((x) => x + x).join("")
        const n = parseInt(h.slice(0, 6), 16)
        if (isNaN(n)) return [0, 0, 0]
        return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
    }
    const m = s.match(/rgba?\(([^)]+)\)/i)
    if (m) {
        const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat)
        return [(p[0] || 0) / 255, (p[1] || 0) / 255, (p[2] || 0) / 255]
    }
    return [0, 0, 0]
}

const SCENE_UNIFORMS = ["uRes", "uCenter", "uPhase", "uScale", "uMorph", "uIrid", "uMouse", "uHover", "uShape", "uWarp", "uTurn", "uLines", "uRim", "uTint"]
const COMP_UNIFORMS = ["uRes", "uTex", "uBg", "uCenter", "uRing", "uRingCol", "uHaze", "uFloor", "uGlow", "uFx", "uTime", "uScale", "uOcc"]

/**
 * Morphing Glass Torus
 *
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 800
 */
export default function MorphingGlassTorus(props: any) {
    props = withMovedControls(props)
    const {
        speed = 79,
        scale = 80,
        morph = 41,
        iridescence = 70,
        reflection = 30,
        background = "#000000",
        style,
    } = props

    const rootRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const propsRef = useRef<any>(props)
    propsRef.current = { ...props, speed, scale, morph, iridescence, reflection, background }

    useEffect(() => {
        const root = rootRef.current
        const canvas = canvasRef.current
        if (!root || !canvas) return
        const gl = canvas.getContext("webgl2", {
            antialias: false,
            alpha: false,
            premultipliedAlpha: false,
            preserveDrawingBuffer: true,
        })
        if (!gl) return

        let sceneProg: WebGLProgram
        let compProg: WebGLProgram
        let su: Record<string, WebGLUniformLocation>
        let cu: Record<string, WebGLUniformLocation>
        try {
            sceneProg = makeProgram(gl, SCENE_FRAG)
            compProg = makeProgram(gl, COMP_FRAG)
            su = uniforms(gl, sceneProg, SCENE_UNIFORMS)
            cu = uniforms(gl, compProg, COMP_UNIFORMS)
        } catch (err) {
            console.error(err)
            return
        }

        const vao = gl.createVertexArray()
        const tex = gl.createTexture()
        const fbo = gl.createFramebuffer()

        let cssW = root.offsetWidth
        let cssH = root.offsetHeight
        const ro = new ResizeObserver(() => {
            cssW = root.offsetWidth
            cssH = root.offsetHeight
        })
        ro.observe(root)

        const reduce =
            typeof window !== "undefined" && window.matchMedia
                ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
                : false

        const ptr = { tx: 0, ty: 0, over: 0, down: false }
        const onMove = (e: PointerEvent) => {
            const t = e.target as HTMLElement
            const w = t.offsetWidth || root.offsetWidth || 1
            const h = t.offsetHeight || root.offsetHeight || 1
            ptr.tx = (e.offsetX / w) * 2 - 1
            ptr.ty = 1 - (e.offsetY / h) * 2
            ptr.over = 1
        }
        const onEnter = () => (ptr.over = 1)
        const onLeave = () => {
            ptr.over = 0
            ptr.down = false
        }
        const onDown = () => (ptr.down = true)
        const onUp = () => (ptr.down = false)
        root.addEventListener("pointermove", onMove)
        root.addEventListener("pointerenter", onEnter)
        root.addEventListener("pointerleave", onLeave)
        root.addEventListener("pointerdown", onDown)
        window.addEventListener("pointerup", onUp)
        window.addEventListener("pointercancel", onUp)

        let W = 0
        let H = 0
        let sw = 0
        let sh = 0
        let raf = 0
        let last = -1
        let phase = 0
        let mx = 0
        let my = 0
        let hov = 0
        let boost = 1

        const frame = (now: number) => {
            raf = requestAnimationFrame(frame)
            const dt = last < 0 ? 0 : Math.min((now - last) / 1000, 1 / 20)
            last = now
            const p = propsRef.current
            const adv = { ...ADVANCED_DEFAULTS, ...(p.advanced ?? {}) }

            const dpr = Math.min(window.devicePixelRatio || 1, 2)
            const cw = Math.max(1, Math.round(cssW * dpr))
            const ch = Math.max(1, Math.round(cssH * dpr))
            if (cw !== W || ch !== H) {
                W = cw
                H = ch
                canvas.width = W
                canvas.height = H
            }
            const q = Math.min(Math.max(adv.quality, 20), 100) / 100
            const nsw = Math.max(1, Math.round(W * q))
            const nsh = Math.max(1, Math.round(H * q))
            if (nsw !== sw || nsh !== sh) {
                sw = nsw
                sh = nsh
                gl.bindTexture(gl.TEXTURE_2D, tex)
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, sw, sh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
                gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
                gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
            }

            const k = 1 - Math.exp(-dt * 4)
            mx += ((ptr.over ? ptr.tx : 0) - mx) * k
            my += ((ptr.over ? ptr.ty : 0) - my) * k
            hov += (ptr.over - hov) * k
            boost += ((ptr.down ? 2.2 : 1) - boost) * (1 - Math.exp(-dt * 3))
            const hoverAmt = Math.max(0, adv.hover) / 50

            const rate = Math.max(0, p.speed) / 50
            const cycle = Math.max(1, adv.cycle)
            if (!reduce) phase = (phase + dt * rate * boost * (Math.PI * 2) / cycle) % (Math.PI * 2)

            const s = Math.max(0.1, p.scale / 100)
            const cy = adv.offsetY / 100
            const floorY = cy - (adv.floorY / 100 - 0.5) * s
            const tint = parseRgb(adv.glassTint)
            const ringCol = parseRgb(adv.haloColor)
            const bg = parseRgb(p.background)
            const deg = Math.PI / 180

            gl.bindVertexArray(vao)

            gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
            gl.viewport(0, 0, sw, sh)
            gl.useProgram(sceneProg)
            gl.uniform2f(su.uRes, sw, sh)
            gl.uniform2f(su.uCenter, 0, cy)
            gl.uniform1f(su.uPhase, phase)
            gl.uniform1f(su.uScale, s)
            gl.uniform1f(su.uMorph, Math.max(0, p.morph) / 60)
            gl.uniform1f(su.uIrid, Math.min(Math.max(p.iridescence, 0) / 70, 1.4))
            gl.uniform2f(su.uMouse, mx, my)
            gl.uniform1f(su.uHover, hov * hoverAmt)
            gl.uniform3f(su.uShape, adv.ringSize / 100, adv.bandWidth / 100, Math.max(1, adv.bandThickness) / 100)
            gl.uniform4f(su.uWarp, adv.fold / 100, adv.twist / 100, adv.saddle / 100, adv.lobes / 100)
            gl.uniform3f(su.uTurn, adv.turn * deg, adv.tilt * deg, adv.pitch * deg)
            gl.uniform2f(su.uLines, adv.lineCount, Math.max(1, adv.lineSharpness))
            gl.uniform4f(su.uRim, Math.max(1, adv.rimSharpness), adv.rimBrightness / 100, adv.dispersion / 100, adv.filmShift / 100)
            gl.uniform4f(su.uTint, tint[0], tint[1], tint[2], adv.glassOpacity / 100)
            gl.drawArrays(gl.TRIANGLES, 0, 3)

            gl.bindFramebuffer(gl.FRAMEBUFFER, null)
            gl.viewport(0, 0, W, H)
            gl.useProgram(compProg)
            gl.activeTexture(gl.TEXTURE0)
            gl.bindTexture(gl.TEXTURE_2D, tex)
            gl.uniform1i(cu.uTex, 0)
            gl.uniform2f(cu.uRes, W, H)
            gl.uniform3f(cu.uBg, bg[0], bg[1], bg[2])
            gl.uniform2f(cu.uCenter, 0, cy)
            gl.uniform4f(cu.uRing, (adv.haloRadius / 100) * s, cy - (adv.haloOffset / 100) * s, adv.haloOpacity / 100, 1.5 / 900)
            gl.uniform3f(cu.uRingCol, ringCol[0], ringCol[1], ringCol[2])
            gl.uniform1f(cu.uHaze, adv.haze / 40)
            gl.uniform4f(
                cu.uFloor,
                floorY,
                adv.reflectionBlur / 900,
                (Math.max(0, p.reflection) / 50) * (adv.reflectionBrightness / 100),
                adv.streaks / 100
            )
            gl.uniform2f(cu.uGlow, (adv.glow / 100) * (1 + 0.3 * hov * hoverAmt), (adv.glowRadius * H) / 900)
            gl.uniform2f(cu.uFx, adv.grain / 100, adv.vignette / 100)
            gl.uniform1f(cu.uTime, (now / 1000) % 1000)
            gl.uniform1f(cu.uScale, s)
            gl.uniform1f(cu.uOcc, adv.glassOpacity / 100)
            gl.drawArrays(gl.TRIANGLES, 0, 3)
        }
        raf = requestAnimationFrame(frame)

        return () => {
            cancelAnimationFrame(raf)
            ro.disconnect()
            root.removeEventListener("pointermove", onMove)
            root.removeEventListener("pointerenter", onEnter)
            root.removeEventListener("pointerleave", onLeave)
            root.removeEventListener("pointerdown", onDown)
            window.removeEventListener("pointerup", onUp)
            window.removeEventListener("pointercancel", onUp)
            gl.deleteFramebuffer(fbo)
            gl.deleteTexture(tex)
            gl.deleteVertexArray(vao)
            gl.deleteProgram(sceneProg)
            gl.deleteProgram(compProg)
        }
    }, [])

    return (
        <div
            ref={rootRef}
            style={{
                minWidth: 1200,
                minHeight: 800,
                width: "100%",
                height: "100%",
                position: "relative",
                overflow: "hidden",
                background,
                ...style,
            }}
        >
            <canvas
                ref={canvasRef}
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }}
            />
        </div>
    )
}

