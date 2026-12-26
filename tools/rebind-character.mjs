// Rebinds an external Mixamo-named character (glTF) onto the skeleton of a
// skinned mesh inside scene.glb, so it plays that character's animation.
//
// usage: node tools/rebind-character.mjs <source.gltf> [--target human_01_geo]
//        [--in public/webgl/models/scene.glb] [--out public/webgl/models/scene.glb]
//        [--parts Body,Head,...]   (material names to keep)
//
// Each source vertex is moved from the source bind pose into the target bind
// pose with linear blend skinning: per joint, a transform that puts the source
// joint on the target joint, turns the bone onto the target bone direction
// and stretches it to the target bone length.
import fs from 'node:fs';
import path from 'node:path';
import { Matrix4, Vector3, Quaternion } from 'three';

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf('--' + name);
  return i >= 0 ? args[i + 1] : def;
};
const srcPath = args[0];
if (!srcPath || srcPath.startsWith('--')) {
  console.error('usage: node tools/rebind-character.mjs <source.gltf> [options]');
  process.exit(1);
}
const targetName = opt('target', 'human_01_geo');
const inPath = opt('in', 'public/webgl/models/scene.glb');
const outPath = opt('out', inPath);
const keepParts = opt(
  'parts',
  'Body,Head,Eyes,avaturn_glasses_0_material,avaturn_hair_0_material,avaturn_hair_1_material,avaturn_shoes_0_material,avaturn_look_0_material',
).split(',');

// ---------- glTF accessor helpers ----------
const COMP = {
  5120: [Int8Array, 1],
  5121: [Uint8Array, 1],
  5122: [Int16Array, 2],
  5123: [Uint16Array, 2],
  5125: [Uint32Array, 4],
  5126: [Float32Array, 4],
};
const NCOMP = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const NORM_DIV = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };
function readAccessor(json, buffers, idx) {
  const a = json.accessors[idx];
  const bv = json.bufferViews[a.bufferView];
  const buf = buffers[bv.buffer || 0];
  const [Arr, size] = COMP[a.componentType];
  const n = NCOMP[a.type];
  const stride = bv.byteStride || size * n;
  const base = (bv.byteOffset || 0) + (a.byteOffset || 0);
  const out = new Float64Array(a.count * n);
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const get = {
    5120: (o) => dv.getInt8(o),
    5121: (o) => dv.getUint8(o),
    5122: (o) => dv.getInt16(o, true),
    5123: (o) => dv.getUint16(o, true),
    5125: (o) => dv.getUint32(o, true),
    5126: (o) => dv.getFloat32(o, true),
  }[a.componentType];
  for (let i = 0; i < a.count; i++)
    for (let k = 0; k < n; k++) {
      let v = get(base + i * stride + k * size);
      if (a.normalized) v = Math.max(v / NORM_DIV[a.componentType], -1);
      out[i * n + k] = v;
    }
  void Arr;
  return { data: out, n, count: a.count };
}

// ---------- load target (GLB) ----------
const glb = fs.readFileSync(inPath);
const jsonLen = glb.readUInt32LE(12);
const tJson = JSON.parse(glb.slice(20, 20 + jsonLen).toString());
const binHeader = 20 + jsonLen;
const binLen = glb.readUInt32LE(binHeader);
const tBin = glb.slice(binHeader + 8, binHeader + 8 + binLen);

const tNode = tJson.nodes.find((n) => n.name === targetName);
if (!tNode) throw new Error('target node not found: ' + targetName);
const tSkin = tJson.skins[tNode.skin];
const baseName = (s) =>
  /rootJoint$/.test(s) ? 'rootJoint' : s.replace(/^mixamorig:/, '').replace(/_\d+$/, '');
const tJointNames = tSkin.joints.map((j) => baseName(tJson.nodes[j].name));
const tIBM = readAccessor(tJson, [tBin], tSkin.inverseBindMatrices).data;

