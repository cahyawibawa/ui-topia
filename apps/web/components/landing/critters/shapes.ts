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
  | "stamp"
  | "balaclava";
export type CritterEyes = "pills" | "short" | "dashes" | "big" | "beads";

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

/** Height of the balaclava's eye slit, centre of the cream band the bead eyes sit in */
const EYE_BAND_Y = 0.03;
/** Height of the balaclava's mouth slit, when it has one */
const MOUTH_Y = -0.27;
/** Radius of the balaclava's head; its bead eyes sit on this sphere */
export const HEAD_R = 0.5;

// Crochet: a stitch-row shader instead of fur. Each part (head, ears, crest) is its own sphere of
// rows (`aGrid`) around its own centre (`aC`); every row gets a whole number of V-stitches, and each
// row is offset half a stitch from the last, the way a real amigurumi is worked in the round.
export const YARN_VERT =
  "attribute vec3 aC;attribute float aGrid;attribute float aPart;attribute vec2 aUV;" +
  "varying vec3 vDir;varying vec3 vN;varying float vRows;varying float vPart;varying float vSide;varying vec2 vUV;" +
  "void main(){" +
  "vDir=position-aC;vRows=aGrid;vPart=aPart;vSide=aC.x;vUV=aUV;" +
  "vN=normalize(mat3(modelMatrix)*normal);" +
  "gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";

export const YARN_FRAG =
  "uniform vec3 uBody,uSkin,uCrest,uSun,uTrim,uEarL,uEarR,uHorn,uLower;uniform float uFlag,uTrimOn,uLowerOn,uMouth,uFlame,uZip;" +
  "varying vec3 vDir;varying vec3 vN;varying float vRows;varying float vPart;varying float vSide;varying vec2 vUV;" +
  "float h1(float n){return fract(sin(n*127.1+311.7)*43758.5453);}" +
  "void main(){" +
  // a negative grid marks a tube (horn, spike, floppy ear): rows run along it, stitches round it
  "bool tube=vRows<0.;float rows=abs(vRows);" +
  "float rf,r,latc=1.,n,off,sx,lonc=0.;" +
  "if(tube){rf=vUV.y*rows;r=floor(rf);off=.5*mod(r,2.);" +
  "n=max(3.,floor(11.*(1.-(r+.5)/rows)+.5));sx=vUV.x*n+off;}" +
  "else{vec3 d=normalize(vDir);" +
  "float lat=acos(clamp(d.y,-1.,1.));rf=lat*rows/3.14159265;" +
  "r=floor(rf);latc=(r+.5)*3.14159265/rows;" +
  "n=max(3.,floor(rows*2.*sin(latc)+.5));off=.5*mod(r,2.);" +
  "sx=(atan(d.x,d.z)/6.2831853+.5)*n+off;}" +
  "float cx=floor(sx);" +
  "vec2 f=vec2(sx-cx,rf-r)-.5;" +
  // two slanted legs meeting at the bottom of the cell: a V
  "float h=0.;" +
  "for(int k=0;k<2;k++){float s=k==0?-1.:1.;" +
  "float dd=abs(f.x-s*(.06+.2*(.5-f.y)));" +
  "h=max(h,(1.-smoothstep(.03,.17,dd))*(1.-smoothstep(.4,.5,abs(f.y))));}" +
  // the cream eye slit: whole stitches on whole rows, so its edge steps like real work
  "if(!tube)lonc=((cx+.5-off)/n-.5)*6.2831853;" +
  `float rowY=${HEAD_R}*cos(latc);` +
  `bool slit=vPart<.5&&abs(lonc)<.62&&abs(rowY-${EYE_BAND_Y})<.105;` +
  `bool rim=vPart<.5&&abs(lonc)<.82&&abs(rowY-${EYE_BAND_Y})<.18;` +
  // a second slit for a mouth, lower down the front
  `bool gap=vPart<.5&&uMouth>.5&&abs(lonc)<.5&&abs(rowY-(${MOUTH_Y}))<.05;` +
  `bool lip=vPart<.5&&uMouth>.5&&abs(lonc)<.7&&abs(rowY-(${MOUTH_Y}))<.09;` +
  "vec3 c=uBody;" +
  "if(vPart>3.5)c=uHorn;" +
  "else if(vPart>2.5)c=vec3(.96,.94,.9);" +
  "else if(vPart>1.5)c=uCrest;" +
  "else if(vPart>.5)c=vSide<0.?uEarL:uEarR;" +
  "else{" +
  // the flag: red crown, then black, white and green panels around the head
  "if(uFlag>.5)c=latc<.8?vec3(.82,.13,.17):(lonc<-.5?vec3(.06):(lonc>.5?vec3(.11,.6,.27):vec3(.96,.94,.9)));" +
  "if(uLowerOn>.5&&rowY<-.1)c=uLower;" +
  // flames: tongues licking up the forehead and drips down the cheeks, in the crest yarn
  "if(uFlame>.5){float u=lonc*2.2;float p=1.-abs(fract(u)-.5)*2.;float a=.6+.4*h1(floor(u)*3.7);" +
  "float u2=u+.5;float p2=1.-abs(fract(u2)-.5)*2.;float a2=.6+.4*h1(floor(u2)*5.3);" +
  "if(abs(lonc)<1.35&&rowY<.12+.22*p*a&&rowY>-.08-.14*p2*a2)c=uCrest;}" +
  "if(slit)c=uSkin;" +
  // a zipper: alternating teeth, one per stitch
  "else if(gap)c=uZip>.5?(mod(cx,2.)<.5?vec3(.82):vec3(.28)):uSkin;" +
  "else if(uTrimOn>.5&&(rim||lip))c=uTrim;}" +
  "c*=.6+.5*h+(h1(cx*7.1+r*13.7+vPart*3.)-.5)*.14;" +
  "c*=max(dot(normalize(vN),normalize(uSun)),0.)*.32+.8;" +
  "gl_FragColor=vec4(c,1.);}";

