import { BoxGeometry, BufferGeometry, Float32BufferAttribute } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// The floor plan on the working drawing of the open letter, built in 3D.
// Metres; x is right, z towards the front door. Boxes: [x1, x2, y1, y2, z1, z2].
const WALL = 0.3;
const HEIGHT = 2.7;

/** Joins boxes into one solid, so no line is drawn where they meet. */
function fuse(boxes, holes = []) {
  const all = [...boxes, ...holes];
  const grid = [0, 2, 4].map((axis) =>
    [...new Set(all.flatMap((box) => [box[axis], box[axis + 1]]))].sort(
      (a, b) => a - b,
    ),
  );
  const holds = (box, point) =>
    point.every((p, i) => p > box[i * 2] && p < box[i * 2 + 1]);
  const solid = (cell) => {
    const point = cell.map((c, i) => (grid[i][c] + grid[i][c + 1]) / 2);
    return (
      point.every(Number.isFinite) &&
      boxes.some((box) => holds(box, point)) &&
      !holes.some((box) => holds(box, point))
    );
  };
  const positions = [];
  const cell = [0, 0, 0];
  for (cell[0] = 0; cell[0] < grid[0].length - 1; cell[0]++)
    for (cell[1] = 0; cell[1] < grid[1].length - 1; cell[1]++)
      for (cell[2] = 0; cell[2] < grid[2].length - 1; cell[2]++) {
        if (!solid(cell)) continue;
        for (let axis = 0; axis < 3; axis++)
          for (const side of [0, 1]) {
            const next = [...cell];
            next[axis] += side ? 1 : -1;
            if (solid(next)) continue;
            const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
            const corner = (du, dv) => {
              const point = [];
              point[axis] = grid[axis][cell[axis] + side];
              point[u] = grid[u][cell[u] + du];
              point[v] = grid[v][cell[v] + dv];
              return point;
            };
            const quad = [
              corner(0, 0),
              corner(1, 0),
              corner(1, 1),
              corner(0, 1),
            ];
            if (!side) quad.reverse();
            [0, 1, 2, 0, 2, 3].forEach((i) => positions.push(...quad[i]));
          }
      }
  return new BufferGeometry().setAttribute(
    'position',
    new Float32BufferAttribute(positions, 3),
  );
}

const wallX = (x1, x2, z) => [
  x1 - WALL / 2,
  x2 + WALL / 2,
  0,
  HEIGHT,
  z - WALL / 2,
  z + WALL / 2,
];
const wallZ = (z1, z2, x) => [
  x - WALL / 2,
  x + WALL / 2,
  0,
  HEIGHT,
  z1 - WALL / 2,
  z2 + WALL / 2,
];
const windowX = (x1, x2, z) => [x1, x2, 0.9, 2.2, z - WALL, z + WALL];
const windowZ = (z1, z2, x) => [x - WALL, x + WALL, 0.9, 2.2, z1, z2];

/** Door leaf standing open; `turn` is measured from the x axis. */
function door(x, z, width, turn) {
  return new BoxGeometry(width, 2.1, 0.07)
    .translate(width / 2, 1.05, 0)
    .rotateY(turn)
    .translate(x, 0, z)
    .toNonIndexed()
    .deleteAttribute('uv')
    .deleteAttribute('normal');
}

/** A chair, its back on the side it faces away from. */
function chair(x, z, back) {
  return fuse([
    [x - 0.24, x + 0.24, 0, 0.45, z - 0.24, z + 0.24],
    back > 0
      ? [x - 0.24, x + 0.24, 0, 0.9, z + 0.16, z + 0.24]
      : [x - 0.24, x + 0.24, 0, 0.9, z - 0.24, z - 0.16],
  ]);
}

export function buildHousePlan() {
  const [l, r, back, mid, front] = [-6.4, 6.4, -4.9, -0.5, 4.9];
  const walls = fuse(
    [
      wallX(l, -2.2, front),
      wallX(-0.6, r, front),
      wallX(l, r, back),
      wallZ(back, front, l),
      wallZ(back, front, r),
      wallZ(back, mid, -0.4),
      wallX(l, -3.4, mid),
      wallX(-2, 1.6, mid),
      wallX(3.2, r, mid),
      wallZ(2.1, front, 2.4),
      // Floor slab with the step to the front door.
      [-7, 7, -0.3, 0, -5.5, 5.5],
      [-2.6, -0.2, -0.3, -0.15, 5.5, 6.3],
    ],
    [
      windowX(-5.4, -3.4, front),
      windowX(3.6, 5.2, front),
      windowX(-4.6, -2.4, back),
      windowX(1.8, 4.2, back),
      windowZ(1, 3.2, l),
      windowZ(-3.7, -1.9, l),
      windowZ(-3.7, -1.9, r),
      windowZ(0.8, 2.4, r),
    ],
  );
  const steps = Array.from({ length: 8 }, (_, i) => [
    2.55 + i * 0.4,
    2.55 + (i + 1) * 0.4,
    0,
    0.3 * (i + 1),
    3.35,
    4.75,
  ]);
  const parts = [
    walls,
    fuse(steps),
    door(-2.05, front, 1.3, 1.25),
    door(-3.25, mid, 1.1, 1.2),
    door(1.75, mid, 1.3, 1.2),
    // Bedroom: bed with pillows, wardrobe.
    fuse([
      [-4.5, -2.5, 0, 0.5, -4.65, -2.3],
      [-4.5, -2.5, 0, 1, -4.75, -4.65],
      [-4.35, -3.6, 0.5, 0.65, -4.55, -4],
      [-3.4, -2.65, 0.5, 0.65, -4.55, -4],
    ]),
    fuse([[-1.2, -0.55, 0, 2.1, -4.75, -2.6]]),
    // Kitchen: counter along two walls, table with four chairs.
    fuse([
      [-0.25, 5, 0, 0.9, -4.75, -4.1],
      [5.55, 6.25, 0, 0.9, -4.75, -1.6],
      [5, 5.55, 0, 0.9, -4.75, -4.1],
    ]),
    fuse([
      [1.2, 3.4, 0.68, 0.78, -2.9, -1.8],
      [1.3, 1.4, 0, 0.68, -2.8, -2.7],
      [3.2, 3.3, 0, 0.68, -2.8, -2.7],
      [1.3, 1.4, 0, 0.68, -2, -1.9],
      [3.2, 3.3, 0, 0.68, -2, -1.9],
    ]),
    chair(1.8, -3.2, -1),
    chair(2.8, -3.2, -1),
    chair(1.8, -1.5, 1),
    chair(2.8, -1.5, 1),
    // Living room: corner sofa and a low table.
    fuse([
      [-6.2, -5.4, 0, 0.42, 0, 3.8],
      [-6.2, -5.95, 0, 0.85, 0, 3.8],
      [-5.4, -3.9, 0, 0.42, 0, 0.8],
      [-6.2, -3.9, 0, 0.85, -0.1, 0.12],
    ]),
    fuse([[-4.7, -3.7, 0, 0.38, 1.6, 3]]),
    fuse([[0.2, 1.8, 0, 0.5, -0.3, 0.1]]),
  ];
  const scale = 0.308 / 14;
  const geometry = mergeGeometries(parts);
  geometry.scale(scale, scale, scale);
  // Stands where the ground grid expects it.
  geometry.computeBoundingBox();
  geometry.translate(0, -0.038 - geometry.boundingBox.min.y, 0);
  geometry.computeVertexNormals();
  return geometry;
}