// ---------- load source (glTF) ----------
const sJson = JSON.parse(fs.readFileSync(srcPath));
const sDir = path.dirname(srcPath);
const sBuffers = sJson.buffers.map((b) => fs.readFileSync(path.join(sDir, b.uri)));
const sSkin = sJson.skins[0];
const sJointNames = sSkin.joints.map((j) => baseName(sJson.nodes[j].name));
const sIBM = readAccessor(sJson, sBuffers, sSkin.inverseBindMatrices).data;

const bindOf = (ibm, i) => new Matrix4().fromArray(ibm, i * 16).invert();
const posOf = (m) => new Vector3().setFromMatrixPosition(m);
const tPos = {};
tJointNames.forEach((n, i) => (tPos[n] = posOf(bindOf(tIBM, i))));
const sPos = {};
sJointNames.forEach((n, i) => (sPos[n] = posOf(bindOf(sIBM, i))));

// ---------- skeleton topology (Mixamo) ----------
const CHILD = {
  Hips: 'Spine',
  Spine: 'Spine1',
  Spine1: 'Spine2',
  Spine2: 'Neck',
  Neck: 'Head',
};
const PARENT_FALLBACK = { Head: 'Neck', LeftEye: 'Head', RightEye: 'Head', rootJoint: 'Hips' };
for (const side of ['Left', 'Right']) {
  Object.assign(CHILD, {
    [side + 'Shoulder']: side + 'Arm',
    [side + 'Arm']: side + 'ForeArm',
    [side + 'ForeArm']: side + 'Hand',
    [side + 'Hand']: side + 'HandMiddle1',
    [side + 'UpLeg']: side + 'Leg',
    [side + 'Leg']: side + 'Foot',
    [side + 'Foot']: side + 'ToeBase',
  });
  PARENT_FALLBACK[side + 'ToeBase'] = side + 'Foot';
  for (const f of ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']) {
    CHILD[`${side}Hand${f}1`] = `${side}Hand${f}2`;
    CHILD[`${side}Hand${f}2`] = `${side}Hand${f}3`;
    PARENT_FALLBACK[`${side}Hand${f}3`] = `${side}Hand${f}2`;
  }
}

// ---------- global alignment (facing + scale) ----------
const facing = (P) => {
  const right = new Vector3().subVectors(P.RightUpLeg, P.LeftUpLeg);
  right.y = 0;
  right.normalize();
  return new Vector3(0, 1, 0).cross(right).normalize(); // forward
};
const height = (P) => P.Head.y - (P.LeftFoot.y + P.RightFoot.y) / 2;
const qGlobal = new Quaternion().setFromUnitVectors(facing(sPos), facing(tPos));
const scale = height(tPos) / height(sPos);
console.log('source facing', facing(sPos).toArray().map((x) => +x.toFixed(2)), 'target facing', facing(tPos).toArray().map((x) => +x.toFixed(2)), 'scale', scale.toFixed(3));

// per-joint transform: x -> tPos[j] + R * Stretch * (scale * qGlobal * (x - sPos[j]))
const jointXf = {};
function computeXf(name) {
  if (jointXf[name]) return jointXf[name];
  if (!tPos[name] && PARENT_FALLBACK[name]) return (jointXf[name] = computeXf(PARENT_FALLBACK[name]));
  const child = CHILD[name];
  let R = new Quaternion();
  let stretch = 1;
  let dir = null;
  if (child && tPos[child] && sPos[child] && sPos[name]) {
    const a = new Vector3().subVectors(sPos[child], sPos[name]).applyQuaternion(qGlobal).multiplyScalar(scale);
    const b = new Vector3().subVectors(tPos[child], tPos[name]);
    R = new Quaternion().setFromUnitVectors(a.clone().normalize(), b.clone().normalize());
    stretch = Math.min(1.4, Math.max(0.7, b.length() / a.length()));
    dir = b.clone().normalize();
  } else if (PARENT_FALLBACK[name]) {
    const p = computeXf(PARENT_FALLBACK[name]);
    R = p.R.clone();
  }
  const sp = sPos[name] || sPos[PARENT_FALLBACK[name]];
  const tp = tPos[name] || tPos[PARENT_FALLBACK[name]];
  return (jointXf[name] = { R, stretch, dir, sp, tp });
}
function applyXf(xf, v, out) {
  out.subVectors(v, xf.sp).applyQuaternion(qGlobal).multiplyScalar(scale).applyQuaternion(xf.R);
  if (xf.dir && xf.stretch !== 1) {
    const along = out.dot(xf.dir);
    out.addScaledVector(xf.dir, along * (xf.stretch - 1));
  }
  return out.add(xf.tp);
}

