"use client"

import * as React from "react"
import { ArrowRight } from "lucide-react"

export interface CloudLedgeHeroProps {
  eyebrow?: string
  word?: string
  blurb?: string
  ctaLabel?: string
  ctaHref?: string
  onCtaClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void
  name?: string
  height?: string
  imageBase?: string
  fontHref?: string | null
  reducedMotion?: boolean
  className?: string
}

const IMG_BASE = "https://kedhar-components.pages.dev/cloud-ledge-hero/"

const PAL = {
  card: "#0e1526",
  ink: "#efe7d8",
  soft: "rgba(239,231,216,0.82)",
}
const INK_RGB = [239, 231, 216]
const WARM_RGB = [255, 217, 166]

export const ART_W = 1536
export const ART_H = 1024
export const BLEED = 28
export const LAND = [
  611, 602, 584, 575, 566, 558, 521, 505, 490, 477, 476, 475, 355, 333, 340, 533, 549, 557, 578, 589, 589, 585, 573, 572,
  582, 605, 607, 625, 633, 639, 643, 638, 644, 653, 673, 743, 823, 839, 869, 958, 978, 1008, 1024, 1024, 1024, 1024, 1024,
  1024,
]
export const LAPTOP = { x: 634, y: 686 }
export const WIRES = [
  [417, 357, -40, 402, 34],
  [471, 344, -40, 380, 30],
]
export const POLE_COLS = [12, 13, 14]
export const TEXT_GAP = 14

export interface TextRect {
  l: number
  r: number
  t: number
  b: number
}

export function mode(w: number) {
  return w < 600 ? "phone" : w < 760 ? "compact" : "wide"
}

export function artBox(w: number, h: number, text: TextRect[] = [], footLine = h) {
  const cover = Math.max((w + 2 * BLEED) / ART_W, (h + 2 * BLEED) / ART_H)
  const col = ART_W / LAND.length
  let drop = 0
  let s = cover
  let x = 0
  let y = 0
  const place = () => {
    s = Math.max(cover, (h + 2 * BLEED + drop) / ART_H)
    y = h + BLEED + drop - ART_H * s
    x = mode(w) === "phone" ? w * 0.6 - LAPTOP.x * s : (w - ART_W * s) / 2
    x = Math.min(-BLEED, Math.max(w + BLEED - ART_W * s, x))
  }
  place()
  for (let pass = 0; pass < 60; pass++) {
    let need = 0
    text.forEach((t, k) => {
      const i0 = Math.max(0, Math.floor((t.l - x) / s / col))
      const i1 = Math.min(LAND.length - 1, Math.floor((t.r - x) / s / col))
      for (let i = i0; i <= i1; i++) {
        const floor = k === 0 && POLE_COLS.indexOf(i) >= 0 ? t.t + (t.b - t.t) * 0.5 : t.b + TEXT_GAP
        need = Math.max(need, floor - (y + LAND[i] * s))
      }
    })
    if (need < 0.5) break
    drop += need
    place()
  }
  const maxDrop = drop - Math.max(0, y + LAPTOP.y * s - footLine)
  if (maxDrop < drop) {
    drop = Math.max(0, maxDrop)
    place()
  }
  return { s, x, y, w: ART_W * s, h: ART_H * s, drop }
}

export function wordSize(w: number, h: number) {
  const m = mode(w)
  if (m === "phone") return Math.min(0.18 * w, 0.28 * h)
  if (m === "compact") return Math.min(0.14 * w, 0.28 * h)
  return Math.min(0.165 * w, 0.32 * h, (0.32 * h * 2.1 * h) / w)
}

export function lift(d: number) {
  return Math.exp(-d * d * 1.6)
}

export function easeFor(dt: number, k: number) {
  return 1 - Math.pow(1 - k, Math.min(dt, 64) / 16.67)
}

const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .6 0'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>\")"

const EASE = "cubic-bezier(.22,.61,.36,1)"

