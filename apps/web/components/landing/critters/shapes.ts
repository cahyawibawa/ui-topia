import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  mergeGeometries,
  mergeVertices,
} from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Bodies drawn from interface parts: the slash of ui/topia, a button, a switch, a pointer, a card, a dot */
export type CritterShape =
  | "slash"
  | "pill"
  | "toggle"
  | "cursor"
  | "card"
  | "dot"
  | "stamp";
export type CritterEyes = "pills" | "short" | "dashes" | "big";

// Fur: one tapered card per strand, instanced, bent by wind, a landing jolt and the pointer brushing past.
export const FUR_VERT =
  "attribute vec3 aRoot;attribute vec3 aNrm;attribute vec4 aHair;" +
  "uniform float uTime,uWind,uJolt,uStroke;uniform vec3 uHand;" +
  "varying float vS;varying float vTint;varying vec3 vN;" +
  "void main(){" +
  "float s=position.y;float s2=s*s;vec3 n=normalize(aNrm);" +
  "vec3 ref=abs(n.y)<0.9?vec3(0.,1.,0.):vec3(1.,0.,0.);" +
  "vec3 u=normalize(cross(n,ref));vec3 v=cross(n,u);" +
  "float cs=cos(aHair.x),sn=sin(aHair.x);vec3 side=u*cs+v*sn;vec3 lean=v*cs-u*sn;" +
  "float len=aHair.y;" +
  "vec3 p=aRoot+side*position.x+n*s*len+lean*aHair.z*s2*len;" +
  "float sway=0.7*sin(uTime*1.1+dot(aRoot,vec3(1.6,1.2,1.4)))+0.3*sin(uTime*1.7+dot(aRoot,vec3(-2.,2.5,.6)));" +
  "vec3 wd=normalize(vec3(1.,0.,.45));wd-=n*dot(wd,n);" +
  "p+=wd*(sway*uWind*s2*len*.55);" +
  "p+=side*(sin(uTime*32.+aHair.w*40.)*uJolt*s2*len*.45);" +
  "vec3 off=aRoot-uHand;float f=uStroke*(1.-smoothstep(0.,.42,length(off)));" +
  "vec3 tang=off-n*dot(off,n);tang=length(tang)>1e-4?normalize(tang):side;" +
  "p+=tang*(f*s2*len*1.5)-n*(f*s*len*.35);" +
  "vS=s;vTint=aHair.w;vN=normalize(mat3(modelMatrix)*n);" +
  "gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}";

export const FUR_FRAG =
  "uniform vec3 uRoot,uMid,uTip,uSun;varying float vS;varying float vTint;varying vec3 vN;" +
  "void main(){" +
  "vec3 c=mix(uRoot,uMid,smoothstep(0.,.45,vS));c=mix(c,uTip,smoothstep(.5,1.,vS));" +
  "c*=.94+vTint*.12;" +
  "float lit=max(dot(normalize(vN),normalize(uSun)),0.)*.32+.8;" +
  "c*=lit*mix(.86,1.,smoothstep(0.,.5,vS));" +
  "gl_FragColor=vec4(c,1.);}";

/** [radius, length, tilt (rad), half spacing] of the two white eye pills */
export const EYES: Record<CritterEyes, [number, number, number, number]> = {
  pills: [0.055, 0.11, 0, 0.12],
  short: [0.04, 0.06, 0, 0.1],
  dashes: [0.038, 0.13, 1.2, 0.15],
  big: [0.068, 0.11, 0, 0.115],
};

/** Where the face sits on each body (centred geometry units); `gap` scales the eye spacing */
export const FACE: Record<CritterShape, { x: number; y: number; gap: number }> =
  {
    slash: { x: 0.04, y: 0.04, gap: 1 },
    pill: { x: 0, y: 0.02, gap: 1 },
    toggle: { x: 0.3, y: 0.01, gap: 0.85 },
    cursor: { x: -0.12, y: 0.08, gap: 0.8 },
    card: { x: 0, y: 0.05, gap: 1 },
    dot: { x: 0, y: 0.05, gap: 1 },
    stamp: { x: 0, y: 0.04, gap: 1 },
  };

export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Darken toward black by k, in display (sRGB) terms */
export function darker(hex: string, k: number) {
  const s = { r: 0, g: 0, b: 0 };
  new THREE.Color(hex).getRGB(s, THREE.SRGBColorSpace);
  return new THREE.Color().setRGB(
    s.r * (1 - k),
    s.g * (1 - k),
    s.b * (1 - k),
    THREE.SRGBColorSpace,
  );
}

function smooth(g: THREE.BufferGeometry) {
  g.deleteAttribute("normal");
  g.deleteAttribute("uv");
  const m = mergeVertices(g, 1e-3);
  m.computeVertexNormals();
  g.dispose();
  return m;
}

function puffUp(outline: THREE.Shape, bevel = 0.1) {
  const g = new THREE.ExtrudeGeometry(outline, {
    depth: 0.3,
    bevelEnabled: true,
    bevelThickness: bevel * 1.4,
    bevelSize: bevel,
    bevelSegments: 6,
    curveSegments: 24,
  });
  g.center();
  return smooth(g);
}