// joint index maps
const tIndex = {};
tJointNames.forEach((n, i) => (tIndex[n] = i));
const sToT = sJointNames.map((n) => {
  let k = n;
  while (tIndex[k] === undefined && PARENT_FALLBACK[k]) k = PARENT_FALLBACK[k];
  if (tIndex[k] === undefined) throw new Error('no target joint for ' + n);
  return { t: tIndex[k], xf: computeXf(n) };
});

// ---------- collect source parts ----------
const parts = {};
for (const node of sJson.nodes) {
  if (node.mesh === undefined || node.skin === undefined) continue;
  for (const prim of sJson.meshes[node.mesh].primitives) {
    const name = sJson.materials[prim.material]?.name;
    const pos = readAccessor(sJson, sBuffers, prim.attributes.POSITION);
    parts[name] = {
      pos,
      nor: readAccessor(sJson, sBuffers, prim.attributes.NORMAL),
      uv: prim.attributes.TEXCOORD_0 !== undefined ? readAccessor(sJson, sBuffers, prim.attributes.TEXCOORD_0) : null,
      jnt: readAccessor(sJson, sBuffers, prim.attributes.JOINTS_0),
      wgt: readAccessor(sJson, sBuffers, prim.attributes.WEIGHTS_0),
      idx: prim.indices !== undefined ? readAccessor(sJson, sBuffers, prim.indices).data : Float64Array.from({ length: pos.count }, (_, i) => i),
    };
  }
}

