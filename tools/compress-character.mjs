// Packs the plain (uncompressed) meshes of a GLB with Draco, like the rest of
// the template scene. Usage: node tools/compress-character.mjs in.glb out.glb
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const [, , input, output] = process.argv;
const encoderPath = fileURLToPath(
  new URL(
    '../node_modules/three/examples/jsm/libs/draco/draco_encoder.js',
    import.meta.url,
  ),
);
const context = vm.createContext({
  Buffer,
  console,
  WebAssembly,
  process,
  require,
});
vm.runInContext(readFileSync(encoderPath, 'utf8'), context);
// The module has its own `then`, so awaiting it directly would never end.
const draco = {};
await new Promise((resolve) => {
  context.DracoEncoderModule({
    onModuleLoaded(module) {
      for (const key of Object.keys(module))
        if (key !== 'then') draco[key] = module[key];
      resolve();
    },
  });
});

const glb = readFileSync(input);
const jsonLength = glb.readUInt32LE(12);
const gltf = JSON.parse(glb.subarray(20, 20 + jsonLength));
const bin = glb.subarray(20 + jsonLength + 8);
const views = gltf.bufferViews.map((view) =>
  bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength),
);
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const ARRAY = {
  5121: Uint8Array,
  5123: Uint16Array,
  5125: Uint32Array,
  5126: Float32Array,
};
const read = (index) => {
  const accessor = gltf.accessors[index];
  const bytes = Uint8Array.from(views[accessor.bufferView]);
  return new ARRAY[accessor.componentType](
    bytes.buffer,
    accessor.byteOffset ?? 0,
    accessor.count * SIZE[accessor.type],
  );
};

for (const mesh of gltf.meshes)
  for (const primitive of mesh.primitives) {
    if (
      primitive.extensions ||
      primitive.targets ||
      primitive.indices === undefined
    )
      continue;
    if ((primitive.mode ?? 4) !== 4) continue;
    if (gltf.accessors[primitive.attributes.POSITION].count < 5000) continue;
    const encoder = new draco.Encoder();
    const builder = new draco.MeshBuilder();
    const shape = new draco.Mesh();
    const indices = Uint32Array.from(read(primitive.indices));
    builder.AddFacesToMesh(shape, indices.length / 3, indices);
    const ids = {};
    for (const [name, index] of Object.entries(primitive.attributes)) {
      const { componentType, count, type } = gltf.accessors[index];
      const kind =
        name === 'POSITION'
          ? draco.POSITION
          : name === 'NORMAL'
            ? draco.NORMAL
            : name.startsWith('TEXCOORD')
              ? draco.TEX_COORD
              : draco.GENERIC;
      const add =
        componentType === 5126
          ? 'AddFloatAttributeToMesh'
          : 'AddUInt8Attribute';
      ids[name] = builder[add](shape, kind, count, SIZE[type], read(index));
    }
    encoder.SetSpeedOptions(3, 3);
    encoder.SetAttributeQuantization(draco.POSITION, 14);
    encoder.SetAttributeQuantization(draco.NORMAL, 10);
    encoder.SetAttributeQuantization(draco.TEX_COORD, 12);
    encoder.SetAttributeQuantization(draco.GENERIC, 10);
    encoder.SetEncodingMethod(draco.MESH_EDGEBREAKER_ENCODING);
    encoder.SetTrackEncodedProperties(true);
    const packed = new draco.DracoInt8Array();
    const length = encoder.EncodeMeshToDracoBuffer(shape, packed);
    if (!length) throw new Error(`Draco could not encode ${mesh.name}`);
    const bytes = Buffer.alloc(length);
    for (let i = 0; i < length; i++) bytes[i] = packed.GetValue(i);
    const points = encoder.GetNumberOfEncodedPoints();
    for (const index of [
      ...Object.values(primitive.attributes),
      primitive.indices,
    ]) {
      const accessor = gltf.accessors[index];
      views[accessor.bufferView] = null;
      delete accessor.bufferView;
      delete accessor.byteOffset;
      if (index !== primitive.indices) accessor.count = points;
      else accessor.count = encoder.GetNumberOfEncodedFaces() * 3;
    }
    primitive.extensions = {
      KHR_draco_mesh_compression: { bufferView: views.length, attributes: ids },
    };
    views.push(bytes);
    gltf.bufferViews.push({ buffer: 0, byteLength: length });
    console.log(mesh.name, points, 'points', Math.round(length / 1024), 'KB');
  }

// Drop what the packed meshes left behind and close the gaps.
const moved = new Map();
const kept = [];
const chunks = [];
let offset = 0;
views.forEach((bytes, i) => {
  if (!bytes) return;
  moved.set(i, kept.length);
  kept.push({
    ...gltf.bufferViews[i],
    byteOffset: offset,
    byteLength: bytes.length,
  });
  const padding = Buffer.alloc((4 - (bytes.length % 4)) % 4);
  chunks.push(bytes, padding);
  offset += bytes.length + padding.length;
});
const remap = (value) => {
  if (!value || typeof value !== 'object') return;
  if (typeof value.bufferView === 'number')
    value.bufferView = moved.get(value.bufferView);
  Object.values(value).forEach(remap);
};
gltf.bufferViews = [];
remap(gltf);
gltf.bufferViews = kept;
gltf.buffers = [{ byteLength: offset }];
let json = Buffer.from(JSON.stringify(gltf));
json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const header = Buffer.alloc(20);
header.write('glTF', 0);
header.writeUInt32LE(2, 4);
header.writeUInt32LE(28 + json.length + offset, 8);
header.writeUInt32LE(json.length, 12);
header.write('JSON', 16);
const binHeader = Buffer.alloc(8);
binHeader.writeUInt32LE(offset, 0);
binHeader.write('BIN\0', 4);
writeFileSync(output, Buffer.concat([header, json, binHeader, ...chunks]));
console.log('total', Math.round((28 + json.length + offset) / 1024), 'KB');
