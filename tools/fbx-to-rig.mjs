// Turns a rigged Mixamo FBX into the plain glTF that rebind-character.mjs reads.
// Every mesh becomes one part, with a material named after the mesh.
// usage: node tools/fbx-to-rig.mjs <character.fbx> <empty-output-folder>
import fs from 'node:fs';
import path from 'node:path';
import { Matrix3, Matrix4, Vector3 } from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const [input, outDir] = process.argv.slice(2);
if (!input || !outDir) {
  console.error('usage: node tools/fbx-to-rig.mjs <character.fbx> <folder>');
  process.exit(1);
}
fs.mkdirSync(outDir, { recursive: true });
// FBXLoader expects a browser; keep its embedded images instead of showing them.
const blobs = [];
globalThis.window = {
  URL: { createObjectURL: (b) => 'blob:' + blobs.push(b) },
};
globalThis.document = {
  createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }),
};
globalThis.self = globalThis;
const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');
const file = fs.readFileSync(input);
const root = new FBXLoader().parse(
  file.buffer.slice(file.byteOffset, file.byteOffset + file.length),
  '',
);
root.updateMatrixWorld(true);
for (const [i, blob] of blobs.entries())
  fs.writeFileSync(
    path.join(outDir, `texture-${i}.png`),
    Buffer.from(await blob.arrayBuffer()),
  );

// Tips and eyes do not exist in the target rig: use the bone that carries them.
const collapse = (bone) => {
  let b = bone;
  while (/(_End|4|Eye)$/.test(b.name) && b.parent?.isBone) b = b.parent;
  return b.name.replace(/^mixamorig\d*:?/, '');
};
const METRES = 0.01; // Mixamo works in centimetres
const joints = [];
const inverses = [];
const meshes = [];
root.traverse((o) => o.isSkinnedMesh && meshes.push(o));
for (const { skeleton } of meshes)
  skeleton.bones.forEach((bone, i) => {
    const name = bone.name.replace(/^mixamorig\d*:?/, '');
    if (name === collapse(bone) && !joints.includes(name)) {
      joints.push(name);
      const bind = new Matrix4().copy(skeleton.boneInverses[i]).invert();
      for (const k of [12, 13, 14]) bind.elements[k] *= METRES;
      inverses.push(...bind.invert().elements);
    }
  });

const json = {
  asset: { version: '2.0' },
  nodes: joints.map((name) => ({ name })),
  skins: [{ joints: joints.map((_, i) => i) }],
  meshes: [],
  materials: [],
  accessors: [],
  bufferViews: [],
  buffers: [{ uri: 'rig.bin' }],
};
const chunks = [];
let offset = 0;
function accessor(array, componentType, type, size) {
  const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength);
  json.bufferViews.push({
    buffer: 0,
    byteOffset: offset,
    byteLength: bytes.length,
  });
  const pad = Buffer.alloc((4 - (bytes.length % 4)) % 4);
  chunks.push(bytes, pad);
  offset += bytes.length + pad.length;
  json.accessors.push({
    bufferView: json.bufferViews.length - 1,
    componentType,
    type,
    count: array.length / size,
  });
  return json.accessors.length - 1;
}
json.skins[0].inverseBindMatrices = accessor(
  new Float32Array(inverses),
  5126,
  'MAT4',
  16,
);
for (const mesh of meshes) {
  const g = mesh.geometry.clone();
  for (const name of Object.keys(g.attributes))
    if (!['position', 'normal', 'uv', 'skinIndex', 'skinWeight'].includes(name))
      g.deleteAttribute(name);
  const geometry = mergeVertices(g, 1e-4);
  const { position, normal, uv, skinIndex, skinWeight } = geometry.attributes;
  const normalMatrix = new Matrix3().getNormalMatrix(mesh.bindMatrix);
  const v = new Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i).applyMatrix4(mesh.bindMatrix);
    v.multiplyScalar(METRES);
    position.setXYZ(i, v.x, v.y, v.z);
    v.fromBufferAttribute(normal, i).applyMatrix3(normalMatrix).normalize();
    normal.setXYZ(i, v.x, v.y, v.z);
  }
  const map = mesh.skeleton.bones.map((bone) => joints.indexOf(collapse(bone)));
  const joint = Uint16Array.from(skinIndex.array, (i) =>
    Math.max(0, map[i] ?? 0),
  );
  json.materials.push({ name: mesh.name });
  json.nodes.push({ name: mesh.name, mesh: json.meshes.length, skin: 0 });
  json.meshes.push({
    primitives: [
      {
        material: json.materials.length - 1,
        attributes: {
          POSITION: accessor(new Float32Array(position.array), 5126, 'VEC3', 3),
          NORMAL: accessor(new Float32Array(normal.array), 5126, 'VEC3', 3),
          TEXCOORD_0: accessor(new Float32Array(uv.array), 5126, 'VEC2', 2),
          JOINTS_0: accessor(joint, 5123, 'VEC4', 4),
          WEIGHTS_0: accessor(
            new Float32Array(skinWeight.array),
            5126,
            'VEC4',
            4,
          ),
        },
        indices: accessor(
          new Uint32Array(geometry.index.array),
          5125,
          'SCALAR',
          1,
        ),
      },
    ],
  });
  console.log(
    mesh.name,
    position.count,
    'vertices',
    geometry.index.count / 3,
    'triangles',
  );
}
json.buffers[0].byteLength = offset;
fs.writeFileSync(path.join(outDir, 'rig.bin'), Buffer.concat(chunks));
fs.writeFileSync(path.join(outDir, 'rig.gltf'), JSON.stringify(json));
console.log(joints.length, 'joints,', blobs.length, 'textures');