// Optional solid hair shell: the scalp area of the head mesh that the hair
// cards cover, pushed outward along its normals. Reads as clean hair under
// the outline shader, where thin alpha cards turn into flakes.
const hairShell = opt('hair-shell', '');
if (hairShell) {
  const [headName, ...cardNames] = hairShell.split(',');
  const head = parts[headName];
  const radius = +opt('hair-radius', '0.02');
  const thick = +opt('hair-thickness', '0.012');
  const lift = +opt('hair-lift', '0.02');
  const grooves = +opt('hair-grooves', '0');
  const grooveDepth = +opt('hair-groove-depth', '0.004');
  const cards = cardNames.flatMap((n) => {
    const p = parts[n].pos.data, out = [];
    for (let i = 0; i < p.length; i += 3) out.push([p[i], p[i + 1], p[i + 2]]);
    return out;
  });
  let topY = -Infinity, minY = Infinity;
  for (const c of cards) {
    topY = Math.max(topY, c[1]);
    minY = Math.min(minY, c[1]);
  }
  const covered = new Uint8Array(head.pos.count);
  for (let i = 0; i < head.pos.count; i++) {
    const x = head.pos.data[i * 3], y = head.pos.data[i * 3 + 1], z = head.pos.data[i * 3 + 2];
    if (y < minY) continue;
    for (const c of cards) {
      const dx = c[0] - x, dy = c[1] - y, dz = c[2] - z;
      if (dx * dx + dy * dy + dz * dz < radius * radius) {
        covered[i] = 1;
        break;
      }
    }
  }
  const map = new Int32Array(head.pos.count).fill(-1);
  const pos = [], nor = [], uv = [], jnt = [], wgt = [], idx = [];
  for (let t = 0; t < head.idx.length; t += 3) {
    const tri = [head.idx[t], head.idx[t + 1], head.idx[t + 2]];
    if (!tri.every((i) => covered[i])) continue;
    for (const i of tri) {
      if (map[i] < 0) {
        map[i] = pos.length / 3;
        const y = head.pos.data[i * 3 + 1];
        const h = Math.min(1, Math.max(0, (y - (topY - 0.12)) / 0.12));
        // strand grooves running front to back: ridges by angle around the
        // head's front-back axis, so the toon shading draws hair strokes
        const x = head.pos.data[i * 3];
        const phi = Math.atan2(x, y - (topY - 0.14));
        const ridge = grooves ? grooveDepth * (0.5 + 0.5 * Math.sin(phi * grooves + Math.sin(phi * 7) * 1.3)) : 0;
        const off = thick + lift * h * h + ridge;
        for (let k = 0; k < 3; k++) {
          pos.push(head.pos.data[i * 3 + k] + head.nor.data[i * 3 + k] * off);
          nor.push(head.nor.data[i * 3 + k]);
        }
        uv.push(0, 0);
        for (let k = 0; k < 4; k++) {
          jnt.push(head.jnt.data[i * 4 + k]);
          wgt.push(head.wgt.data[i * 4 + k]);
        }
      }
      idx.push(map[i]);
    }
  }
  if (grooves) {
    // recompute normals from the displaced surface so the grooves shade
    nor.fill(0);
    const a = new Vector3(), b = new Vector3(), c = new Vector3(), fn = new Vector3();
    for (let t = 0; t < idx.length; t += 3) {
      a.fromArray(pos, idx[t] * 3);
      b.fromArray(pos, idx[t + 1] * 3);
      c.fromArray(pos, idx[t + 2] * 3);
      fn.subVectors(c, b).cross(a.clone().sub(b));
      for (const v of [idx[t], idx[t + 1], idx[t + 2]]) for (let k = 0; k < 3; k++) nor[v * 3 + k] += fn.getComponent(k);
    }
    for (let v = 0; v < nor.length; v += 3) {
      const l = Math.hypot(nor[v], nor[v + 1], nor[v + 2]) || 1;
      nor[v] /= l;
      nor[v + 1] /= l;
      nor[v + 2] /= l;
    }
  }
  const wrap = (data, n) => ({ data: Float64Array.from(data), n, count: data.length / n });
  parts.hair_shell = { pos: wrap(pos, 3), nor: wrap(nor, 3), uv: wrap(uv, 2), jnt: wrap(jnt, 4), wgt: wrap(wgt, 4), idx: Float64Array.from(idx) };
  keepParts.push('hair_shell');
  console.log('hair shell', pos.length / 3, 'vertices,', idx.length / 3, 'triangles');
}

// ---------- rebind all kept source parts ----------
const P = [], N = [], UV = [], PART = [], J = [], W = [], IDX = [];
let vBase = 0;
const used = [];
for (const matName of keepParts) {
  {
    if (!parts[matName]) {
      console.warn('no part', matName);
      continue;
    }
    used.push(matName);
    // second uv set = part number, so the shader can colour hair, skin, clothes
    const partId = used.length - 1;
    const { pos, nor, uv, jnt, wgt } = parts[matName];
    const v = new Vector3(), n = new Vector3(), tmp = new Vector3(), accP = new Vector3(), accN = new Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromArray(pos.data, i * 3);
      n.fromArray(nor.data, i * 3);
      accP.set(0, 0, 0);
      accN.set(0, 0, 0);
      const merged = new Map();
      let wsum = 0;
      for (let k = 0; k < 4; k++) {
        const w = wgt.data[i * 4 + k];
        if (w <= 0) continue;
        const m = sToT[jnt.data[i * 4 + k]];
        applyXf(m.xf, v, tmp);
        accP.addScaledVector(tmp, w);
        accN.addScaledVector(tmp.copy(n).applyQuaternion(qGlobal).applyQuaternion(m.xf.R), w);
        merged.set(m.t, (merged.get(m.t) || 0) + w);
        wsum += w;
      }
      accP.divideScalar(wsum);
      accN.normalize();
      P.push(accP.x, accP.y, accP.z);
      N.push(accN.x, accN.y, accN.z);
      UV.push(uv ? uv.data[i * 2] : 0, uv ? uv.data[i * 2 + 1] : 0);
      PART.push(partId, 0);
      const pairs = [...merged.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
      const ps = pairs.reduce((s, p) => s + p[1], 0);
      for (let k = 0; k < 4; k++) {
        J.push(pairs[k] ? pairs[k][0] : 0);
        W.push(pairs[k] ? pairs[k][1] / ps : 0);
      }
    }
    for (const i of parts[matName].idx) IDX.push(i + vBase);
    vBase += pos.count;
  }
}
console.log('parts', used.join(', '), '| vertices', vBase, '| triangles', IDX.length / 3);