/** [radius, length, tilt (rad), half spacing] of the two white eye pills */
export const EYES: Record<CritterEyes, [number, number, number, number]> = {
  pills: [0.055, 0.11, 0, 0.12],
  short: [0.04, 0.06, 0, 0.1],
  dashes: [0.038, 0.13, 1.2, 0.15],
  big: [0.068, 0.11, 0, 0.115],
  beads: [0.055, 0, 0, 0.17],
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
    balaclava: { x: 0, y: EYE_BAND_Y, gap: 1 },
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

/** One crocheted piece: smoothed, moved into place, and tagged with the grid the yarn shader works on */
function piece(
  g: THREE.BufferGeometry,
  at: [number, number, number],
  rows: number,
  part: number,
) {
  const m = smooth(g);
  m.translate(...at);
  const count = m.getAttribute("position").count;
  const c = new Float32Array(count * 3);
  for (let k = 0; k < count; k++) c.set(at, k * 3);
  m.setAttribute("aC", new THREE.BufferAttribute(c, 3));
  // tubes arrive with their own (round, along) coordinates; everything else is mapped from its centre
  if (!m.getAttribute("aUV")) {
    m.setAttribute(
      "aUV",
      new THREE.BufferAttribute(new Float32Array(count * 2), 2),
    );
  }
  m.setAttribute(
    "aGrid",
    new THREE.BufferAttribute(new Float32Array(count).fill(rows), 1),
  );
  m.setAttribute(
    "aPart",
    new THREE.BufferAttribute(new Float32Array(count).fill(part), 1),
  );
  return m;
}

/** How one crocheted critter is dressed; its body and crest yarn are the critter's `colors` */
export type YarnLook = {
  /** Colour of the eye slit, cream by default */
  skin?: string;
  /** Colour of the bead eyes, near-black by default */
  eye?: string;
  /** Yarn ringed around the eye slit */
  trim?: string;
  earL?: string;
  earR?: string;
  ears?: "round" | "tall" | "floppy" | "none";
  /** A mohawk of stitched spikes down the crown */
  mohawk?: boolean;
  /** Curved buffalo horns rising from the crown, in the `horn` yarn */
  horns?: boolean;
  /** This many straight spikes scattered over the head, in the `horn` yarn */
  spikes?: number;
  /** Yarn of the horns and spikes, the critter's crest colour by default */
  horn?: string;
  /** A second slit for a mouth, ringed in the `trim` yarn */
  mouth?: boolean;
  /** Close the mouth slit with a zipper (needs `mouth`) */
  zip?: boolean;
  /** Flames of the crest yarn across the face */
  flame?: boolean;
  /** This many fat spikes fanned across the crown, in the `horn` yarn */
  fan?: number;
  /** Yarn of the lower face, below the eyes */
  lower?: string;
  /** Two little white pods at the sides of the head */
  pods?: boolean;
  /** Red crown and black, white and green panels, in place of one body colour */
  flag?: boolean;
  /** Armour the head in keycaps (see `keyboardKeys`) */
  keys?: boolean;
};

const hexColor = (hex: string) => {
  const s = new THREE.Color(hex);
  return s.convertLinearToSRGB();
};

/** Uniforms for YARN_FRAG; ShaderMaterial skips the output transform, so colours go in display-space */
export function yarnUniforms(
  look: YarnLook,
  colors: [string, string],
  sun: { value: THREE.Vector3 },
) {
  return {
    uSun: sun,
    uBody: { value: hexColor(colors[0]) },
    uCrest: { value: hexColor(colors[1]) },
    uSkin: { value: hexColor(look.skin ?? "#f0cfa8") },
    uTrim: { value: hexColor(look.trim ?? colors[0]) },
    uTrimOn: { value: look.trim ? 1 : 0 },
    uEarL: { value: hexColor(look.earL ?? colors[0]) },
    uEarR: { value: hexColor(look.earR ?? colors[0]) },
    uFlag: { value: look.flag ? 1 : 0 },
    uHorn: { value: hexColor(look.horn ?? colors[1]) },
    uLower: { value: hexColor(look.lower ?? colors[0]) },
    uLowerOn: { value: look.lower ? 1 : 0 },
    uMouth: { value: look.mouth ? 1 : 0 },
    uFlame: { value: look.flame ? 1 : 0 },
    uZip: { value: look.zip ? 1 : 0 },
  };
}

/**
 * A crocheted tube along a path that starts pointing up and bends toward `side`'s x by `bend` radians:
 * a straight spike, a curled horn, a drooping ear. Pointed unless `round`. Its (round, along)
 * coordinates ride in `aUV` so the shader can work stitches round it, in rows along it.
 */
function tube(
  len: number,
  r0: number,
  bend: number,
  side: number,
  round = false,
) {
  const segs = 22;
  const ring = 12;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const R = bend > 0.01 ? len / bend : 0;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const ph = bend * t;
    const p = R
      ? [side * R * (1 - Math.cos(ph)), R * Math.sin(ph)]
      : [0, len * t];
    const tan = R ? [side * Math.sin(ph), Math.cos(ph)] : [0, 1];
    const rad = round
      ? r0 * Math.sqrt(Math.max(0, 1 - t ** 3)) * (1 - 0.25 * t)
      : r0 * (1 - t) ** 0.9 + 0.004;
    // the in-plane normal, and z as the other axis of each ring
    const nx = tan[1]!;
    const ny = -tan[0]!;
    for (let j = 0; j <= ring; j++) {
      const a = (j / ring) * Math.PI * 2;
      const c = Math.cos(a) * rad;
      pos.push(p[0]! + c * nx, p[1]! + c * ny, Math.sin(a) * rad);
      uv.push(j / ring, t);
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < ring; j++) {
      const a = i * (ring + 1) + j;
      const b = a + ring + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aUV", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** A round head, with the ears, pods and mohawk the look asks for */
function balaclava(look: YarnLook = {}) {
  const parts = [
    piece(new THREE.SphereGeometry(HEAD_R, 64, 48), [0, 0, 0], 18, 0),
  ];
  const ears = look.ears ?? "round";
  for (const side of [-1, 1]) {
    if (ears === "round") {
      const ear = new THREE.SphereGeometry(0.15, 28, 20);
      ear.scale(1, 1, 0.7);
      parts.push(piece(ear, [side * 0.34, 0.36, 0.02], 8, 1));
    } else if (ears === "tall") {
      // a long bunny ear leaning outward; the stitch rows run along it
      const ear = new THREE.SphereGeometry(0.14, 28, 24);
      ear.scale(1, 2.4, 0.8);
      ear.rotateZ(-side * 0.32);
      parts.push(piece(ear, [side * 0.27, 0.6, 0], 14, 1));
    } else if (ears === "floppy") {
      // a long ear that rises, then folds over and hangs down the side of the face
      // it leaves the head sideways and a little up, then bends over and hangs
      const ear = tube(0.85, 0.12, 2.2, side, true);
      ear.scale(1, 1, 0.65);
      ear.rotateZ(-side * (Math.PI / 2 - 0.35));
      parts.push(piece(ear, [side * 0.4, 0.28, 0], -18, 1));
    }
    if (look.horns) {
      // out and up from the crown, then curling in at the tip
      const horn = tube(0.62, 0.095, 1.8, -side);
      horn.rotateZ(-side * 1.0);
      parts.push(piece(horn, [side * 0.31, 0.37, 0], -16, 4));
    }
    if (look.pods) {
      parts.push(
        piece(
          new THREE.SphereGeometry(0.065, 20, 14),
          [side * 0.49, 0.02, 0.08],
          6,
          3,
        ),
      );
    }
  }
  for (const a of look.mohawk ? [-0.9, -0.45, 0, 0.45, 0.9] : []) {
    const tall = 0.22 + 0.07 * (1 - Math.abs(a) / 0.9);
    const spike = new THREE.ConeGeometry(0.085, tall, 20, 1, true);
    spike.rotateX(a);
    const out = HEAD_R + tall * 0.3;
    parts.push(piece(spike, [0, Math.cos(a) * out, Math.sin(a) * out], 6, 2));
  }
  // a fan of fat spikes over the crown, left to right, tipped a little back
  const fan = look.fan ?? 0;
  for (let i = 0; i < fan; i++) {
    const a = (fan === 1 ? 0 : i / (fan - 1) - 0.5) * 2.7;
    const dir = new THREE.Vector3(Math.sin(a), Math.cos(a), -0.12).normalize();
    const len = 0.36 + 0.08 * (1 - Math.abs(a) / 1.35);
    const spike = tube(len, 0.075, 0, 1);
    spike.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        dir,
      ),
    );
    const at = dir.clone().multiplyScalar(HEAD_R - 0.04);
    parts.push(piece(spike, [at.x, at.y, at.z], -12, 4));
  }
  // spikes standing off the head on a golden-angle spiral, clear of the eye slit and the mouth
  const spikes = look.spikes ?? 0;
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < spikes; i++) {
    const y = 1 - (2 * (i + 0.5)) / spikes;
    const rad = Math.sqrt(1 - y * y);
    const n = new THREE.Vector3(
      rad * Math.sin(golden * i * 1.7),
      y,
      rad * Math.cos(golden * i * 1.7),
    );
    const lon = Math.atan2(n.x, n.z);
    if (Math.abs(lon) < 0.9 && n.y * HEAD_R < 0.2 && n.y * HEAD_R > -0.3) {
      continue;
    }
    const spike = tube(0.26 + 0.08 * hash(i * 3.1), 0.055, 0, 1);
    spike.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n),
    );
    const at = n.clone().multiplyScalar(HEAD_R - 0.03);
    parts.push(piece(spike, [at.x, at.y, at.z], -10, 4));
  }
  const g = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return g;
}