/** A closed outline whose corners are each replaced by a quadratic through the vertex */
function roundedPolygon(pts: [number, number][], cut: number) {
  const s = new THREE.Shape();
  const n = pts.length;
  pts.forEach((p, k) => {
    const prev = pts[(k + n - 1) % n]!;
    const next = pts[(k + 1) % n]!;
    const lp = Math.hypot(prev[0] - p[0], prev[1] - p[1]);
    const ln = Math.hypot(next[0] - p[0], next[1] - p[1]);
    const a: [number, number] = [
      p[0] + ((prev[0] - p[0]) * cut) / lp,
      p[1] + ((prev[1] - p[1]) * cut) / lp,
    ];
    const b: [number, number] = [
      p[0] + ((next[0] - p[0]) * cut) / ln,
      p[1] + ((next[1] - p[1]) * cut) / ln,
    ];
    if (k) s.lineTo(a[0], a[1]);
    else s.moveTo(a[0], a[1]);
    s.quadraticCurveTo(p[0], p[1], b[0], b[1]);
  });
  s.closePath();
  return s;
}

function stadium(width: number, height: number) {
  const s = new THREE.Shape();
  const rad = height / 2;
  const half = width / 2 - rad;
  s.moveTo(-half, -rad);
  s.lineTo(half, -rad);
  s.absarc(half, 0, rad, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(-half, rad);
  s.absarc(-half, 0, rad, Math.PI / 2, (Math.PI * 3) / 2, false);
  return s;
}

/** A postage stamp: a squircle whose edge is bitten into a row of perforations */
function perforated(halfW: number, halfH: number) {
  const s = new THREE.Shape();
  const steps = 360;
  for (let k = 0; k <= steps; k++) {
    const t = (k / steps) * Math.PI * 2;
    const c = Math.cos(t);
    const n = Math.sin(t);
    const squircle = 1 / (Math.abs(c) ** 6 + Math.abs(n) ** 6) ** (1 / 6);
    const bite = 1 - 0.07 * (0.5 + 0.5 * Math.cos(t * 28));
    const x = c * squircle * bite * halfW;
    const y = n * squircle * bite * halfH;
    if (k) s.lineTo(x, y);
    else s.moveTo(x, y);
  }
  return s;
}

/** The classic arrow pointer, traced in px (y down) on an 18px grid, then centred */
const POINTER: [number, number][] = [
  [0, 0],
  [0, 17],
  [4, 13.5],
  [6.5, 19.5],
  [10, 18.2],
  [7.5, 12.3],
  [12.5, 12],
];

export function bodyGeometry(shape: CritterShape): THREE.BufferGeometry {
  if (shape === "card") return new RoundedBoxGeometry(1.25, 0.85, 0.45, 8, 0.2);
  if (shape === "dot") return new THREE.SphereGeometry(0.5, 48, 32);
  if (shape === "pill") return puffUp(stadium(1.4, 0.58));
  if (shape === "stamp") return puffUp(perforated(0.5, 0.56));
  if (shape === "toggle") {
    // a switch: the track, with its knob standing proud at the "on" end
    const track = puffUp(stadium(1.36, 0.62));
    const knob = new THREE.SphereGeometry(0.36, 40, 28);
    knob.deleteAttribute("uv");
    knob.translate(0.3, 0, 0.2);
    const g = mergeGeometries([track, knob]);
    track.dispose();
    knob.dispose();
    return g;
  }
  if (shape === "cursor") {
    return puffUp(
      roundedPolygon(
        POINTER.map(([x, y]) => [x / 18, -y / 18]),
        0.06,
      ),
      0.06,
    );
  }
  // slash: a parallelogram leaning right, the mascot
  return puffUp(
    roundedPolygon(
      [
        [-0.55, -0.55],
        [-0.05, -0.55],
        [0.55, 0.55],
        [0.05, 0.55],
      ],
      0.14,
    ),
  );
}

/** Half the on-screen width of a body turned by its resting tilt and yaw */
export function halfWidth(
  geo: THREE.BufferGeometry,
  tilt: number,
  yaw: number,
) {
  const pos = geo.getAttribute("position");
  const v = new THREE.Vector3();
  const turn = new THREE.Euler(tilt, yaw, 0);
  let m = 0;
  for (let k = 0; k < pos.count; k++) {
    m = Math.max(m, Math.abs(v.fromBufferAttribute(pos, k).applyEuler(turn).x));
  }
  return m;
}

/** One tapered card per strand: 5 segments, root at y=0, tip at y=1 */
export function strandCard() {
  const segs = 5;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let k = 0; k <= segs; k++) {
    const t = k / segs;
    const half = 0.019 * (1 - t) ** 0.85 + 0.0008;
    pos.push(-half, t, 0, half, t, 0);
  }
  for (let k = 0; k < segs; k++) {
    const a = k * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  return { pos, idx };
}
