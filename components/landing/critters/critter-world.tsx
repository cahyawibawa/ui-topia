"use client";

// The fur, physics and voice are adapted from a "fuzzy critter footer" pasted in as a starting
// point; the bodies (slash, pill, toggle, cursor, card, dot) and the stage-only shape are ui/topia's.

import { type RefObject, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import type { Critter } from "./critters";
import {
  type Body,
  bodyAt,
  dropStart,
  floorFor,
  makeBody,
  restInRow,
  stepBodies,
  unitFor,
  type World,
} from "./physics";
import {
  bodyGeometry,
  darker,
  EYES,
  FACE,
  FUR_FRAG,
  FUR_VERT,
  HEAD_R,
  halfWidth,
  hash,
  keyboardKeys,
  strandCard,
  YARN_FRAG,
  YARN_VERT,
  yarnUniforms,
} from "./shapes";

type Mood = "idle" | "happy" | "surprised";

/** How far below the eye line the hero's mouth sits, in body units */
const MOUTH_DROP = 0.15;

/** The hero's extra face: pupils that roam, a mouth with two shapes, and a mood that comes and goes */
type HeroFace = {
  pupils: THREE.Mesh[];
  smile: THREE.Mesh;
  oh: THREE.Mesh;
  mood: Mood;
  moodUntil: number;
  /** a body it is keeping an eye on, until `watchUntil` */
  watch: number;
  watchUntil: number;
  eyeScale: number;
  smileScale: number;
  ohScale: number;
  /** the docs sign it holds: a board on a stick, pivoting at its hand */
  sign: THREE.Group;
  board: THREE.Mesh;
  /** seconds since the sign was pulled, or -1 */
  wave: number;
  /** 0..1, eased: how far the sign tips toward a hovering pointer */
  lean: number;
};

type Rig = {
  hero: HeroFace | null;
  reach: number;
  outer: THREE.Group;
  inner: THREE.Group;
  eyes: THREE.Group[];
  pupils: THREE.Mesh[];
  shadow: THREE.Mesh;
  u: {
    uJolt: { value: number };
    uStroke: { value: number };
    uHand: { value: THREE.Vector3 };
  };
  k: number;
  yaw: number;
  spin: number;
  spinV: number;
  sq: number;
  sqV: number;
  jx: number;
  jy: number;
  jvx: number;
  jvy: number;
  blinkAt: number;
  blink: number;
  lastThud: number;
};

export type CritterWorldProps = {
  critters: Critter[];
  /** The element that takes pointer input: the stage itself never does, so links over it stay clickable */
  surface: RefObject<HTMLElement | null>;
  /** A creature was poked or let go of */
  onTouch?: (index: number) => void;
  /** The hero's sign was pulled: open the docs */
  onDocs?: () => void;
  /** A thrown creature fell down the hole: follow it */
  onFall?: (index: number) => void;
  /** Fall acceleration, stage px/s² */
  gravity?: number;
  /** Restitution off the floor, walls and each other (0–0.9) */
  bounce?: number;
  /** Breeze in the fur. 0 holds still. */
  wind?: number;
  /** Fur strands per creature, as a multiple of 10 000 */
  density?: number;
  /** Little synthesised blips on grab, click and landing, only after a gesture */
  sound?: boolean;
  volume?: number;
  /** Now and then a resting creature hops on its own */
  idleHops?: boolean;
  /** The element the idle hops reach toward: a leap rises to between half and nine tenths of the room below its bottom edge */
  canopy?: RefObject<HTMLElement | null>;
  /** Wait this long before the first drop, ms */
  delay?: number;
  /** The hero holds a "docs" sign that opens the docs when pulled (`onDocs`) */
  docsSign?: boolean;
  /** A hole in the floor: a creature thrown into it falls through, and `onFall` follows it */
  hole?: boolean;
};

export default function CritterWorld({
  critters,
  surface,
  onTouch,
  onDocs,
  onFall,
  gravity = 2600,
  bounce = 0.32,
  wind = 1,
  density = 1,
  sound = true,
  volume = 0.3,
  idleHops = true,
  canopy,
  delay = 450,
  docsSign = false,
  hole: withHole = false,
}: CritterWorldProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const live = useRef({ onTouch, onDocs, onFall, sound, volume });
  live.current = { onTouch, onDocs, onFall, sound, volume };
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const root = surface.current;
    const stage = stageRef.current;
    if (!root || !stage) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let gl: THREE.WebGLRenderer;
    try {
      gl = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return; // no WebGL: the wordmark and links still work, just without the critters
    }
    // fur is soft and anti-aliased: 1.5x reads the same as 2x on retina for ~44% fewer pixels
    gl.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    gl.setClearColor(0x000000, 0);
    gl.domElement.className = "critters-canvas";
    stage.appendChild(gl.domElement);
    const scene = new THREE.Scene();
    const cam = new THREE.OrthographicCamera(0, 1, 1, 0, -2000, 2000);
    cam.position.z = 1000;
    const world: World = { w: 1, h: 1, floor: 10, gravity, bounce };
    let unit = 100;

    const place = () => {
      world.w = Math.max(1, stage.clientWidth);
      world.h = Math.max(1, stage.clientHeight);
      gl.setSize(world.w, world.h, false);
      cam.right = world.w;
      cam.top = world.h;
      cam.updateProjectionMatrix();
      unit = unitFor(world.w);
      world.floor = floorFor(unit);
    };
    place();

    const clock = { value: 0 };
    const windU = { value: reduced ? 0 : wind };
    const sun = { value: new THREE.Vector3(0.4, 1, 0.8) };
    const blob = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const x = c.getContext("2d");
      if (x) {
        const g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
        g.addColorStop(0, "rgba(20,20,30,0.34)");
        g.addColorStop(0.5, "rgba(20,20,30,0.14)");
        g.addColorStop(1, "rgba(20,20,30,0)");
        x.fillStyle = g;
        x.fillRect(0, 0, 64, 64);
      }
      return new THREE.CanvasTexture(c);
    })();
    const card = strandCard();
    const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const ink = new THREE.MeshBasicMaterial({ color: 0x14141c });

    // ---- the docs sign's face, redrawn once the wordmark's serif has loaded ----
    const signCanvas = document.createElement("canvas");
    signCanvas.width = 512;
    signCanvas.height = 280;
    const signTexture = new THREE.CanvasTexture(signCanvas);
    signTexture.colorSpace = THREE.SRGBColorSpace;
    const paintSign = () => {
      const x = signCanvas.getContext("2d");
      if (!x) return;
      const serif =
        getComputedStyle(root).getPropertyValue("--font-young-serif").trim() ||
        "Georgia, serif";
      x.clearRect(0, 0, 512, 280);
      x.beginPath();
      x.roundRect(10, 10, 492, 260, 36);
      x.fillStyle = "#fbf5e8";
      x.fill();
      x.lineWidth = 14;
      x.strokeStyle = "#14141c";
      x.stroke();
      x.fillStyle = "#14141c";
      x.font = `400 150px ${serif}`;
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText("docs", 256, 150);
      signTexture.needsUpdate = true;
    };
    paintSign();
    document.fonts?.ready.then(paintSign).catch(() => {});

    // ---- the hole: a dark opening in the floor near the right wall ----
    const holeTexture = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const x = c.getContext("2d");
      if (x) {
        const g = x.createRadialGradient(64, 70, 4, 64, 64, 64);
        g.addColorStop(0, "#000000");
        g.addColorStop(0.72, "#0b0b10");
        g.addColorStop(0.86, "#3b3e4c");
        g.addColorStop(0.95, "#8a8e9c");
        g.addColorStop(1, "rgba(138,142,156,0)");
        x.fillStyle = g;
        x.fillRect(0, 0, 128, 128);
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();
    const hole = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: holeTexture,
        transparent: true,
        depthWrite: false,
      }),
    );
    hole.position.z = -850;
    if (withHole) scene.add(hole);
    /** Where the hole sits for the current stage: centre x and width, in stage px */
    const holeSpan = () => {
      const w = unit * 1.7;
      return { x: world.w - w / 2 - unit * 0.2, w };
    };
    /** The stage minus the hole, so nothing is dealt into it */
    const dryLand = (): World =>
      withHole ? { ...world, w: world.w - holeSpan().w - unit * 0.3 } : world;
    // phones and low-core machines grow thinner coats
    const lean =
      (world.w < 640 ? 0.6 : 1) *
      ((navigator.hardwareConcurrency ?? 8) <= 4 ? 0.6 : 1);
    const strands = Math.round(10000 * Math.max(0.2, density) * lean);

    const bodies: Body[] = [];
    const rigs: Rig[] = critters.map((spec, i) => {
      const k = Math.max(0.5, Math.min(1.8, spec.size));
      const geo = bodyGeometry(spec.shape, spec.yarn);
      geo.computeBoundingBox();
      const front = geo.boundingBox ? geo.boundingBox.max.z : 0.3;
      const yaw = -0.22 + hash(i * 3.3) * 0.3;
      // on-screen half-width, longest (curled) fur included; yarn has no fur, keycaps stand 0.08 proud
      const reach =
        halfWidth(geo, 0.16, yaw) +
        (spec.yarn ? (spec.yarn.keys ? 0.12 : 0.04) : 0.24);
      // ShaderMaterial skips the output transform, so hand it display-space colours
      const disp = (c: THREE.Color) => c.clone().convertLinearToSRGB();
      const core = new THREE.Mesh(
        geo,
        spec.yarn
          ? new THREE.ShaderMaterial({
              vertexShader: YARN_VERT,
              fragmentShader: YARN_FRAG,
              uniforms: yarnUniforms(spec.yarn, spec.colors, sun),
            })
          : new THREE.MeshBasicMaterial({
              color: new THREE.Color(spec.colors[0]),
            }),
      );
      const [er, el, tilt, spacing] = EYES[spec.eyes];
      const face = FACE[spec.shape];
      const gap = spacing * face.gap;
      const clear = er + el / 2 + 0.09;

      // fur roots sampled over the body; strands near the eyes are trimmed so the eyes sit in a dip
      const count = spec.yarn ? 0 : strands;
      const sampler = count ? new MeshSurfaceSampler(core).build() : null;
      const roots = new Float32Array(count * 3);
      const nrms = new Float32Array(count * 3);
      const hair = new Float32Array(count * 4);
      const p = new THREE.Vector3();
      const n = new THREE.Vector3();
      for (let s = 0; s < count; s++) {
        const seed = s * 7.13 + i * 97;
        sampler?.sample(p, n);
        n.normalize();
        let len = 0.15 * (0.86 + hash(seed + 3.1) * 0.28);
        if (n.z > 0.4 && p.z > front - 0.2) {
          const d = Math.min(
            Math.hypot(p.x - face.x - gap, p.y - face.y),
            Math.hypot(p.x - face.x + gap, p.y - face.y),
          );
          if (d < clear) len *= 0.08 + 0.92 * (d / clear) ** 2;
          if (spec.hero) {
            const dm = Math.hypot(p.x - face.x, p.y - face.y + MOUTH_DROP);
            if (dm < 0.11) len *= 0.08 + 0.92 * (dm / 0.11) ** 2;
          }
        }
        const bend =
          n.z > 0.55
            ? (0.42 + hash(seed + 7.9) * 0.36) * Math.min(1, len / 0.12)
            : (hash(seed + 7.9) - 0.5) * 0.38;
        roots.set([p.x, p.y, p.z], s * 3);
        nrms.set([n.x, n.y, n.z], s * 3);
        hair.set(
          [hash(seed + 5.3) * Math.PI * 2, len, bend, hash(seed + 9.2)],
          s * 4,
        );
      }
      const fg = new THREE.InstancedBufferGeometry();
      fg.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(card.pos, 3),
      );
      fg.setIndex(card.idx);
      fg.setAttribute("aRoot", new THREE.InstancedBufferAttribute(roots, 3));
      fg.setAttribute("aNrm", new THREE.InstancedBufferAttribute(nrms, 3));
      fg.setAttribute("aHair", new THREE.InstancedBufferAttribute(hair, 4));
      fg.instanceCount = count;
      const u = {
        uJolt: { value: 0 },
        uStroke: { value: 0 },
        uHand: { value: new THREE.Vector3(9, 9, 9) },
      };
      const fur = new THREE.Mesh(
        fg,
        new THREE.ShaderMaterial({
          vertexShader: FUR_VERT,
          fragmentShader: FUR_FRAG,
          side: THREE.DoubleSide,
          uniforms: {
            uTime: clock,
            uWind: windU,
            uSun: sun,
            uRoot: { value: disp(darker(spec.colors[0], 0.2)) },
            uMid: { value: disp(new THREE.Color(spec.colors[0])) },
            uTip: { value: disp(new THREE.Color(spec.colors[1])) },
            ...u,
          },
        }),
      );
      fur.frustumCulled = false;

      const faceGroup = new THREE.Group();
      // fur floats the eyes off the skin; on yarn they sit in the stitches, on the head's own sphere
      faceGroup.position.set(
        face.x,
        face.y,
        spec.yarn
          ? Math.sqrt(HEAD_R ** 2 - gap ** 2 - face.y ** 2) - 0.015
          : front + 0.13,
      );
      const pill = new THREE.CapsuleGeometry(er, el, 6, 16);
      // bead eyes are dark unless the look dresses them in a colour of their own
      const bead = spec.yarn?.eye
        ? new THREE.MeshBasicMaterial({ color: new THREE.Color(spec.yarn.eye) })
        : ink;
      const eyes: THREE.Group[] = [];
      const pupils: THREE.Mesh[] = [];
      for (const side of [-1, 1]) {
        const lid = new THREE.Group();
        lid.position.x = side * gap;
        const m = new THREE.Mesh(pill, spec.eyes === "beads" ? bead : white);
        m.rotation.z = -tilt;
        m.scale.z = spec.eyes === "beads" ? 0.8 : 0.45;
        lid.add(m);
        faceGroup.add(lid);
        eyes.push(lid);
        pupils.push(m);
      }
      let hero: HeroFace | null = null;
      if (spec.hero) {
        // dark pupils riding on the white eyes, and a mouth: a smile arc and a small "o"
        const dot = new THREE.CircleGeometry(er * 0.62, 24);
        const heroPupils = pupils.map((m) => {
          const d = new THREE.Mesh(dot, ink);
          d.position.z = er + 0.004;
          d.scale.z = 1 / 0.45;
          m.add(d);
          return d;
        });
        const smile = new THREE.Mesh(
          new THREE.TorusGeometry(0.07, 0.016, 8, 28, Math.PI),
          ink,
        );
        smile.rotation.z = Math.PI;
        smile.position.set(0, -MOUTH_DROP + 0.035, 0.01);
        const oh = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.035, 0.03, 6, 16),
          ink,
        );
        oh.position.set(0, -MOUTH_DROP, 0.01);
        oh.scale.set(0, 0, 0.45);
        faceGroup.add(smile, oh);
        // the sign: a cream board lettered in the wordmark's serif, on a wooden stick held at its right side
        const board = new THREE.Mesh(
          new THREE.PlaneGeometry(0.62, 0.34),
          new THREE.MeshBasicMaterial({ map: signTexture, transparent: true }),
        );
        board.position.set(0, 0.74, 0);
        const stick = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.026, 0.72, 10),
          new THREE.MeshBasicMaterial({ color: 0xb48a55 }),
        );
        stick.position.set(0, 0.3, -0.01);
        const sign = new THREE.Group();
        sign.add(stick, board);
        sign.position.set(0.64, -0.18, 0.95);
        sign.rotation.z = -0.12;
        hero = {
          pupils: heroPupils,
          smile,
          oh,
          mood: "idle",
          moodUntil: 0,
          watch: -1,
          watchUntil: 0,
          eyeScale: 1,
          smileScale: 1,
          ohScale: 0,
          sign,
          board,
          wave: -1,
          lean: 0,
        };
      }
      const inner = new THREE.Group();
      inner.add(core, fur, faceGroup);
      if (spec.yarn?.keys) inner.add(keyboardKeys(sun));
      inner.rotation.set(0.16, yaw, 0);
      const outer = new THREE.Group();
      outer.add(inner);
      // the sign rides on the outer group: it tilts and squashes with the body, but doesn't turn with the head
      if (hero && docsSign) outer.add(hero.sign);
      outer.scale.setScalar(unit * k);
      outer.visible = false;
      scene.add(outer);
      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          map: blob,
          transparent: true,
          depthWrite: false,
        }),
      );
      shadow.position.z = -900;
      shadow.visible = false;
      scene.add(shadow);
      bodies.push(makeBody(unit * 0.68 * k, unit * reach * k));
      return {
        hero,
        reach,
        outer,
        inner,
        eyes,
        pupils,
        shadow,
        u,
        k,
        yaw,
        spin: 0,
        spinV: 0,
        sq: 0,
        sqV: 0,
        jx: 0,
        jy: 0,
        jvx: 0,
        jvy: 0,
        blinkAt: 1 + hash(i * 5.5) * 4,
        blink: -1,
        lastThud: 0,
      };
    });

    // ---- the hero: what it feels and what it watches ----
    const heroAt = rigs.findIndex((r) => r.hero);
    const feel = (mood: Mood, seconds: number) => {
      const h = rigs[heroAt]?.hero;
      if (!h || reduced) return;
      h.mood = mood;
      h.moodUntil = performance.now() + seconds * 1000;
    };
    const watch = (i: number, seconds: number) => {
      const h = rigs[heroAt]?.hero;
      if (!h || i === heroAt) return;
      h.watch = i;
      h.watchUntil = performance.now() + seconds * 1000;
    };
    /** a little jump of joy, only from the floor */
    const cheer = () => {
      const b = bodies[heroAt];
      if (!b || !b.onFloor || b.held) return;
      b.vy = 620 + Math.random() * 120;
      b.onFloor = false;
    };

    // ---- sound: tiny synthesised blips, only after a gesture ----
    let audio: AudioContext | null = null;
    const wake = () => {
      if (!live.current.sound) return;
      try {
        if (!audio) audio = new AudioContext();
        if (audio.state === "suspended") void audio.resume();
      } catch {
        audio = null;
      }
    };
    const blip = (
      from: number,
      to: number,
      dur: number,
      gain: number,
      type: OscillatorType = "sine",
    ) => {
      if (!audio || audio.state !== "running" || !live.current.sound) return;
      const t = audio.currentTime;
      const o = audio.createOscillator();
      const g = audio.createGain();
      const peak = Math.max(0, Math.min(1, live.current.volume)) * gain;
      o.type = type;
      o.frequency.setValueAtTime(from, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + dur);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(audio.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    };
    const timers: number[] = [];
    const later = (ms: number, fn: () => void) => {
      timers.push(window.setTimeout(fn, ms));
    };

    // ---- dropping in: once, shortly after the page arrives ----
    const dropIn = (i: number) => {
      dropStart(bodies[i]!, i, bodies.length, dryLand(), Math.random);
      const r = rigs[i]!;
      r.spin = (Math.random() - 0.5) * 2;
      r.spinV = (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 4);
      r.sq = r.sqV = 0;
    };
    if (reduced) restInRow(bodies, dryLand());
    else
      bodies.forEach((_, i) => {
        later(delay + i * 180 + Math.random() * 120, () => dropIn(i));
      });

    // ---- the hole: a creature you just threw can fall in; anything else is nudged off it ----
    const armedUntil = bodies.map(() => 0);
    /** seconds since it started falling in, or -1 */
    const falling = bodies.map(() => -1);
    const fallFrom = bodies.map(() => ({ x: 0, y: 0 }));

    // ---- pointer: gaze, brushing, grab, throw, click-to-hop ----
    let hx = -1e4;
    let hy = -1e4;
    let hvx = 0;
    let hvy = 0;
    let lastMove = 0;
    let held = -1;
    let grabAt = { x: 0, y: 0 };
    let moved = false;
    const signAt = new THREE.Vector3();
    /** Is a stage point on the hero's sign board? */
    const overSign = (x: number, y: number) => {
      const h = rigs[heroAt]?.hero;
      const b = bodies[heroAt];
      if (!docsSign || !h || !b?.live || falling[heroAt]! >= 0) return false;
      h.board.getWorldPosition(signAt);
      const s = unit * rigs[heroAt]!.k;
      return (
        Math.abs(x - signAt.x) < s * 0.36 && Math.abs(y - signAt.y) < s * 0.22
      );
    };
    /** Pull the sign: a wave, a happy face, then the docs */
    const pullSign = () => {
      const h = rigs[heroAt]?.hero;
      if (!h || h.wave >= 0) return;
      wake();
      blip(300, 660, 0.1, 0.3);
      later(110, () => blip(660, 990, 0.12, 0.25));
      if (reduced) {
        live.current.onDocs?.();
        return;
      }
      h.wave = 0;
      feel("happy", 2);
      later(480, () => live.current.onDocs?.());
    };
    const local = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      return { x: e.clientX - r.left, y: r.bottom - e.clientY };
    };
    const track = (e: PointerEvent) => {
      const p = local(e);
      const now = performance.now();
      const dt = Math.max(8, now - lastMove) / 1000;
      hvx = (p.x - hx) / dt;
      hvy = (p.y - hy) / dt;
      hx = p.x;
      hy = p.y;
      lastMove = now;
      if (Math.abs(hvx) > 4000 || Math.abs(hvy) > 4000) hvx = hvy = 0;
      if (held < 0) {
        const onSign = overSign(p.x, p.y);
        root.classList.toggle("critters-sign", onSign);
        root.classList.toggle(
          "critters-over",
          !onSign && !reduced && bodyAt(bodies, p.x, p.y) >= 0,
        );
      }
    };
    const leave = () => {
      hx = hy = -1e4;
      root.classList.remove("critters-over", "critters-sign");
    };
    const dragMove = (e: PointerEvent) => {
      track(e);
      if (Math.hypot(hx - grabAt.x, hy - grabAt.y) > 6) moved = true;
    };
    /** The browser took the gesture back (a scroll, a system swipe): just let go */
    const cancel = () => {
      window.removeEventListener("pointermove", dragMove);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", cancel);
      root.classList.remove("critters-grab");
      const b = bodies[held];
      held = -1;
      if (b) {
        b.held = false;
        b.vx = b.vy = 0;
      }
    };
    const release = () => {
      window.removeEventListener("pointermove", dragMove);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", cancel);
      root.classList.remove("critters-grab");
      const i = held;
      held = -1;
      if (i < 0) return;
      const b = bodies[i]!;
      b.held = false;
      if (!moved) {
        // a click: hop
        b.vy = 950 + Math.random() * 250;
        b.vx += (Math.random() - 0.5) * 300;
        b.va += (Math.random() - 0.5) * 9;
        b.onFloor = false;
        blip(220, 520, 0.12, 0.35);
        later(90, () => blip(520, 240, 0.18, 0.25));
      } else {
        const v = Math.hypot(b.vx, b.vy);
        const cap = 2600;
        if (v > cap) {
          b.vx *= cap / v;
          b.vy *= cap / v;
        }
      }
      if (moved && i !== heroAt) armedUntil[i] = performance.now() + 2500;
      if (i === heroAt) feel("happy", moved ? 1.4 : 0.9);
      else if (moved && Math.hypot(b.vx, b.vy) > 700) {
        // a good throw: follow it with the eyes, then celebrate
        watch(i, 1.8);
        feel("happy", 1.6);
        later(160, cheer);
      } else watch(i, 1.2);
      live.current.onTouch?.(i);
    };
    const grab = (e: PointerEvent) => {
      if ((e.target as Element).closest("a,button,input")) return;
      const p = local(e);
      if (overSign(p.x, p.y)) {
        e.preventDefault();
        pullSign();
        return;
      }
      if (reduced) return;
      const i = bodyAt(bodies, p.x, p.y);
      if (i < 0) return;
      e.preventDefault();
      wake();
      blip(520, 980, 0.07, 0.35);
      held = i;
      bodies[i]!.held = true;
      if (i === heroAt) feel("surprised", 30);
      else watch(i, 30);
      grabAt = p;
      moved = false;
      hx = p.x;
      hy = p.y;
      root.classList.add("critters-grab");
      window.addEventListener("pointermove", dragMove);
      window.addEventListener("pointerup", release);
      window.addEventListener("pointercancel", cancel);
    };
    root.addEventListener("pointermove", track);
    root.addEventListener("pointerleave", leave);
    root.addEventListener("pointerdown", grab);

    const ro = new ResizeObserver(() => {
      place();
      bodies.forEach((b, i) => {
        b.r = unit * 0.68 * rigs[i]!.k;
        b.wall = unit * rigs[i]!.reach * rigs[i]!.k;
        b.x = Math.min(world.w - b.wall, Math.max(b.wall, b.x));
        if (b.live && b.y - b.r < world.floor) b.y = world.floor + b.r;
      });
      if (reduced) {
        restInRow(bodies, dryLand());
        kick();
      }
    });
    ro.observe(stage);

    // ---- frame loop, paused off screen and in background tabs ----
    let onScreen = false;
    let raf = 0;
    let last = performance.now();
    let time = 0;
    let nextHop = 5;
    const handLocal = new THREE.Vector3();
    const frame = (now: number) => {
      raf = 0;
      if (!onScreen || document.hidden) return;
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      time += dt;
      clock.value = time;
      if (!reduced) {
        const hand = held >= 0 ? { x: hx, y: hy } : null;
        for (let s = 0; s < 3; s++) {
          const hits = stepBodies(bodies, world, dt / 3, hand);
          hits.forEach((h, i) => {
            if (h <= 0) return;
            const r = rigs[i]!;
            r.u.uJolt.value = h;
            r.sqV -= h * 9;
            r.jvy -= h * 2.4;
            const t = performance.now();
            const hb = bodies[heroAt];
            if (
              hb &&
              i !== heroAt &&
              h > 0.35 &&
              Math.hypot(bodies[i]!.x - hb.x, bodies[i]!.y - hb.y) < hb.r * 3
            ) {
              feel("surprised", 0.5);
              watch(i, 0.9);
            }
            if (h >= 0.12 && t - r.lastThud > 140) {
              r.lastThud = t;
              blip(150 - r.k * 30, 60, 0.16, 0.5 * h, "triangle");
            }
          });
        }
      }
      const pit = holeSpan();
      hole.position.set(pit.x, world.floor - 2, -850);
      hole.scale.set(pit.w, unit * 0.34, 1);
      if (withHole && !reduced) {
        const t = performance.now();
        bodies.forEach((b, i) => {
          if (!b.live || b.held || falling[i]! >= 0) return;
          const over = Math.abs(b.x - pit.x) < pit.w * 0.42;
          const low = b.y - b.r < world.floor + b.r * 0.5;
          if (over && low && t < armedUntil[i]! && i !== heroAt) {
            // in it goes: the body leaves physics and sinks; the page follows it
            falling[i] = 0;
            fallFrom[i] = { x: b.x, y: b.y };
            b.live = false;
            blip(520, 90, 0.5, 0.35);
            feel("surprised", 0.6);
            watch(i, 1);
            later(650, () => feel("happy", 1.2));
            later(520, () => live.current.onFall?.(i));
            // if the page stays (a new tab, a slow load), it climbs back out from above
            later(1800, () => {
              falling[i] = -1;
              dropIn(i);
            });
            return;
          }
          // anything that wasn't thrown in gets nudged back onto dry land
          if (over && b.onFloor) b.vx -= 900 * dt;
        });
      }
      const aware = hx > -1000;
      bodies.forEach((b, i) => {
        const r = rigs[i]!;
        const f = falling[i]!;
        if (f >= 0) {
          // sinking: slide to the hole's centre, drop below the floor and shrink away
          falling[i] = f + dt;
          const q = Math.min(1, f / 0.42);
          const e = q * q;
          const from = fallFrom[i]!;
          r.shadow.visible = false;
          r.outer.visible = q < 1;
          r.outer.position.set(
            from.x + (pit.x - from.x) * Math.min(1, q * 2),
            from.y + (world.floor - b.r * 0.9 - from.y) * e,
            0,
          );
          r.outer.scale.setScalar(unit * r.k * (1 - e * 0.85));
          r.outer.rotation.z += dt * 6;
          return;
        }
        r.shadow.visible = b.live;
        r.outer.visible = b.live;
        if (!b.live) return;
        if (!reduced) {
          // brushing past ruffles the fur and nudges the body
          if (
            held < 0 &&
            aware &&
            Math.hypot(b.x - hx, b.y - hy) < b.r * 1.05
          ) {
            b.vx += hvx * 0.06;
            if (hvy > 0) b.vy += hvy * 0.05;
            b.va -= hvx * 0.0006;
            r.inner.worldToLocal(handLocal.set(hx, hy, unit * 0.5));
            r.u.uHand.value.copy(handLocal);
            r.u.uStroke.value = Math.min(1, r.u.uStroke.value + 0.2);
          }
          r.u.uStroke.value *= 0.05 ** dt;
          r.u.uJolt.value *= 0.03 ** dt;
          // blink every 2–6 s, 150 ms
          if (r.blink < 0 && time > r.blinkAt) r.blink = 0;
          let lid = 1;
          if (r.blink >= 0) {
            r.blink += dt / 0.15;
            lid = 1 - Math.sin(Math.min(1, r.blink) * Math.PI) * 0.9;
            if (r.blink >= 1) {
              r.blink = -1;
              r.blinkAt = time + 2 + Math.random() * 4;
            }
          }
          for (const g of r.eyes) g.scale.y = lid;
          // eyes follow the pointer (in the body's own frame) and jiggle on landings;
          // the hero may be keeping an eye on someone instead, or glancing about when nothing is on
          let lx = aware ? hx : b.x;
          let ly = aware ? hy : b.y;
          let looking = aware;
          const h = r.hero;
          if (h) {
            const t = performance.now();
            const w = h.watch >= 0 && t < h.watchUntil ? bodies[h.watch] : null;
            if (w?.live) {
              lx = w.x;
              ly = w.y;
              looking = true;
            } else if (!aware) {
              lx = b.x + Math.sin(time * 0.7) * 300;
              ly = b.y + Math.sin(time * 0.43 + 1) * 120;
              looking = true;
            }
            if (
              h.mood !== "idle" &&
              t > h.moodUntil &&
              !(b.held && h.mood === "surprised")
            )
              h.mood = "idle";
          }
          const dx = looking ? lx - b.x : 0;
          const dy = looking ? ly - b.y : 0;
          const dist = Math.hypot(dx, dy) || 1;
          const reach = looking ? Math.min(1, dist / 220) : 0;
          const ca = Math.cos(-b.a);
          const sa = Math.sin(-b.a);
          const gx = ((dx / dist) * ca - (dy / dist) * sa) * reach;
          const gy = ((dx / dist) * sa + (dy / dist) * ca) * reach;
          r.jvx += (-r.jx * 140 - r.jvx * 7 - b.vx * 0.0009) * dt;
          r.jvy += (-r.jy * 140 - r.jvy * 7 - b.vy * 0.0009) * dt;
          r.jx += r.jvx * dt;
          r.jy += r.jvy * dt;
          const range = 0.035;
          for (const m of r.pupils) {
            let tx = gx * range + r.jx * range * 3;
            let ty = gy * range + r.jy * range * 3;
            const l = Math.hypot(tx, ty);
            if (l > range) {
              tx *= range / l;
              ty *= range / l;
            }
            m.position.x += (tx - m.position.x) * Math.min(1, dt * 14);
            m.position.y += (ty - m.position.y) * Math.min(1, dt * 14);
          }
          // the hero turns its whole head toward what it watches; the others just glance
          const turn = h ? 2.2 : 1;
          r.inner.rotation.x = 0.16 - gy * 0.12 * turn;
          r.inner.rotation.y = r.yaw + r.spin + gx * 0.18 * turn;
          if (h) {
            const ease = Math.min(1, dt * 14);
            for (const d of h.pupils) {
              d.position.x += (gx * 0.03 - d.position.x) * ease;
              d.position.y += (gy * 0.03 - d.position.y) * ease;
            }
            const eyeTo = h.mood === "surprised" ? 1.18 : 1;
            const smileTo =
              h.mood === "happy" ? 1.45 : h.mood === "surprised" ? 0 : 1;
            const ohTo = h.mood === "surprised" ? 1 : 0;
            h.eyeScale += (eyeTo - h.eyeScale) * ease;
            h.smileScale += (smileTo - h.smileScale) * ease;
            h.ohScale += (ohTo - h.ohScale) * ease;
            // happy squints; surprise opens wide
            const squint = h.mood === "happy" ? 0.42 : 1;
            for (const g of r.eyes) {
              g.scale.x = h.eyeScale;
              g.scale.y = lid * h.eyeScale * squint;
            }
            h.smile.scale.set(h.smileScale, h.smileScale, 1);
            h.oh.scale.set(h.ohScale, h.ohScale, 0.45);
            // the sign tips toward a hovering pointer, and waves when pulled
            h.lean +=
              ((root.classList.contains("critters-sign") ? 1 : 0) - h.lean) *
              ease;
            let swing = 0;
            if (h.wave >= 0) {
              h.wave += dt;
              swing =
                Math.sin(h.wave * 22) * 0.42 * Math.max(0, 1 - h.wave / 0.7);
            }
            h.sign.rotation.z = -0.12 + h.lean * 0.22 + swing;
            h.sign.rotation.x = -h.lean * 0.25;
          }
          if (b.onFloor || b.y - b.r < world.floor + 3)
            r.spinV += (-r.spin * 60 - r.spinV * 9) * dt;
          else r.spinV *= 1 - 0.3 * dt;
          r.spin += r.spinV * dt;
          // stretch while falling, squash on landing
          const target = b.onFloor ? 0 : Math.min(0.14, Math.abs(b.vy) / 6000);
          r.sqV += ((target - r.sq) * 220 - r.sqV * 11) * dt;
          r.sq += r.sqV * dt;
        }
        const breath = reduced ? 1 : 1 + Math.sin(time * 2 + b.r) * 0.015;
        const sy = breath * (1 + r.sq);
        const sx = (2 - breath) * (1 - r.sq * 0.55);
        r.outer.position.set(b.x, b.y - (1 - sy) * b.r * 0.55, 0);
        r.outer.rotation.z = b.a;
        r.outer.scale.set(unit * r.k * sx, unit * r.k * sy, unit * r.k);
        const lift = Math.max(0, b.y - b.r - world.floor);
        r.shadow.position.set(b.x, world.floor - 1, -900);
        r.shadow.scale.set(
          b.r * 2.1 * (1 - Math.min(0.55, lift / 500)),
          b.r * 0.42,
          1,
        );
        (r.shadow.material as THREE.MeshBasicMaterial).opacity =
          0.9 - Math.min(0.75, lift / 420);
      });
      hvx *= 0.6;
      hvy *= 0.6;
      if (idleHops && !reduced && time > nextHop) {
        nextHop = time + 3 + Math.random() * 2.5;
        const resting = bodies.filter((b) => b.live && b.onFloor && !b.held);
        const b = resting[Math.floor(Math.random() * resting.length)];
        if (b) {
          // leap toward the canopy: the intro is the sky's lid, so the room
          // under it is the playground. Never past 340px, never under a small hop
          const roof = canopy?.current;
          const room = roof
            ? world.h -
              (roof.getBoundingClientRect().bottom -
                stage.getBoundingClientRect().top) -
              (b.y + b.r)
            : world.h * 0.5;
          const rise = Math.max(
            80,
            Math.min(340, room * (0.5 + Math.random() * 0.4)),
          );
          b.vy = Math.sqrt(2 * world.gravity * rise);
          b.va += (Math.random() - 0.5) * 5;
        }
      }
      gl.render(scene, cam);
      if (!reduced) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (onScreen && !document.hidden && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    const io = new IntersectionObserver(
      ([en]) => {
        onScreen = en?.isIntersecting ?? false;
        kick();
      },
      { threshold: [0, 0.2] },
    );
    io.observe(stage);
    document.addEventListener("visibilitychange", kick);
    setReady(true);

    return () => {
      for (const t of timers) clearTimeout(t);
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", kick);
      root.removeEventListener("pointermove", track);
      root.removeEventListener("pointerleave", leave);
      root.removeEventListener("pointerdown", grab);
      window.removeEventListener("pointermove", dragMove);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", cancel);
      root.classList.remove("critters-over", "critters-grab", "critters-sign");
      signTexture.dispose();
      holeTexture.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) for (const x of mat) x.dispose();
        else mat?.dispose();
      });
      blob.dispose();
      gl.dispose();
      gl.forceContextLoss();
      gl.domElement.remove();
      if (audio) void audio.close();
      setReady(false);
    };
  }, [
    critters,
    surface,
    gravity,
    bounce,
    wind,
    density,
    idleHops,
    canopy,
    delay,
    docsSign,
    withHole,
  ]);

  return (
    <div
      aria-hidden="true"
      className="critters-stage"
      data-ready={ready || undefined}
      ref={stageRef}
    />
  );
}