// Keyboard mask: a head studded with keycaps. One instanced mesh, each key a base and a narrower
// top, laid over the head on a golden-angle spiral so they pack evenly, rolled to sit level.
const KEY_VERT =
  "attribute float aTint;varying vec3 vN;varying float vTop;varying float vTint;varying vec2 vXY;" +
  "void main(){" +
  "vTop=step(.75,normal.z)*step(.07,position.z);vTint=aTint;vXY=position.xy;" +
  "vec4 pos=vec4(position,1.);vec3 nn=normal;\n" +
  "#ifdef USE_INSTANCING\n" +
  "pos=instanceMatrix*pos;nn=mat3(instanceMatrix)*nn;\n" +
  "#endif\n" +
  "vN=normalize(mat3(modelMatrix)*nn);" +
  "gl_Position=projectionMatrix*modelViewMatrix*pos;}";

const KEY_FRAG =
  "uniform vec3 uSun;varying vec3 vN;varying float vTop;varying float vTint;varying vec2 vXY;" +
  "float h1(float n){return fract(sin(n*127.1+311.7)*43758.5453);}" +
  "void main(){" +
  "vec3 c=mix(vec3(.1,.1,.115),vec3(.2,.2,.225),vTint);" +
  "c+=vTop*.05;" +
  // a fake legend: a vertical and a horizontal stroke, different on every key
  "vec2 q=vXY-(vec2(h1(vTint*91.),h1(vTint*37.))-.5)*.02;" +
  "float g=max(step(abs(q.x),.004)*step(abs(q.y),.016+.01*h1(vTint*7.)),step(abs(q.y+.006),.004)*step(abs(q.x),.012+.01*h1(vTint*13.)));" +
  "c=mix(c,vec3(.72),g*vTop*.85);" +
  "c*=max(dot(normalize(vN),normalize(uSun)),0.)*.5+.62;" +
  "gl_FragColor=vec4(c,1.);}";

