// Takes whole characters out of a GLB: nodes, meshes, skins and animations.
// Usage: node tools/remove-characters.mjs in.glb out.glb human_02 human_03
import { readFileSync, writeFileSync } from 'node:fs';

const [, , input, output, ...names] = process.argv;
const glb = readFileSync(input);
const jsonLength = glb.readUInt32LE(12);
const gltf = JSON.parse(glb.subarray(20, 20 + jsonLength));
const bin = glb.subarray(20 + jsonLength + 8);
const dropped = new Set();
const drop = (index) => {
  dropped.add(index);
  (gltf.nodes[index].children ?? []).forEach(drop);
};
gltf.nodes.forEach((node, i) => {
  if (names.some((name) => node.name === `${name}_armature`)) drop(i);
});
if (!dropped.size) throw new Error('No such character');

// Keeps the listed entries of a table and returns old index -> new index.
const prune = (key, used) => {
  const moved = new Map();
  gltf[key] = (gltf[key] ?? []).filter((_, i) => {
    if (!used.has(i)) return false;
    moved.set(i, moved.size);
    return true;
  });
  return (i) => moved.get(i);
};
const collect = (list, pick) =>
  new Set(list.flatMap(pick).filter((i) => i !== undefined));

gltf.animations = gltf.animations.filter((animation) => {
  animation.channels = animation.channels.filter(
    (channel) => !dropped.has(channel.target.node),
  );
  const sampler = [...new Set(animation.channels.map((c) => c.sampler))];
  animation.samplers = sampler.map((i) => animation.samplers[i]);
  animation.channels.forEach((c) => (c.sampler = sampler.indexOf(c.sampler)));
  return animation.channels.length;
});
const node = prune(
  'nodes',
  new Set(gltf.nodes.map((_, i) => i).filter((i) => !dropped.has(i))),
);
gltf.nodes.forEach((n) => {
  if (n.children) n.children = n.children.map(node);
});
gltf.scenes.forEach(
  (s) => (s.nodes = s.nodes.map(node).filter((i) => i !== undefined)),
);
gltf.animations.forEach((a) =>
  a.channels.forEach((c) => (c.target.node = node(c.target.node))),
);
const mesh = prune(
  'meshes',
  collect(gltf.nodes, (n) => [n.mesh]),
);
const skin = prune(
  'skins',
  collect(gltf.nodes, (n) => [n.skin]),
);
gltf.nodes.forEach((n) => {
  if (n.mesh !== undefined) n.mesh = mesh(n.mesh);
  if (n.skin !== undefined) n.skin = skin(n.skin);
});
gltf.skins.forEach((s) => {
  s.joints = s.joints.map(node);
  if (s.skeleton !== undefined) s.skeleton = node(s.skeleton);
});
const primitives = gltf.meshes.flatMap((m) => m.primitives);
if (primitives.some((p) => p.targets)) throw new Error('Morphs unsupported');
const samplers = gltf.animations.flatMap((a) => a.samplers);
const accessor = prune(
  'accessors',
  new Set([
    ...collect(primitives, (p) => [...Object.values(p.attributes), p.indices]),
    ...collect(gltf.skins, (s) => [s.inverseBindMatrices]),
    ...collect(samplers, (s) => [s.input, s.output]),
  ]),
);
primitives.forEach((p) => {
  for (const key in p.attributes)
    p.attributes[key] = accessor(p.attributes[key]);
  if (p.indices !== undefined) p.indices = accessor(p.indices);
});
gltf.skins.forEach(
  (s) => (s.inverseBindMatrices = accessor(s.inverseBindMatrices)),
);
samplers.forEach((s) => {
  s.input = accessor(s.input);
  s.output = accessor(s.output);
});

const holders = [
  ...gltf.accessors,
  ...(gltf.images ?? []),
  ...primitives
    .map((p) => p.extensions?.KHR_draco_mesh_compression)
    .filter(Boolean),
].filter((h) => h.bufferView !== undefined);
const old = gltf.bufferViews;
const used = new Set(holders.map((h) => h.bufferView));
const view = prune('bufferViews', used);
holders.forEach((h) => (h.bufferView = view(h.bufferView)));
const chunks = [];
let offset = 0;
old.forEach((entry, i) => {
  if (!used.has(i)) return;
  const start = entry.byteOffset ?? 0;
  const bytes = bin.subarray(start, start + entry.byteLength);
  const padding = Buffer.alloc((4 - (bytes.length % 4)) % 4);
  chunks.push(bytes, padding);
  entry.byteOffset = offset;
  offset += bytes.length + padding.length;
});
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
console.log(
  `${dropped.size} nodes removed, animations: ${gltf.animations.map((a) => a.name)}`,
  Math.round((28 + json.length + offset) / 1024),
  'KB',
);