const CSS = [
  ".cle-root{container-type:size;position:relative;overflow:hidden;font-family:'Plus Jakarta Sans',sans-serif;-webkit-font-smoothing:antialiased}",
  ".cle-root *{box-sizing:border-box}",
  ".cle-root img{max-width:none}",
  ".cle-card{position:absolute;inset:0;overflow:hidden;container-type:size;isolation:isolate}",
  ".cle-l{position:absolute;left:0;top:0;will-change:transform}",
  ".cle-l img{position:absolute;left:0;top:0;display:block;user-select:none;-webkit-user-drag:none}",
  ".cle-drift{position:absolute;inset:0}",
  ".cle-mist{position:absolute;inset:0;pointer-events:none;mix-blend-mode:screen}",
  ".cle-mist i{position:absolute;display:block;border-radius:50%;width:70cqw;height:26cqh;left:40cqw;top:52cqh;background:radial-gradient(closest-side,rgba(170,190,230,.16),rgba(170,190,230,0))}",
  ".cle-mist i+i{width:52cqw;height:20cqh;left:58cqw;top:66cqh;background:radial-gradient(closest-side,rgba(210,215,240,.12),rgba(210,215,240,0))}",
  ".cle-wires{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}",
  ".cle-wires path{fill:none;stroke:#141110;stroke-width:1.6px;vector-effect:non-scaling-stroke;stroke-linecap:round}",
  ".cle-sway{transform-box:view-box;transform-origin:444px 350px}",
  ".cle-grain{position:absolute;inset:-60px;pointer-events:none;opacity:.2;mix-blend-mode:overlay;background-image:" + GRAIN + "}",
  ".cle-vig{position:absolute;inset:0;pointer-events:none;background:linear-gradient(to top,rgba(7,10,20,.88),rgba(7,10,20,.6) clamp(48px,10cqh,96px),rgba(7,10,20,0) clamp(128px,26cqh,240px)),linear-gradient(to bottom,rgba(7,10,20,.25),rgba(7,10,20,0) 22%)}",
  ".cle-grid{position:absolute;inset:0;display:grid;padding:clamp(24px,4cqw,48px) clamp(16px,4cqw,64px) clamp(24px,3.2cqw,40px);grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto minmax(0,1fr) auto;grid-template-areas:'head mark' 'head side' '. .' 'foot foot';column-gap:32px;pointer-events:none;color:" + PAL.ink + "}",
  ".cle-ghost{visibility:hidden}",
  ".cle-head{grid-area:head;align-self:start;justify-self:start;min-width:0}",
  ".cle-eyebrow{margin:0 0 8px;font-size:clamp(14px,1.3cqw,18px);font-weight:600;letter-spacing:-.005em;line-height:1.35;color:" + PAL.ink + "}",
  ".cle-word{margin:0;font-family:Fraunces,Georgia,serif;font-style:italic;font-weight:360;font-size:var(--cle-ws,min(16.5cqw,32cqh));line-height:.92;letter-spacing:-.025em;white-space:nowrap;font-variation-settings:'opsz' 144,'SOFT' 0,'WONK' 1;color:" + PAL.ink + "}",
  ".cle-ch{display:inline-block}",
  ".cle-ci{display:inline-block;will-change:transform}",
  ".cle-mark{grid-area:mark;justify-self:end;align-self:start;padding:8px 16px;border-radius:10px;border:1px solid rgba(239,231,216,.24);background:rgba(14,21,38,.72);font-family:Fraunces,Georgia,serif;font-style:italic;font-size:18px;letter-spacing:-.01em;color:" + PAL.ink + "}",
  ".cle-side{grid-area:side;justify-self:end;align-self:end;display:flex;flex-direction:column;align-items:flex-start;gap:16px;max-width:min(36ch,32cqw)}",
  ".cle-blurb{margin:0;font-size:clamp(14px,1.12cqw,17px);line-height:1.55;color:" + PAL.soft + "}",
  ".cle-cta{pointer-events:auto;display:inline-flex;align-items:center;gap:8px;padding:12px 24px;min-height:48px;border-radius:12px;border:1px solid #ffd9a6;background:#ffd9a6;color:#0e1526;font-size:15px;font-weight:700;letter-spacing:-.01em;text-decoration:none;line-height:1;transition:background-color .18s " + EASE + ",transform .12s " + EASE + ",box-shadow .18s " + EASE + "}",
  ".cle-cta svg{width:18px;height:18px;transition:transform .2s " + EASE + "}",
  ".cle-cta:hover{background:#ffe6c2;box-shadow:0 8px 24px -8px rgba(255,217,166,.45)}",
  ".cle-cta:active{transform:scale(.98)}",
  ".cle-cta:hover svg{transform:translateX(3px)}",
  ".cle-cta:focus-visible{outline:3px solid #ffd9a6;outline-offset:4px}",
  ".cle-foot{grid-area:foot;display:flex;align-items:center;justify-content:space-between;gap:16px;font-size:14px;line-height:1.2}",
  ".cle-brand{font-family:Fraunces,Georgia,serif;font-style:italic;font-size:18px;font-weight:500;color:" + PAL.ink + "}",
  ".cle-note{font-size:13px;font-weight:500;color:" + PAL.soft + "}",
  "@container (max-width:759px){.cle-side{max-width:min(30ch,38cqw)}}",
  "@container (max-width:599px){.cle-grid{grid-template-rows:auto auto minmax(0,1fr) auto;grid-template-areas:'head mark' 'side side' '. .' 'foot foot'}.cle-side{justify-self:start;align-self:start;margin-top:16px;max-width:36ch}.cle-note{display:none}}",
  ".cle-root:not([data-ready=true]) .cle-in{opacity:0}",
  "@keyframes cle-fade{from{opacity:0}to{opacity:1}}",
  "@keyframes cle-up{from{opacity:0;transform:translateY(var(--rise,14px))}to{opacity:1;transform:translateY(0)}}",
  "@keyframes cle-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}",
  "@keyframes cle-drift{from{transform:translateX(-15px)}to{transform:translateX(15px)}}",
  "@keyframes cle-mist{from{transform:translateX(-6cqw)}to{transform:translateX(5cqw)}}",
  "@keyframes cle-sway{from{transform:rotate(-.35deg)}to{transform:rotate(.35deg)}}",
  "@keyframes cle-grain{0%{transform:translate(0,0)}25%{transform:translate(-23px,17px)}50%{transform:translate(19px,-29px)}75%{transform:translate(-11px,-13px)}100%{transform:translate(0,0)}}",
  ".cle-root[data-ready=true] .cle-in{animation:cle-up 1.15s " + EASE + " var(--d,0s) both}",
  ".cle-root[data-ready=true] .cle-fade{animation-name:cle-fade;animation-duration:1.4s}",
  ".cle-root[data-ready=true] .cle-wires path{stroke-dasharray:1;animation:cle-draw 1.6s cubic-bezier(.45,.05,.25,1) .55s both}",
  ".cle-root[data-ready=true] .cle-drift{animation:cle-drift 26s ease-in-out -13s infinite alternate}",
  ".cle-root[data-ready=true] .cle-mist i{animation:cle-mist 19s ease-in-out infinite alternate}",
  ".cle-root[data-ready=true] .cle-mist i+i{animation-duration:27s;animation-direction:alternate-reverse}",
  ".cle-root[data-ready=true] .cle-sway{animation:cle-sway 7s ease-in-out infinite alternate}",
  ".cle-root[data-ready=true] .cle-grain{animation:cle-grain 1.2s steps(4) infinite}",
  ".cle-root[data-reduced=true] .cle-in,.cle-root[data-reduced=true] .cle-drift,.cle-root[data-reduced=true] .cle-mist i,.cle-root[data-reduced=true] .cle-sway,.cle-root[data-reduced=true] .cle-grain,.cle-root[data-reduced=true] .cle-wires path{animation:none!important;opacity:1!important;transform:none!important;stroke-dashoffset:0!important}",
  "@media (prefers-reduced-motion:reduce){.cle-root .cle-in,.cle-root .cle-drift,.cle-root .cle-mist i,.cle-root .cle-sway,.cle-root .cle-grain,.cle-root .cle-wires path{animation:none!important;opacity:1!important;transform:none!important;stroke-dashoffset:0!important}.cle-cta,.cle-cta svg{transition:none}}",
].join("\n")