export function keyboardKeys(sun: { value: THREE.Vector3 }) {
  const base = new RoundedBoxGeometry(0.1, 0.1, 0.05, 3, 0.012);
  base.translate(0, 0, 0.025);
  const top = new RoundedBoxGeometry(0.078, 0.078, 0.04, 3, 0.012);
  top.translate(0, 0, 0.055);
  for (const g of [base, top]) g.deleteAttribute("uv");
  const cap = mergeGeometries([base, top]);
  base.dispose();
  top.dispose();

  const mats: THREE.Matrix4[] = [];
  const place = (n: THREE.Vector3, radius: number, scale: number) => {
    const up =
      Math.abs(n.y) > 0.97
        ? new THREE.Vector3(0, 0, 1)
        : new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(up, n).normalize();
    const lift = new THREE.Vector3().crossVectors(n, right);
    const m = new THREE.Matrix4().makeBasis(right, lift, n);
    m.scale(new THREE.Vector3(scale, scale, scale));
    m.setPosition(n.clone().multiplyScalar(radius));
    mats.push(m);
  };

  const count = 270;
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count;
    const rad = Math.sqrt(1 - y * y);
    const n = new THREE.Vector3(
      rad * Math.sin(golden * i),
      y,
      rad * Math.cos(golden * i),
    );
    const lon = Math.atan2(n.x, n.z);
    // leave the eye slit bare, and the crown for the mohawk
    if (Math.abs(lon) < 0.7 && Math.abs(n.y * HEAD_R - EYE_BAND_Y) < 0.13)
      continue;
    if (n.y > 0.93) continue;
    place(n, HEAD_R * 0.97, 1);
  }
  // the mohawk: a fan of upright stacks of keys, tallest in the middle
  for (const a of [-0.7, -0.35, 0, 0.35, 0.7]) {
    const n = new THREE.Vector3(0, Math.cos(a), Math.sin(a));
    const stack = 3 - Math.round((Math.abs(a) / 0.35) * 0.9);
    for (let k = 0; k < stack; k++) {
      place(n, HEAD_R * 0.97 + k * 0.045, 1 - k * 0.08);
    }
  }

  const mesh = new THREE.InstancedMesh(
    cap,
    new THREE.ShaderMaterial({
      vertexShader: KEY_VERT,
      fragmentShader: KEY_FRAG,
      uniforms: { uSun: sun },
    }),
    mats.length,
  );
  const tint = new Float32Array(mats.length);
  mats.forEach((m, k) => {
    mesh.setMatrixAt(k, m);
    tint[k] = hash(k * 1.7);
  });
  cap.setAttribute("aTint", new THREE.InstancedBufferAttribute(tint, 1));
  mesh.frustumCulled = false;
  return mesh;
}

export function bodyGeometry(
  shape: CritterShape,
  look?: YarnLook,
): THREE.BufferGeometry {
  if (shape === "balaclava") return balaclava(look);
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
