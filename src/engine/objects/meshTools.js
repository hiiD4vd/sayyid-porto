import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  EdgesGeometry,
  Vector3,
} from 'three';

// The twelve edges of an untouched BoxGeometry, as pairs of its vertices.
const boxPairs = (() => {
  const box = new BoxGeometry(1, 1, 1).attributes.position;
  const edges = new EdgesGeometry(new BoxGeometry(1, 1, 1)).attributes.position;
  const point = new Vector3();
  const corner = new Vector3();
  return Array.from({ length: edges.count }, (_, i) => {
    point.fromBufferAttribute(edges, i);
    for (let j = 0; j < box.count; j++)
      if (corner.fromBufferAttribute(box, j).distanceToSquared(point) < 1e-9)
        return j;
    return 0;
  });
})();

/** EdgesGeometry, with a shortcut for the many plain boxes. */
export function edgesOf(geometry, threshold) {
  const { position } = geometry.attributes;
  if (geometry.type !== 'BoxGeometry' || position.count !== 24)
    return new EdgesGeometry(geometry, threshold);
  const values = new Float32Array(boxPairs.length * 3);
  boxPairs.forEach((index, i) => {
    values[i * 3] = position.getX(index);
    values[i * 3 + 1] = position.getY(index);
    values[i * 3 + 2] = position.getZ(index);
  });
  return new BufferGeometry().setAttribute(
    'position',
    new BufferAttribute(values, 3),
  );
}

/**
 * Sets the normals of a non-indexed geometry: faces that meet under `angle`
 * shade smoothly. Returns normals averaged over all touching faces as well,
 * so a grown hull stays closed.
 */
export function shadeSmooth(geometry, angle) {
  const { array } = geometry.attributes.position;
  const count = array.length / 3;
  const limit = Math.cos(angle);
  const faces = new Float32Array(count * 3);
  const groups = new Map();
  for (let i = 0; i < count; i += 3) {
    const o = i * 3;
    const [ax, ay, az] = [array[o], array[o + 1], array[o + 2]];
    const [bx, by, bz] = [
      array[o + 3] - ax,
      array[o + 4] - ay,
      array[o + 5] - az,
    ];
    const [cx, cy, cz] = [
      array[o + 6] - ax,
      array[o + 7] - ay,
      array[o + 8] - az,
    ];
    let x = by * cz - bz * cy;
    let y = bz * cx - bx * cz;
    let z = bx * cy - by * cx;
    const size = Math.hypot(x, y, z) || 1;
    x /= size;
    y /= size;
    z /= size;
    for (let j = i; j < i + 3; j++) {
      faces[j * 3] = x;
      faces[j * 3 + 1] = y;
      faces[j * 3 + 2] = z;
      const key =
        (Math.round(array[j * 3] * 1e4) + 65536) * 17179869184 +
        (Math.round(array[j * 3 + 1] * 1e4) + 65536) * 131072 +
        Math.round(array[j * 3 + 2] * 1e4) +
        65536;
      const group = groups.get(key);
      if (group) group.push(j);
      else groups.set(key, [j]);
    }
  }
  const creased = new Float32Array(count * 3);
  const smooth = new Float32Array(count * 3);
  const sum = (group, target, i, minimum) => {
    let [x, y, z] = [0, 0, 0];
    const o = i * 3;
    for (const j of group) {
      const [a, b, c] = [faces[j * 3], faces[j * 3 + 1], faces[j * 3 + 2]];
      if (a * faces[o] + b * faces[o + 1] + c * faces[o + 2] < minimum)
        continue;
      x += a;
      y += b;
      z += c;
    }
    const size = Math.hypot(x, y, z) || 1;
    target[o] = x / size;
    target[o + 1] = y / size;
    target[o + 2] = z / size;
  };
  for (const group of groups.values()) {
    sum(group, smooth, group[0], -2);
    const o = group[0] * 3;
    for (const i of group) {
      smooth[i * 3] = smooth[o];
      smooth[i * 3 + 1] = smooth[o + 1];
      smooth[i * 3 + 2] = smooth[o + 2];
      sum(group, creased, i, limit);
    }
  }
  geometry.setAttribute('normal', new BufferAttribute(creased, 3));
  return new BufferAttribute(smooth, 3);
}