const BEAT = { sky: 0, land: 0.35, eyebrow: 0.7, word: 1.0, blurb: 1.5, cta: 1.8, chrome: 2.1 }
const LETTER_STEP = 0.06

function delay(s: number, rise?: string): React.CSSProperties {
  const st: Record<string, string> = { "--d": s.toFixed(2) + "s" }
  if (rise) st["--rise"] = rise
  return st as React.CSSProperties
}

function mix(t: number) {
  const c = INK_RGB.map((v, i) => Math.round(v + (WARM_RGB[i] - v) * t))
  return "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")"
}

export default function CloudLedgeHero({
  eyebrow = "Canestep, guiding every mile",
  word = "Calmstep",
  blurb = "Supportive walking canes with warm path lighting and quiet curb alerts for older adults living with low vision.",
  ctaLabel = "Explore Canestep",
  ctaHref = "#interactive-cane",
  onCtaClick,
  name = "Canestep",
  height = "min(86svh, 800px)",
  imageBase = IMG_BASE,
  fontHref = null,
  reducedMotion = false,
  className = "",
}: CloudLedgeHeroProps) {
  const cardRef = React.useRef<HTMLDivElement | null>(null)
  const skyRef = React.useRef<HTMLDivElement | null>(null)
  const wordRef = React.useRef<HTMLDivElement | null>(null)
  const landRef = React.useRef<HTMLDivElement | null>(null)
  const lettersRef = React.useRef<(HTMLSpanElement | null)[]>([])
  const pointer = React.useRef({ x: 0, y: 0, tx: 0, ty: 0, inside: false, last: -1e9 })

  const ghostRef = React.useRef<HTMLDivElement | null>(null)
  const sideRef = React.useRef<HTMLDivElement | null>(null)
  const footRef = React.useRef<HTMLDivElement | null>(null)

  const [size, setSize] = React.useState({ w: 0, h: 0, text: [] as TextRect[], foot: 0 })
  const [fontsReady, setFontsReady] = React.useState(false)
  const [loaded, setLoaded] = React.useState(0)
  const [imgTimeout, setImgTimeout] = React.useState(false)

  const letters = React.useMemo(() => Array.from(word), [word])
  const box = size.w > 0 && size.text.length ? artBox(size.w, size.h, size.text, size.foot) : null
  const ready = fontsReady && (loaded >= 2 || imgTimeout) && box !== null

  React.useEffect(() => {
    let done = false
    const finish = () => {
      if (!done) {
        done = true
        setFontsReady(true)
      }
    }
    const timer = window.setTimeout(finish, 1400)
    const waitFaces = () => {
      if (!document.fonts || !document.fonts.load) return finish()
      Promise.all([
        document.fonts.load("italic 360 80px Fraunces", word),
        document.fonts.load("600 16px 'Plus Jakarta Sans'", eyebrow),
      ]).then(finish, finish)
    }
    waitFaces()
    return () => {
      done = true
      window.clearTimeout(timer)
    }
  }, [fontHref, word, eyebrow])

  React.useEffect(() => {
    const t = window.setTimeout(() => setImgTimeout(true), 2500)
    return () => window.clearTimeout(t)
  }, [])

  React.useEffect(() => {
    const el = cardRef.current
    if (!el || !fontsReady) return
    const measure = () => {
      const r = el.getBoundingClientRect()
      el.style.setProperty("--cle-ws", wordSize(r.width, r.height).toFixed(2) + "px")
      const rel = (n: Element | null | undefined): TextRect => {
        const b = n ? n.getBoundingClientRect() : r
        return { l: b.left - r.left, r: b.right - r.left, t: b.top - r.top, b: b.bottom - r.top }
      }
      const g = ghostRef.current
      const text = [rel(g && g.querySelector(".cle-word")), rel(g && g.querySelector(".cle-eyebrow")), rel(sideRef.current)]
      const fb = footRef.current ? footRef.current.getBoundingClientRect() : null
      const foot = fb ? (fb.top + fb.bottom) / 2 - r.top : r.height
      setSize((s) => {
        const same =
          Math.abs(s.w - r.width) < 0.5 &&
          Math.abs(s.h - r.height) < 0.5 &&
          Math.abs(s.foot - foot) < 0.5 &&
          s.text.length === text.length &&
          s.text.every((t, i) => Math.abs(t.b - text[i].b) < 0.5 && Math.abs(t.l - text[i].l) < 0.5 && Math.abs(t.r - text[i].r) < 0.5)
        return same ? s : { w: r.width, h: r.height, text, foot }
      })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    if (sideRef.current) ro.observe(sideRef.current)
    return () => ro.disconnect()
  }, [fontsReady])

  React.useEffect(() => {
    const card = cardRef.current
    if (!card || !ready) return
    const reduce = reducedMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduce) {
      if (skyRef.current) skyRef.current.style.transform = ""
      if (wordRef.current) wordRef.current.style.transform = ""
      if (landRef.current) landRef.current.style.transform = ""
      lettersRef.current.forEach((el) => {
        if (el) {
          el.style.transform = ""
          el.style.color = ""
          el.style.fontVariationSettings = ""
        }
      })
      return
    }
    const p = pointer.current
    let visible = true
    const io = new IntersectionObserver((e) => (visible = e[0].isIntersecting))
    io.observe(card)
    const k = lettersRef.current.map(() => 0)
    let centres: number[] = []
    let wordBox = { l: 0, r: 0, cy: 0, h: 1 }
    let measuredAt = -1
    const measureLetters = () => {
      const cr = card.getBoundingClientRect()
      const ls = lettersRef.current
      centres = ls.map((el) => {
        if (!el) return -1e9
        const r = el.getBoundingClientRect()
        return r.left + r.width / 2 - cr.left
      })
      const first = ls[0]
      const last = ls[ls.length - 1]
      if (first && last) {
        const a = first.getBoundingClientRect()
        const b = last.getBoundingClientRect()
        wordBox = { l: a.left - cr.left, r: b.right - cr.left, cy: (a.top + a.bottom) / 2 - cr.top, h: a.height }
      }
    }
    const start = performance.now()
    let prev = start
    let raf = 0
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      const dt = now - prev
      prev = now
      if (!visible || document.hidden) return
      if (now - start > 2400 && measuredAt < 0) {
        measureLetters()
        measuredAt = now
      }
      const e = easeFor(dt, 0.07)
      p.x += (p.tx - p.x) * e
      p.y += (p.ty - p.y) * e
      const w = card.clientWidth || 1
      const h = card.clientHeight || 1
      const nx = (p.x / w) * 2 - 1
      const ny = (p.y / h) * 2 - 1
      const ax = p.inside ? nx : 0
      const ay = p.inside ? ny : 0
      if (skyRef.current) skyRef.current.style.transform = "translate3d(" + (-ax * 6).toFixed(2) + "px," + (-ay * 4).toFixed(2) + "px,0)"
      if (wordRef.current) wordRef.current.style.transform = "translate3d(" + (-ax * 11).toFixed(2) + "px," + (-ay * 6).toFixed(2) + "px,0)"
      if (landRef.current) landRef.current.style.transform = "translate3d(" + (-ax * 20).toFixed(2) + "px," + (-ay * 11).toFixed(2) + "px,0)"
      if (measuredAt < 0) return
      let lx = -1e9
      let strength = 0
      if (p.inside && now - p.last < 3000) {
        lx = p.x
        const dy = Math.abs(p.y - wordBox.cy) / (wordBox.h * 1.6)
        strength = Math.max(0, 1 - dy * dy)
      } else {
        const period = 9000
        const t = ((now - start - 2400) % period) / 3600
        if (t >= 0 && t <= 1) {
          const s = t * t * (3 - 2 * t)
          const span = wordBox.r - wordBox.l
          lx = wordBox.l - span * 0.15 + s * span * 1.3
          strength = 0.85 * Math.sin(Math.PI * t)
        }
      }
      const ls = lettersRef.current
      const ke = easeFor(dt, 0.09)
      for (let i = 0; i < ls.length; i++) {
        const el = ls[i]
        if (!el) continue
        const d = (centres[i] - lx) / (wordBox.h * 0.9)
        const target = lx < -1e8 ? 0 : lift(d) * strength
        k[i] += (target - k[i]) * ke
        const v = k[i] < 0.002 ? 0 : k[i]
        const dir = d > 0 ? 1 : -1
        el.style.transform = v ? "translateY(" + (-v * 0.075).toFixed(4) + "em) rotate(" + (dir * v * 3.2).toFixed(3) + "deg)" : ""
        el.style.color = v ? mix(v * 0.9) : ""
        el.style.fontVariationSettings = v ? "'opsz' 144,'SOFT' " + (v * 100).toFixed(1) + ",'WONK' 1" : ""
      }
    }
    raf = requestAnimationFrame(tick)
    const onResize = () => {
      if (measuredAt > 0) measureLetters()
    }
    window.addEventListener("resize", onResize)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener("resize", onResize)
    }
  }, [ready, size.w, size.h, reducedMotion])

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return
    const r = e.currentTarget.getBoundingClientRect()
    const p = pointer.current
    if (!p.inside) {
      p.x = r.width / 2
      p.y = r.height / 2
    }
    p.tx = e.clientX - r.left
    p.ty = e.clientY - r.top
    p.inside = true
    p.last = performance.now()
  }
  const onLeave = () => {
    const p = pointer.current
    p.inside = false
    p.tx = p.x
    p.ty = p.y
  }

  const onImg = () => setLoaded((n) => n + 1)

  const boxStyle: React.CSSProperties | undefined = box
    ? { left: box.x, top: box.y, width: box.w, height: box.h }
    : { visibility: "hidden" }
  const imgW = box ? Math.round(box.w) : ART_W
  const imgH = box ? Math.round(box.h) : ART_H

  const head = (real: boolean) => (
    <div ref={real ? undefined : ghostRef} className={"cle-head" + (real ? "" : " cle-ghost")} aria-hidden={real ? undefined : true}>
      <p className="cle-eyebrow cle-in" style={delay(BEAT.eyebrow)}>
        {eyebrow}
      </p>
      {real ? (
        <h1 className="cle-word" aria-label={eyebrow + " " + word}>
          {letters.map((ch, i) => (
            <span key={i} className="cle-ch cle-in" aria-hidden="true" style={delay(BEAT.word + i * LETTER_STEP, "0.32em")}>
              <span
                className="cle-ci"
                ref={(el) => {
                  lettersRef.current[i] = el
                }}
              >
                {ch === " " ? "\u00a0" : ch}
              </span>
            </span>
          ))}
        </h1>
      ) : (
        <p className="cle-word">{word}</p>
      )}
    </div>
  )

  return (
    <section
      className={"cle-root " + className}
      data-ready={ready ? "true" : "false"}
      data-reduced={reducedMotion ? "true" : "false"}
      style={{ height, width: "100%", background: PAL.card, color: PAL.ink }}
      aria-label="Canestep Calmstep hero"
    >
      <style>{CSS}</style>
      <div ref={cardRef} className="cle-card" style={{ background: PAL.card }} onPointerMove={onMove} onPointerLeave={onLeave}>
        {/* Back layer: original painted night sky & cloud sea */}
        <div ref={skyRef} className="cle-l" style={boxStyle} aria-hidden="true">
          <div className="cle-drift">
            <img
              className="cle-in cle-fade"
              style={{ ...delay(BEAT.sky), width: imgW, height: imgH, maxWidth: "none" }}
              src={imageBase + "sky.webp"}
              width={imgW}
              height={imgH}
              alt=""
              draggable={false}
              decoding="async"
              onLoad={onImg}
              onError={onImg}
            />
          </div>
        </div>
        <div className="cle-mist cle-in cle-fade" aria-hidden="true" style={delay(BEAT.sky + 0.5)}>
          <i />
          <i />
        </div>

        {/* Middle layer: Calmstep italic word in the sky behind the clifftop */}
        <div ref={wordRef} className="cle-grid cle-wordlayer">
          {head(true)}
        </div>

        {/* Front layer: original clifftop, leaning pole, wires and path scene */}
        <div ref={landRef} className="cle-l" style={boxStyle} aria-hidden="true">
          <div className="cle-in" style={{ ...delay(BEAT.land, "44px"), position: "absolute", inset: 0 }}>
            <img
              style={{ width: imgW, height: imgH, maxWidth: "none" }}
              src={imageBase + "cliff.webp"}
              width={imgW}
              height={imgH}
              alt=""
              draggable={false}
              decoding="async"
              onLoad={onImg}
              onError={onImg}
            />
            <svg className="cle-wires" viewBox={"0 0 " + ART_W + " " + ART_H} preserveAspectRatio="none">
              <g className="cle-sway">
                {WIRES.map(([x1, y1, x2, y2, sag], i) => (
                  <path
                    key={i}
                    pathLength={1}
                    d={"M" + x1 + " " + y1 + " Q" + (x1 + x2) / 2 + " " + ((y1 + y2) / 2 + sag * 2) + " " + x2 + " " + y2}
                  />
                ))}
              </g>
            </svg>
          </div>
        </div>

        <div className="cle-grain" aria-hidden="true" />
        <div className="cle-vig" aria-hidden="true" />

        {/* Front-most UI chrome */}
        <div className="cle-grid cle-ui">
          {head(false)}
          <div className="cle-mark cle-in" style={delay(BEAT.chrome)}>
            {name}
          </div>
          <div ref={sideRef} className="cle-side">
            <p className="cle-blurb cle-in" style={delay(BEAT.blurb)}>
              {blurb}
            </p>
            <a className="cle-cta cle-in" href={ctaHref} onClick={onCtaClick} style={delay(BEAT.cta)}>
              {ctaLabel}
              <ArrowRight aria-hidden="true" />
            </a>
          </div>
          <div ref={footRef} className="cle-foot">
            <span className="cle-brand cle-in" style={delay(BEAT.chrome + 0.1)}>
              {name}
            </span>
            <span className="cle-note cle-in" style={delay(BEAT.chrome + 0.2)}>
              Low-vision &amp; elder mobility series
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}