// ---------- write new accessors into the target GLB ----------
const chunks = [];
let binOffset = tBin.length;
const pad4 = (n) => (n + 3) & ~3;
function addAccessor(typed, componentType, type, extra = {}) {
  const off = pad4(binOffset);
  if (off > binOffset) chunks.push(Buffer.alloc(off - binOffset));
  const buf = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength);
  chunks.push(buf);
  binOffset = off + buf.length;
  tJson.bufferViews.push({ buffer: 0, byteOffset: off, byteLength: buf.length });
  tJson.accessors.push({ bufferView: tJson.bufferViews.length - 1, componentType, count: typed.length / NCOMP[type], type, ...extra });
  return tJson.accessors.length - 1;
}
const posArr = new Float32Array(P);
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (let i = 0; i < posArr.length; i += 3)
  for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], posArr[i + k]);
    max[k] = Math.max(max[k], posArr[i + k]);
  }
const uvArr = new Float32Array(UV);
const prim = {
  attributes: {
    POSITION: addAccessor(posArr, 5126, 'VEC3', { min, max }),
    NORMAL: addAccessor(new Float32Array(N), 5126, 'VEC3'),
    TEXCOORD_0: addAccessor(uvArr, 5126, 'VEC2'),
    TEXCOORD_1: addAccessor(new Float32Array(opt('part-ids', '') ? PART : uvArr), 5126, 'VEC2'),
    JOINTS_0: addAccessor(new Uint8Array(J), 5121, 'VEC4'),
    WEIGHTS_0: addAccessor(new Float32Array(W), 5126, 'VEC4'),
  },
  indices: vBase > 65535 ? addAccessor(new Uint32Array(IDX), 5125, 'SCALAR') : addAccessor(new Uint16Array(IDX), 5123, 'SCALAR'),
  mode: 4,
};
const oldPrim = tJson.meshes[tNode.mesh].primitives[0];
if (oldPrim.material !== undefined) prim.material = oldPrim.material;
tJson.meshes[tNode.mesh].primitives = [prim];

const tailPad = pad4(binOffset) - binOffset;
if (tailPad) chunks.push(Buffer.alloc(tailPad));
const newBin = Buffer.concat([tBin, ...chunks]);
tJson.buffers[0].byteLength = newBin.length;

let jsonBuf = Buffer.from(JSON.stringify(tJson));
jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(pad4(jsonBuf.length) - jsonBuf.length, 0x20)]);
const header = Buffer.alloc(12);
header.writeUInt32LE(0x46546c67, 0);
header.writeUInt32LE(2, 4);
header.writeUInt32LE(12 + 8 + jsonBuf.length + 8 + newBin.length, 8);
const jh = Buffer.alloc(8);
jh.writeUInt32LE(jsonBuf.length, 0);
jh.writeUInt32LE(0x4e4f534a, 4);
const bh = Buffer.alloc(8);
bh.writeUInt32LE(newBin.length, 0);
bh.writeUInt32LE(0x004e4942, 4);
fs.writeFileSync(outPath, Buffer.concat([header, jh, jsonBuf, bh, newBin]));
console.log('wrote', outPath, (fs.statSync(outPath).size / 1e6).toFixed(2), 'MB');
