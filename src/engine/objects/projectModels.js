import { ModelKit, palette } from './ModelKit.js';

// Every model is drawn in metres-like units with its front towards +z, and
// follows the drawings and site photos of the project it stands for.
const c = palette;
const RIGHT = Math.PI / 2;
const fine = { line: 0.28 };

/* ---------- shared pieces ---------- */

function plinth(kit, w, d, ground = c.grass, pattern = 'grass') {
  kit.box(w + 0.7, 0.7, d + 0.7, 0, -0.7, 0, { order: 0, color: c.wood });
  kit.box(w, 0.16, d, 0, 0, 0, { order: 0, color: ground, pattern });
}
/** Drawn on a wall: x along it, z out of it, standing on y = 0. */
function glazing(kit, w, h, { cols = 2, rows = 1, frame = c.white } = {}) {
  const look = { color: frame, ...fine };
  kit.box(w, h, 0.08, 0, 0, 0.02, { color: c.glass, line: 0 });
  for (const side of [-1, 1])
    kit.box(0.12, h, 0.2, (side * w) / 2, 0, 0.05, look);
  kit.box(w + 0.12, 0.12, 0.2, 0, h - 0.06, 0.05, look);
  kit.box(w + 0.3, 0.12, 0.3, 0, -0.08, 0.08, look);
  for (let i = 1; i < cols; i++)
    kit.box(0.07, h, 0.14, -w / 2 + (w * i) / cols, 0, 0.04, {
      color: frame,
      line: 0,
    });
  for (let i = 1; i < rows; i++)
    kit.box(w, 0.07, 0.14, 0, (h * i) / rows, 0.04, { color: frame, line: 0 });
}
function windowAt(kit, at, turn, w, h, options) {
  kit.place(at, turn, () => glazing(kit, w, h, options));
}
function doorAt(kit, at, turn, w, h, color = c.wood, frame = c.white) {
  kit.place(at, turn, () => {
    kit.box(w + 0.24, h + 0.12, 0.12, 0, 0, 0.02, { color: frame, ...fine });
    kit.box(w, h, 0.12, 0, 0, 0.07, { color, ...fine });
    kit.box(0.08, 0.26, 0.08, w * 0.34, h * 0.42, 0.15, {
      color: c.amber,
      line: 0,
    });
  });
}
function hipRoof(kit, w, rise, d, x, y, z, color = c.roof) {
  const order = 0.9;
  kit.box(w + 0.1, 0.24, d + 0.1, x, y, z, { color: c.white, order });
  kit.hip(w, rise, d, x, y + 0.24, z, { color, pattern: 'tile', order });
  const base = y + 0.26;
  const ridge = Math.max(w / 2 - d / 2, 0.2);
  const cap = { color, order: 0.95, line: 0.3 };
  kit.beam([x - ridge, base + rise, z], [x + ridge, base + rise, z], 0.24, cap);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      kit.beam(
        [x + (sx * w) / 2, base, z + (sz * d) / 2],
        [x + sx * ridge, base + rise, z],
        0.2,
        cap,
      );
}
function railing(kit, length, h, color, step = 0.4) {
  kit.box(length, 0.09, 0.09, 0, h - 0.09, 0, { color, ...fine });
  kit.box(length, 0.07, 0.07, 0, 0.1, 0, { color, line: 0 });
  const count = Math.round(length / step);
  for (let i = 0; i <= count; i++)
    kit.box(0.06, h, 0.06, -length / 2 + (length * i) / count, 0, 0, {
      color,
      line: 0,
    });
}
function tree(kit, x, z, size = 1) {
  const order = 0.86;
  kit.cylinder(0.13 * size, 1.5 * size, x, 0.1, z, {
    color: c.wood,
    sides: 7,
    line: 0,
    order: 0.8,
  });
  const spread = (x * 7 + z * 3) % 6;
  [
    [0, 2.25, 0.95],
    [0, 1.7, 0.7],
    [2.1, 1.75, 0.66],
    [4.2, 1.85, 0.68],
  ].forEach(([angle, y, r], i) => {
    const out = i ? 0.55 * size : 0;
    kit.blob(
      r * size,
      x + Math.cos(angle + spread) * out,
      y * size,
      z + Math.sin(angle + spread) * out,
      { color: i % 2 ? c.leaf : c.leafLight, order },
    );
  });
}
function shrubs(kit, from, to, count, size = 0.36) {
  for (let i = 0; i < count; i++) {
    const t = count > 1 ? i / (count - 1) : 0;
    kit.blob(
      size * (0.88 + ((i * 0.37) % 0.3)),
      from[0] + (to[0] - from[0]) * t,
      0.16 + size * 0.55,
      from[1] + (to[1] - from[1]) * t,
      { color: i % 2 ? c.leaf : c.leafLight, order: 0.85 },
    );
  }
}
function person(kit, x, z, color = c.blue, y = 0.16, head = c.amber) {
  const look = { line: 0, order: 0.98 };
  kit.cylinder(0.15, 0.62, x, y, z, { ...look, color: c.navy, sides: 8 });
  kit.cylinder(0.22, 0.62, x, y + 0.6, z, {
    ...look,
    color,
    top: 0.16,
    sides: 8,
  });
  kit.blob(0.17, x, y + 1.4, z, { ...look, color: c.sand });
  kit.cylinder(0.19, 0.12, x, y + 1.46, z, {
    ...look,
    color: head,
    top: 0.1,
    sides: 10,
  });
}
/** Car pointing along z. */
function car(kit, x, z, { color = c.white, turn = 0, y = 0.16 } = {}) {
  kit.place([x, y, z], turn, () => {
    const order = 0.96;
    kit.prism(
      [
        [-2, 0.3],
        [2, 0.3],
        [2, 0.85],
        [1.1, 0.98],
        [-1.9, 1],
        [-2, 0.8],
      ],
      1.7,
      0,
      0,
      0,
      { color, order },
    );
    kit.prism(
      [
        [-1.7, 1],
        [0.95, 0.98],
        [0.35, 1.55],
        [-1.45, 1.55],
      ],
      1.5,
      0,
      0,
      0,
      { color: c.glass, order, ...fine },
    );
    kit.box(1.75, 0.07, 1.5, -0.55, 1.55, 0, { color, order, ...fine });
    for (const px of [-1.25, 1.25])
      for (const pz of [-0.78, 0.78])
        kit.beam([px, 0.33, pz - 0.1], [px, 0.33, pz + 0.1], 0.6, {
          color: c.dark,
          order,
          line: 0,
        });
  });
}
function road(kit, w, z, d) {
  kit.box(w, 0.06, d, 0, 0.15, z, { color: c.asphalt, order: 0.05 });
  for (let x = -w / 2 + 1.2; x < w / 2 - 0.8; x += 2.6)
    kit.box(1.3, 0.02, 0.13, x, 0.21, z, {
      color: c.white,
      order: 0.1,
      line: 0,
    });
}
function wall(kit, x, z, w, d, h, color = c.white) {
  kit.box(w, h, d, x, 0.1, z, { color, order: 0.2 });
  kit.box(w + 0.14, 0.12, d + 0.14, x, h + 0.1, z, {
    color: c.stone,
    order: 0.25,
    ...fine,
  });
}

/* ---------- Gedung A Fakultas Hukum UGM ---------- */

function entrance(kit, w, d) {
  for (let i = 0; i < 4; i++)
    kit.box(
      w - 0.3,
      0.16,
      d + 1.2 - i * 0.4,
      0,
      0.12 + i * 0.16,
      0.6 - i * 0.2,
      {
        color: c.concrete,
        order: 0.3,
        ...fine,
      },
    );
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      kit.box(0.42, 2.6, 0.42, x * (w / 2 - 0.6), 0.7, z * (d / 2 - 0.5), {
        color: c.stone,
        order: 0.45,
      });
    }
  kit.box(w, 0.3, d, 0, 3.2, 0, { color: c.white, order: 0.6 });
  for (let i = 0; i <= 3; i++)
    kit.box(0.12, 0.14, d, -w / 2 + 0.06 + ((w - 0.12) * i) / 3, 3.5, 0, {
      color: c.concrete,
      order: 0.64,
      ...fine,
    });
  for (let i = 0; i <= 2; i++)
    kit.box(w, 0.14, 0.12, 0, 3.5, -d / 2 + 0.06 + ((d - 0.12) * i) / 2, {
      color: c.concrete,
      order: 0.64,
      ...fine,
    });
}

/** Seven floors: stone corner towers, ribbed glass front, red hipped roof. */
export function lawFaculty() {
  const kit = new ModelKit();
  plinth(kit, 30, 22);
  kit.box(27, 0.08, 5.4, 0, 0.14, 6, {
    color: c.concrete,
    pattern: 'paving',
    order: 0.04,
  });
  const F = 2.05;
  const base = 0.2;
  const H = F * 7;
  const rise = (y) => 0.1 + ((y - base) / H) * 0.72;
  for (let level = 0; level < 7; level++)
    kit.box(23, F, 8.2, 0, base + level * F, -2.8, {
      order: rise(base + level * F),
      line: level ? 0 : 0.6,
    });
  // Glass front behind the ribs
  for (let level = 0; level < 7; level++) {
    const y = base + level * F;
    const order = rise(y) + 0.03;
    kit.box(16.8, F, 0.12, 0, y, 1.36, { color: c.glass, order, line: 0 });
    kit.box(16.8, 0.46, 0.3, 0, y + F - 0.36, 1.46, {
      color: level < 2 ? c.stone : c.sand,
      order,
      ...fine,
    });
    kit.box(16.8, 0.07, 0.2, 0, y + 0.72, 1.44, {
      color: c.white,
      order,
      line: 0,
    });
    for (let i = 0; i < 8; i++)
      for (const dx of [-0.36, 0.36])
        kit.box(0.09, F, 0.24, -7.35 + i * 2.1 + dx, y, 1.46, {
          color: c.white,
          order,
          line: 0,
        });
  }
  for (let i = 0; i < 9; i++) {
    const x = -8.4 + i * 2.1;
    kit.box(0.5, H - 2 * F, 0.85, x, base + 2 * F, 1.7, {
      color: c.cream,
      order: 0.5,
      line: 0.45,
    });
    kit.box(0.72, 2 * F + 0.5, 1.35, x, base, 1.95, {
      color: c.stone,
      order: 0.3,
      line: 0.45,
    });
    kit.box(0.15, 0.17, 1.7, x, base + 6 * F, 2.7, {
      color: c.white,
      order: 0.8,
      ...fine,
    });
  }
  for (const z of [2.7, 3.45])
    kit.box(17.4, 0.17, 0.2, 0, base + 6 * F + 0.15, z, {
      color: c.white,
      order: 0.82,
      ...fine,
    });
  // Corner towers
  for (const side of [-1, 1]) {
    const x = side * 10.35;
    kit.box(3.7, H - 2 * F, 5, x, base + 2 * F, 0.9, {
      color: c.taupe,
      pattern: 'panel',
      order: 0.55,
    });
    kit.box(3.9, 2 * F, 5.2, x, base, 0.9, {
      color: c.stone,
      pattern: 'panel',
      order: 0.25,
    });
    kit.box(3.86, 0.2, 5.16, x, base + 2 * F, 0.9, {
      color: c.white,
      order: 0.5,
      ...fine,
    });
  }
  // East side: a tall window strip between two walls
  kit.box(0.14, H - 2 * F, 2.9, 11.52, base + 2 * F, -3.6, {
    color: c.glass,
    order: 0.6,
    line: 0,
  });
  for (let level = 2; level < 7; level++)
    kit.box(0.34, 0.4, 2.9, 11.58, base + level * F + F - 0.3, -3.6, {
      color: c.sand,
      order: rise(base + level * F) + 0.05,
      ...fine,
    });
  for (const z of [-5.05, -4.08, -3.12, -2.15])
    kit.box(0.6, H - 2 * F, 0.22, 11.7, base + 2 * F, z, {
      color: c.cream,
      order: 0.62,
      line: 0.4,
    });
  // West stair block with one window per floor, and the rear windows
  kit.box(2, H, 3.6, -12.1, base, -4.4, { order: 0.5 });
  for (let level = 0; level < 7; level++) {
    const y = base + level * F + 0.45;
    windowAt(kit, [-13.1, y, -4.4], -RIGHT, 1.7, 1.2, { cols: 3 });
    for (let i = 0; i < 7; i++)
      windowAt(kit, [-9 + i * 3, y, -6.9], Math.PI, 1.9, 1.15, { cols: 3 });
  }
  // Cornice, parapet, attic and roof
  const top = base + H;
  kit.box(25, 0.62, 10.9, 0, top, -1.75, { color: c.sand, order: 0.84 });
  kit.box(24.4, 0.34, 10.3, 0, top + 0.62, -1.75, {
    color: c.white,
    order: 0.85,
  });
  kit.box(20.4, 1.9, 6.6, 0, top + 0.96, -2.4, { order: 0.88 });
  hipRoof(kit, 21.6, 3.4, 7.8, 0, top + 2.86, -2.4);
  // Entrances and the round amphitheatre between them
  kit.place([5.4, 0, 4.6], 0, () => entrance(kit, 5, 3.6));
  kit.place([-10.2, 0, 5.2], 0, () => entrance(kit, 3.8, 3));
  kit.place([13.2, 0, -3.6], RIGHT, () => entrance(kit, 3.6, 2.2));
  for (let i = 0; i < 4; i++)
    kit.halfRing(
      1.7 + i * 0.55,
      2.25 + i * 0.55,
      0.16 + i * 0.17,
      -2.6,
      0.18,
      5.2,
      { color: i % 2 ? c.white : c.concrete, order: 0.3 + i * 0.04, line: 0.4 },
    );
  kit.cylinder(1.6, 0.16, -2.6, 0.16, 5.2, {
    color: c.grass,
    order: 0.3,
    sides: 32,
    ...fine,
  });
  shrubs(kit, [8.6, 6.8], [12.6, 6.8], 9);
  shrubs(kit, [-7.4, 8.9], [-13, 8.9], 11);
  for (const [x, z, s] of [
    [-13.4, 7, 1.2],
    [-13.6, 1.8, 1.35],
    [10.8, 8.8, 1.3],
    [13.4, 7.6, 1.1],
    [13.6, 2, 1.3],
    [-7, -9.4, 1.3],
    [2, -9.6, 1.4],
    [10, -9.4, 1.3],
  ])
    tree(kit, x, z, s);
  person(kit, 3.2, 8, c.white, 0.22, c.navy);
  person(kit, 1.9, 7.4, c.blue, 0.22, c.navy);
  person(kit, -6.6, 7.6, c.brick, 0.22, c.navy);
  car(kit, 7, 9.9, { color: c.white });
  car(kit, -3.4, 9.9, { color: c.blue });
  return kit;
}

/* ---------- Revitalisasi SD ---------- */

/** Two floors of classrooms behind an open gallery on blue columns. */
function classrooms(kit, bays) {
  const bay = 3.1;
  const length = bays * bay;
  const F = 2.75;
  for (let level = 0; level < 2; level++) {
    const y = 0.3 + level * F;
    const order = 0.12 + level * 0.3;
    kit.box(length, 0.22, 5.6, 0, y - 0.2, 0.2, { color: c.white, order });
    kit.box(length, F - 0.2, 3.7, 0, y, -0.75, {
      color: c.white,
      order: order + 0.05,
    });
    kit.box(length + 0.04, 0.72, 3.76, 0, y, -0.75, {
      color: c.pale,
      order: order + 0.08,
      line: 0,
    });
    for (let i = 0; i < bays; i++) {
      const x = -length / 2 + bay * (i + 0.5);
      doorAt(kit, [x - 0.95, y, 1.1], 0, 0.75, 1.75, c.blue);
      windowAt(kit, [x + 0.5, y + 0.8, 1.1], 0, 1.6, 1.05, {
        cols: 3,
        rows: 2,
        frame: c.blue,
      });
      windowAt(kit, [x, y + 0.9, -2.6], Math.PI, 2, 0.95, {
        cols: 4,
        frame: c.blue,
      });
    }
    for (let i = 0; i <= bays; i++)
      kit.box(
        0.28,
        F - 0.2,
        0.28,
        -length / 2 + 0.14 + i * (bay - 0.28 / bays),
        y,
        2.75,
        {
          color: c.blue,
          order: order + 0.12,
          line: 0.45,
        },
      );
  }
  kit.place([0, 0.3 + F, 2.75], 0, () => railing(kit, length, 0.95, c.blue));
  kit.box(length, 0.22, 5.7, 0, 0.1 + 2 * F, 0.2, {
    color: c.white,
    order: 0.8,
  });
  hipRoof(kit, length + 1.1, 1.9, 6.8, 0, 0.32 + 2 * F, 0.15);
}

export function primarySchool() {
  const kit = new ModelKit();
  plinth(kit, 30, 22);
  kit.box(17, 0.08, 13.5, 0, 0.14, 2.6, {
    color: c.concrete,
    pattern: 'paving',
    order: 0.04,
  });
  kit.place([0, 0, -7], 0, () => classrooms(kit, 6));
  kit.place([-11, 0, 2.2], RIGHT, () => classrooms(kit, 3));
  kit.place([11, 0, 2.2], -RIGHT, () => classrooms(kit, 3));
  // Playground court and flag
  const line = { color: c.white, order: 0.2, line: 0 };
  kit.box(8.4, 0.05, 5.4, 0, 0.2, 1.6, {
    color: c.blue,
    order: 0.15,
    ...fine,
  });
  for (const z of [-0.9, 4.1]) kit.box(8, 0.03, 0.1, 0, 0.25, z, line);
  for (const x of [-4, 0, 4]) kit.box(0.1, 0.03, 5, x, 0.25, 1.6, line);
  kit.cylinder(0.75, 0.32, 0, 0.2, 7.1, { color: c.white, sides: 24 });
  kit.cylinder(0.06, 6, 0, 0.5, 7.1, { color: c.concrete, sides: 8, line: 0 });
  kit.box(1.5, 0.48, 0.05, 0.78, 5.95, 7.1, { color: c.roof, ...fine });
  kit.box(1.5, 0.48, 0.05, 0.78, 5.47, 7.1, { color: c.white, ...fine });
  // Front wall, gate and name board
  for (const side of [-1, 1]) {
    wall(kit, side * 9.1, 10.4, 11.2, 0.3, 1.1);
    kit.box(0.6, 2.1, 0.6, side * 3.3, 0.1, 10.4, { color: c.blue });
    kit.place([side * 1.55, 0.16, 10.4], 0, () =>
      railing(kit, 2.8, 1.4, c.navy, 0.28),
    );
    shrubs(kit, [side * 4.6, 9.7], [side * 13.6, 9.7], 13, 0.32);
    tree(kit, side * 6.2, 7.6, 1.05);
    tree(kit, side * 6.2, -2.4, 0.85);
  }
  kit.box(7.2, 0.75, 0.3, 0, 2.2, 10.4, { color: c.white, order: 0.7 });
  kit.box(5.6, 0.14, 0.36, 0, 2.5, 10.4, { color: c.blue, line: 0 });
  // The part still being rebuilt: bricks and timber in the yard
  for (let i = 0; i < 3; i++)
    kit.box(1.6 - i * 0.3, 0.3, 0.9, 6.3, 0.2 + i * 0.3, 1.2, {
      color: c.brick,
      pattern: 'brick',
      ...fine,
    });
  for (let i = 0; i < 4; i++)
    kit.box(0.16, 0.14, 2.6, 5.7 + i * 0.3, 0.2, 3.4, {
      color: c.sand,
      ...fine,
    });
  person(kit, 5.2, 2.2, c.blue, 0.22, c.white);
  person(kit, 4.7, 5.6, c.sand, 0.22, c.white);
  for (const [x, z] of [
    [-2.2, 0.9],
    [-1.2, 2.6],
    [1.8, 1.2],
    [2.7, 2.9],
  ])
    person(kit, x, z, c.white, 0.25, c.roof);
  return kit;
}

/* ---------- Serpong Natura City ---------- */

/** Steep gable towards the street, as built on site. */
function gableHouse(kit, { floors = 1, scaffold = false }) {
  const eave = floors * 2.9 + 0.5;
  const peak = 3.3;
  const half = 2.7;
  const front = 3.5;
  const body = floors > 1 ? c.gray : c.pale;
  const profile = (hw, y0, y1, h) => [
    [-hw, y0],
    [hw, y0],
    [hw, y1],
    [0, y1 + h],
    [-hw, y1],
  ];
  kit.prism(profile(half, 0, eave, peak), 8.4, 0.9, 0.16, -0.7, {
    color: body,
    pattern: 'siding',
    order: 0.3,
  });
  kit.box(2.4, eave - 0.3, 7.2, -3, 0.16, -1.2, { color: c.gray, order: 0.25 });
  kit.box(2.6, 0.18, 7.4, -3, eave - 0.14, -1.2, {
    color: c.white,
    order: 0.5,
  });
  kit.fold(6.1, peak * 1.13, 9.3, 0.9, eave - 0.08, -0.6, {
    color: c.slate,
    pattern: 'tile',
    order: 0.85,
  });
  // Flat side wing: parapet, pebbled roof, water tank and air conditioner
  const wing = eave + 0.04;
  for (const x of [-4.2, -1.8])
    kit.box(0.2, 0.42, 7.4, x, wing, -1.2, { color: c.white, order: 0.55 });
  for (const z of [-4.8, 2.4])
    kit.box(2.6, 0.42, 0.2, -3, wing, z, { color: c.white, order: 0.55 });
  kit.box(2.2, 0.06, 7, -3, wing, -1.2, {
    color: c.stone,
    pattern: 'paving',
    order: 0.56,
    line: 0,
  });
  for (const dx of [-0.4, 0.4])
    for (const dz of [-0.4, 0.4])
      kit.box(0.1, 0.8, 0.1, -3 + dx, wing, -3.2 + dz, {
        color: c.dark,
        order: 0.7,
        line: 0,
      });
  kit.cylinder(0.62, 1.15, -3, wing + 0.8, -3.2, {
    color: c.amber,
    order: 0.75,
    line: 0.4,
  });
  kit.cylinder(0.64, 0.22, -3, wing + 1.95, -3.2, {
    color: c.amber,
    top: 0.2,
    order: 0.78,
    line: 0.4,
  });
  kit.box(1, 0.6, 0.6, -3, wing + 0.06, 0.6, { color: c.white, order: 0.7 });
  // White frame, gable window and the feature wall
  const slope = peak / half;
  const y1 = eave - 0.35;
  kit.prism(
    [
      [-1.9, y1],
      [-0.1, y1],
      [-0.1, eave + peak - 0.1 * slope - 0.55],
      [-1.9, eave + peak - 1.9 * slope - 0.55],
    ],
    0.12,
    0.9,
    0.16,
    front + 0.02,
    { color: c.glass, order: 0.6 },
  );
  kit.box(0.09, 2.2, 0.2, -0.1, y1 + 0.2, front, { color: c.white, line: 0 });
  kit.prism(
    [
      [0.1, y1],
      [2.2, y1],
      [2.2, eave + peak - 2.2 * slope - 0.5],
      [0.1, eave + peak - 0.1 * slope - 0.5],
    ],
    0.12,
    0.9,
    0.16,
    front + 0.03,
    {
      color: floors > 1 ? c.brick : c.sand,
      pattern: floors > 1 ? 'brick' : 'siding',
      order: 0.6,
    },
  );
  kit.box(5.8, 0.24, 1.5, 0.9, y1 - 0.12, front + 0.6, {
    color: c.white,
    order: 0.55,
  });
  kit.box(0.26, y1, 0.9, -1.8, 0.16, front + 0.5, {
    color: c.white,
    order: 0.4,
  });
  if (floors > 1) {
    windowAt(kit, [-0.2, 3.5, front], 0, 2.1, 1.7, { cols: 3, frame: c.dark });
    windowAt(kit, [2.3, 3.5, front], 0, 1.3, 1.7, { cols: 2, frame: c.dark });
    kit.box(5.4, 0.22, 1.3, 0.9, 2.95, front + 0.55, { color: c.white });
    kit.place([0.9, 3.17, front + 1.1], 0, () =>
      railing(kit, 5.2, 0.8, c.dark, 0.35),
    );
  }
  doorAt(kit, [-0.6, 0.2, front], 0, 0.95, 2.1, c.wood);
  windowAt(kit, [1.75, 0.55, front], 0, 2.2, 1.7, { cols: 3, frame: c.dark });
  windowAt(kit, [-3, 1.1, 2.4], 0, 1.1, 1.3, { cols: 2, frame: c.dark });
  for (let level = 0; level < floors; level++)
    for (const z of [-3.4, -0.8, 1.6])
      windowAt(kit, [0.9 + half, 1 + level * 2.9, z], RIGHT, 1.2, 1.3, {
        cols: 2,
        frame: c.dark,
      });
  // Garden, path and parking
  kit.box(2.7, 0.08, 4, 2.2, 0.14, 5.6, {
    color: c.concrete,
    pattern: 'paving',
    order: 0.08,
  });
  for (let i = 0; i < 4; i++)
    kit.box(1.1, 0.08, 0.6, -0.7, 0.14, 4.7 + i * 0.85, {
      color: c.white,
      order: 0.1,
      ...fine,
    });
  shrubs(kit, [-4.1, 3.2], [-2.2, 3.2], 5, 0.34);
  tree(kit, -3.1, 5.6, 0.95);
  if (!scaffold) return;
  const pole = { color: c.sand, order: 0.95, ...fine };
  for (const z of [-4.2, -1.9, 0.4, 2.7])
    for (const x of [4.3, 5]) kit.beam([x, 0.2, z], [x, 8.6, z], 0.1, pole);
  for (const y of [2.2, 4.3, 6.4]) {
    for (const x of [4.3, 5]) kit.beam([x, y, -4.6], [x, y, 3.1], 0.09, pole);
    kit.box(0.8, 0.08, 7.4, 4.65, y + 0.06, -0.75, pole);
  }
  person(kit, 4.65, -1, c.amber, 4.45, c.white);
}

export function serpongHouses() {
  const kit = new ModelKit();
  plinth(kit, 30, 22);
  road(kit, 30, 9, 3.2);
  kit.box(30, 0.12, 0.9, 0, 0.12, 6.9, {
    color: c.concrete,
    pattern: 'paving',
    order: 0.06,
  });
  kit.place([-9.7, 0, -2], 0, () => gableHouse(kit, { floors: 1 }));
  kit.place([0, 0, -2], 0, () => gableHouse(kit, { floors: 2 }));
  kit.place([9.6, 0, -2], 0, () =>
    gableHouse(kit, { floors: 2, scaffold: true }),
  );
  for (const x of [-4.95, 4.75]) wall(kit, x, -2.6, 0.2, 13, 1.5);
  wall(kit, 0, -10.6, 29.6, 0.2, 1.7);
  car(kit, -7.4, 3.7, { color: c.blue, turn: -RIGHT });
  car(kit, 2.2, 3.7, { color: c.white, turn: -RIGHT });
  car(kit, -3, 9.7, { color: c.brick });
  kit.cylinder(1.3, 1, 12.6, 0.16, 4.3, { color: c.earth, top: 0.1, line: 0 });
  person(kit, 10.2, 4.6, c.amber, 0.16, c.white);
  person(kit, 11.1, 5.2, c.blue, 0.16, c.white);
  for (const x of [-12.6, -5, 5, 13.4]) tree(kit, x, -8.8, 1.2);
  return kit;
}

/* ---------- Tol Solo–Yogya–NYIA ---------- */

function pier(kit, x, height) {
  kit.box(4, 0.7, 6, x, 0.1, 0, { color: c.concrete, order: 0.15 });
  kit.place([x, 0.8, 0], RIGHT, () => {
    const order = 0.3;
    kit.prism(
      [
        [-1.5, 0],
        [1.5, 0],
        [1.5, height - 2],
        [4.7, height - 0.9],
        [4.7, height],
        [-4.7, height],
        [-4.7, height - 0.9],
        [-1.5, height - 2],
      ],
      1.7,
      0,
      0,
      0,
      { color: c.concrete, order },
    );
  });
}
function excavator(kit) {
  const order = 0.95;
  for (const z of [-0.95, 0.95]) {
    kit.prism(
      [
        [-1.5, 0.2],
        [-1.2, 0],
        [1.2, 0],
        [1.5, 0.2],
        [1.5, 0.5],
        [1.2, 0.75],
        [-1.2, 0.75],
        [-1.5, 0.5],
      ],
      0.55,
      0,
      0,
      z,
      { color: c.dark, order },
    );
  }
  kit.box(2.5, 0.9, 2, -0.1, 0.85, 0, { color: c.amber, order });
  kit.box(0.8, 1, 2, -1.4, 0.95, 0, { color: c.dark, order });
  kit.box(1.1, 1.3, 0.95, 0.5, 1.7, 0.5, { color: c.glass, order });
  kit.box(1.2, 0.12, 1.05, 0.5, 3, 0.5, { color: c.amber, order });
  kit.beam([0.9, 1.4, -0.4], [3, 4.1, -0.4], 0.42, { color: c.amber, order });
  kit.beam([3, 4.1, -0.4], [4.5, 2, -0.4], 0.34, { color: c.amber, order });
  kit.beam([1.2, 1.7, -0.4], [2.5, 3, -0.4], 0.16, { color: c.dark, order });
  kit.prism(
    [
      [-0.5, 0.9],
      [0.4, 0.9],
      [0.5, 0.2],
      [0, 0],
      [-0.5, 0.3],
    ],
    0.95,
    4.45,
    1.1,
    -0.4,
    { color: c.dark, order },
  );
}

/** Finished deck on the left, bare girders, then a pier still in rebar. */
export function tollRoad() {
  const kit = new ModelKit();
  plinth(kit, 30, 22, c.earth);
  kit.box(30, 0.08, 4.4, 0, 0.13, -8.7, {
    color: c.grass,
    pattern: 'grass',
    order: 0.03,
  });
  kit.box(15, 0.08, 4.2, -7.5, 0.13, 8.8, {
    color: c.grass,
    pattern: 'grass',
    order: 0.03,
  });
  const height = 5;
  const deck = 0.8 + height;
  for (const x of [-12, -3.6, 4.8]) pier(kit, x, height);
  for (let i = 0; i < 5; i++) {
    const z = -3.8 + i * 1.9;
    kit.place([-2.2, deck, z], RIGHT, () =>
      kit.prism(
        [
          [-0.42, 0],
          [0.42, 0],
          [0.42, 0.18],
          [0.13, 0.36],
          [0.13, 0.86],
          [0.5, 1],
          [0.5, 1.12],
          [-0.5, 1.12],
          [-0.5, 1],
          [-0.13, 0.86],
          [-0.13, 0.36],
          [-0.42, 0.18],
        ],
        i % 2 ? 15.2 : 15.8,
        0,
        0,
        0,
        { color: c.concrete, order: 0.5 + i * 0.03, line: 0.45 },
      ),
    );
    kit.box(4.8, 1.1, 0.4, -12.4, deck, z, { color: c.concrete, ...fine });
  }
  const slab = deck + 1.12;
  kit.box(15.6, 0.3, 10.2, -7.1, slab, 0, { color: c.concrete, order: 0.7 });
  kit.box(15.6, 0.06, 9.4, -7.1, slab + 0.3, 0, {
    color: c.asphalt,
    order: 0.76,
    line: 0,
  });
  for (const z of [-4.95, 0, 4.95])
    kit.place([-7.1, slab + 0.3, z], RIGHT, () =>
      kit.prism(
        [
          [-0.24, 0],
          [0.24, 0],
          [0.1, 0.35],
          [0.08, 0.85],
          [-0.08, 0.85],
          [-0.1, 0.35],
        ],
        15.6,
        0,
        0,
        0,
        { color: c.white, order: 0.8, line: 0.45 },
      ),
    );
  for (let i = 0; i < 6; i++)
    for (const z of [-2.4, 2.4])
      kit.box(1.4, 0.03, 0.15, -13.8 + i * 2.6, slab + 0.36, z, {
        color: c.white,
        order: 0.84,
        line: 0,
      });
  for (const x of [-12.8, -7.2, -1.6]) {
    const lamp = { color: c.navy, order: 0.9, ...fine };
    kit.beam([x, slab + 1, 0], [x, slab + 5, 0], 0.13, lamp);
    for (const side of [-1, 1]) {
      kit.beam([x, slab + 5, 0], [x, slab + 5.3, side * 1.5], 0.1, lamp);
      kit.box(0.24, 0.1, 0.7, x, slab + 5.25, side * 1.6, {
        ...lamp,
        color: c.amber,
      });
    }
  }
  car(kit, -10.6, 1.3, { color: c.white, y: slab + 0.36 });
  car(kit, -4.8, 3.6, { color: c.brick, y: slab + 0.36 });
  car(kit, -7.6, -3.4, { color: c.blue, turn: Math.PI, y: slab + 0.36 });
  // Slab reinforcement over the bare girders
  const steel = { color: c.brick, order: 0.88, line: 0 };
  for (let i = 0; i < 12; i++)
    kit.beam(
      [0.8, slab + 0.12, -4.7 + i * 0.85],
      [2.9, slab + 0.12, -4.7 + i * 0.85],
      0.07,
      steel,
    );
  for (const x of [1.3, 1.9, 2.5])
    kit.beam([x, slab + 0.18, -4.9], [x, slab + 0.18, 4.9], 0.07, steel);
  // Next pier: footing in its pit, rebar cage and timber formwork
  const cx = 11.6;
  kit.box(5.4, 0.05, 8, cx, 0.16, 0, { color: c.tile, order: 0.1 });
  kit.box(4, 0.6, 6, cx, 0.16, 0, { color: c.concrete, order: 0.2 });
  for (let i = 0; i < 9; i++)
    for (const side of [-1, 1])
      kit.beam(
        [cx + side * 0.75, 0.7, -1.4 + i * 0.35],
        [cx + side * 0.75, 5.8 + (i % 2) * 0.5, -1.4 + i * 0.35],
        0.09,
        { ...steel, order: 0.6 },
      );
  for (let i = 0; i < 9; i++) {
    const y = 2.3 + i * 0.42;
    for (const side of [-1, 1]) {
      kit.box(0.07, 0.07, 2.95, cx + side * 0.75, y, 0, steel);
      kit.box(1.55, 0.07, 0.07, cx, y, side * 1.42, steel);
    }
  }
  kit.box(1.95, 1.5, 3.2, cx, 0.76, 0, {
    color: c.sand,
    pattern: 'siding',
    order: 0.75,
  });
  kit.place([6.6, 0.16, 7.8], 0.12, () => excavator(kit), 1.15);
  kit.cylinder(1.7, 1.3, 13, 0.14, 7.6, { color: c.tile, top: 0.2, line: 0 });
  for (let i = 0; i < 8; i++)
    kit.prism(
      [
        [-0.32, 0],
        [0.32, 0],
        [0.12, 0.7],
        [-0.12, 0.7],
      ],
      1.2,
      1.4,
      0.16,
      -6 + i * 2 - (i > 2 && i < 6 ? 50 : 0),
      { color: i % 2 ? c.white : c.roof, order: 0.9, line: 0.4 },
    );
  person(kit, 9, 4.6, c.leafLight, 0.16, c.white);
  person(kit, 14.1, 3.2, c.roof, 0.16, c.amber);
  person(kit, 9.2, -2.6, c.leafLight, 0.16, c.white);
  for (const [x, z] of [
    [-13, 8.8],
    [-9.4, 9.4],
    [-5.8, 8.6],
    [-11, -9],
    [-4, -9.4],
    [3, -9],
    [10, -9.2],
  ])
    tree(kit, x, z, 1.25);
  return kit;
}

/* ---------- The four smaller models: all on a 22 by 17 base ---------- */

/** Client's house: tiled gable, rendered box in front, louvred carport. */
export function clientHouse() {
  const kit = new ModelKit();
  plinth(kit, 22, 17);
  road(kit, 22, 6.4, 3);
  kit.box(22, 0.12, 0.8, 0, 0.12, 4.5, {
    color: c.concrete,
    pattern: 'paving',
    order: 0.06,
  });
  kit.place(
    [0, 0.1, -2.4],
    0,
    () => {
      kit.box(12, 0.06, 9, 0, 0, 0, {
        color: c.concrete,
        pattern: 'paving',
        order: 0.06,
      });
      for (const x of [-6, 6])
        kit.box(0.22, 3.3, 9, x, 0, 0, { color: c.white, order: 0.2 });
      kit.box(12, 3.3, 0.22, 0, 0, -4.5, { color: c.white, order: 0.2 });
      kit.box(9, 3.2, 5.6, 1.4, 0, -1.6, { color: c.white, order: 0.25 });
      // Roof between two raised gable walls
      kit.place([1.4, 3.15, -1.6], RIGHT, () => {
        kit.fold(7, 3.3, 8.6, 0, 0.1, 0, {
          color: c.tile,
          pattern: 'tile',
          order: 0.85,
        });
        for (const side of [-1, 1])
          kit.prism(
            [
              [-3.6, -0.1],
              [3.6, -0.1],
              [3.6, 0.2],
              [0, 3.75],
              [-3.6, 0.2],
            ],
            0.24,
            0,
            0,
            side * 4.4,
            { color: c.white, order: 0.75 },
          );
      });
      // Rendered box with its window, canopy and lamps
      kit.box(4.4, 3.9, 3.2, -0.9, 0, 2.3, { color: c.sand, order: 0.4 });
      kit.box(4.56, 0.14, 3.36, -0.9, 3.9, 2.3, { color: c.dark, order: 0.6 });
      kit.box(4.44, 0.06, 3.24, -0.9, 3.1, 2.3, { color: c.tile, line: 0 });
      windowAt(kit, [0.25, 1, 3.9], 0, 1.8, 1.4, { cols: 4, frame: c.dark });
      kit.box(2.1, 0.12, 0.6, 0.25, 2.5, 4.1, { color: c.white });
      for (const x of [-2.5, -2.2])
        kit.box(0.16, 0.16, 0.14, x, 3.4, 3.95, { color: c.white, line: 0 });
      for (let i = 0; i < 9; i++)
        kit.box(0.08, 0.9, 0.12, -2.9 + i * 0.22, 0, 3.96, {
          color: c.dark,
          line: 0,
        });
      // Walled garden with the lattice screen
      kit.box(2.7, 0.25, 0.8, -4.6, 2.5, 3.8, { color: c.gray });
      kit.box(2.7, 1, 0.22, -4.6, 0, 4.1, { color: c.gray });
      for (let i = 0; i < 8; i++)
        kit.box(0.09, 1.5, 0.12, -5.6 + i * 0.27, 1, 4, {
          color: c.dark,
          line: 0,
        });
      for (let i = 0; i < 5; i++)
        kit.box(2, 0.08, 0.12, -4.65, 1.1 + i * 0.3, 4.02, {
          color: c.dark,
          line: 0,
        });
      kit.box(2.6, 0.08, 6.6, -4.6, 0.05, 0, { color: c.grass, ...fine });
      tree(kit, -4.6, 1.6, 1.15);
      shrubs(kit, [-5.3, -3], [-4, -3], 4, 0.34);
      // Carport
      for (const z of [1.4, 4])
        kit.box(4.5, 0.2, 0.18, 3.65, 2.75, z, { color: c.dark });
      for (let i = 0; i < 13; i++)
        kit.box(0.12, 0.12, 2.8, 1.5 + i * 0.36, 2.93, 2.7, {
          color: c.dark,
          ...fine,
        });
      kit.box(0.2, 2.8, 0.2, 5.7, 0, 4, { color: c.dark });
      doorAt(kit, [2.1, 0, 1.22], 0, 0.95, 2.1, c.wood);
      windowAt(kit, [4.1, 0.6, 1.22], 0, 1.9, 1.5, { cols: 3, frame: c.dark });
      car(kit, 4.3, 2.6, { color: c.white, turn: -RIGHT, y: 0.05 });
      // Sliding gate, half open
      for (let i = 0; i < 4; i++)
        kit.box(0.95, 1.2, 0.1, -0.5 + i * 0.97, 0.05, 4.6, {
          color: c.dark,
          order: 0.8,
        });
    },
    1.18,
  );
  for (const side of [-1, 1]) wall(kit, side * 9.1, 2.9, 3.6, 0.2, 1.6);
  tree(kit, -9.4, 0, 1.3);
  tree(kit, 9.4, -4.4, 1.4);
  tree(kit, 9.2, 0.4, 1.1);
  person(kit, -3.6, 4.5, c.blue, 0.24, c.navy);
  return kit;
}

/** Two storeys, crossing hipped roofs, balcony and a flat side wing. */
export function twoStoreyHouse() {
  const kit = new ModelKit();
  plinth(kit, 22, 17);
  road(kit, 22, 7.2, 2.4);
  kit.box(9, 0.08, 4.6, 3, 0.14, 3.6, {
    color: c.concrete,
    pattern: 'paving',
    order: 0.06,
  });
  const F = 3.1;
  kit.place([-0.4, 0.16, -1.8], 0, () => {
    for (let level = 0; level < 2; level++) {
      const y = level * F;
      const order = 0.15 + level * 0.3;
      kit.box(5, F, 8, -2.4, y, -0.2, { order });
      kit.box(4.4, F, 6, 2.1, y, -1.2, { order });
      kit.box(2.2, F - level * 0.3, 5, 5.2, y, -1.4, { color: c.sand, order });
      kit.box(5.16, 0.16, 8.16, -2.4, y + F - 0.1, -0.2, {
        color: c.white,
        order: order + 0.1,
        ...fine,
      });
      windowAt(kit, [-2.4, y + 0.85, 3.8], 0, 2.6, 1.5, { cols: 4 });
      for (const z of [-2.6, 0.6])
        windowAt(kit, [-4.9, y + 0.95, z], -RIGHT, 1.5, 1.35, { cols: 2 });
      for (const z of [-2.8, -0.4])
        windowAt(kit, [6.3, y + 0.95, z], RIGHT, 1.2, 1.3, { cols: 2 });
      for (const x of [-2.6, 2])
        windowAt(kit, [x, y + 0.95, -4.24], Math.PI, 1.8, 1.3, { cols: 3 });
    }
    kit.box(2.4, 0.18, 5.2, 5.2, 2 * F - 0.3, -1.4, { color: c.white });
    // Balcony over the terrace
    kit.box(4.6, 0.24, 2.4, 2.2, F - 0.14, 2.9, { color: c.white, order: 0.4 });
    for (const x of [0.3, 4.2])
      kit.box(0.34, F - 0.1, 0.34, x, 0, 3.8, { color: c.white, order: 0.3 });
    kit.place([2.25, F + 0.1, 4], 0, () =>
      railing(kit, 4.3, 0.95, c.dark, 0.3),
    );
    kit.place([4.4, F + 0.1, 2.9], RIGHT, () =>
      railing(kit, 2.2, 0.95, c.dark, 0.3),
    );
    doorAt(kit, [1.2, F + 0.1, 1.8], 0, 0.95, 2.1);
    windowAt(kit, [3, F + 0.7, 1.8], 0, 1.4, 1.5, { cols: 2 });
    doorAt(kit, [1.1, 0, 1.8], 0, 1, 2.15);
    windowAt(kit, [3, 0.6, 1.8], 0, 1.5, 1.6, { cols: 3 });
    doorAt(kit, [5.2, 0, 1.1], 0, 0.9, 2.05, c.navy);
    hipRoof(kit, 10.4, 2.7, 7.4, -0.3, 2 * F, -1.2);
    kit.place([-2.4, 0, 0.2], RIGHT, () =>
      hipRoof(kit, 9, 2.4, 6, 0, 2 * F + 0.02, 0),
    );
  });
  for (const side of [-1, 1]) wall(kit, side * 8.6, -1.2, 0.24, 13.6, 1.8);
  wall(kit, 0, -7.9, 17.4, 0.24, 1.8);
  wall(kit, -4.6, 5.5, 8, 0.24, 1.1);
  kit.place([3.6, 0.16, 5.5], 0, () => railing(kit, 5, 1.2, c.navy, 0.3));
  car(kit, 5.8, 2.6, { color: c.blue, turn: -RIGHT, y: 0.22 });
  shrubs(kit, [-7.6, 4.7], [-1.6, 4.7], 11, 0.36);
  tree(kit, -7, 1.2, 1.1);
  tree(kit, -7.2, -5.4, 1.3);
  tree(kit, 9.9, 4.6, 1.1);
  tree(kit, -9.9, 4.4, 1);
  person(kit, 1.6, 4.3, c.brick, 0.22, c.navy);
  return kit;
}

/** Concrete U-shaped frame beside a steel portal frame. */
export function concreteAndSteel() {
  const kit = new ModelKit();
  plinth(kit, 22, 17, c.concrete, 'paving');
  // Concrete: a grid of rooms with a gap in the middle of the front
  const bay = [2.8, 3.7];
  const from = [-9.8, -6.4];
  const used = (i, j) =>
    i >= 0 && i < 4 && j >= 0 && j < 3 && !(j === 2 && (i === 1 || i === 2));
  for (let level = 0; level < 2; level++) {
    const y = 0.16 + level * 3;
    const order = 0.1 + level * 0.34;
    for (let i = 0; i <= 4; i++)
      for (let j = 0; j <= 3; j++) {
        const x = from[0] + i * bay[0];
        const z = from[1] + j * bay[1];
        const [a, b, d, e] = [
          used(i, j),
          used(i - 1, j),
          used(i, j - 1),
          used(i - 1, j - 1),
        ];
        if (a || b || d || e)
          kit.box(0.42, 2.7, 0.42, x, y, z, { color: c.white, order });
        if (a || d)
          kit.box(bay[0], 0.42, 0.3, x + bay[0] / 2, y + 2.55, z, {
            color: c.blue,
            order: order + 0.12,
            line: 0.45,
          });
        if (a || b)
          kit.box(0.3, 0.42, bay[1], x, y + 2.55, z + bay[1] / 2, {
            color: c.blue,
            order: order + 0.12,
            line: 0.45,
          });
        if (a)
          kit.box(
            bay[0] - 0.3,
            0.16,
            bay[1] - 0.3,
            x + bay[0] / 2,
            y + 2.84,
            z + bay[1] / 2,
            { color: level ? c.pale : c.roof, order: order + 0.2, line: 0.4 },
          );
        if (level && (a || b || d || e))
          for (const dx of [-0.1, 0.1])
            for (const dz of [-0.1, 0.1])
              kit.beam(
                [x + dx, y + 2.9, z + dz],
                [x + dx, y + 3.8, z + dz],
                0.06,
                { color: c.brick, order: 0.95, line: 0 },
              );
      }
  }
  // Steel: trussed portals with purlins and bracing
  const steel = { color: c.roof, line: 0.4 };
  const thin = { color: c.navy, ...fine };
  const [left, right, eave, peak] = [3.6, 9.8, 5, 6.7];
  const mid = (left + right) / 2;
  const frames = [-6.2, -2.6, 1, 4.6];
  for (const z of frames) {
    for (const x of [left, right]) {
      kit.box(0.9, 0.24, 0.9, x, 0.14, z, { color: c.white, order: 0.1 });
      kit.beam([x, 0.3, z], [x, eave, z], 0.32, { ...steel, order: 0.4 });
      kit.beam([x, eave, z], [mid, peak, z], 0.24, { ...steel, order: 0.6 });
    }
    kit.beam([left, eave - 0.1, z], [right, eave - 0.1, z], 0.2, steel);
    for (let i = 1; i < 6; i++) {
      const at = (k) => {
        const x = left + ((right - left) * k) / 6;
        return [x, peak - (Math.abs(x - mid) / (mid - left)) * (peak - eave)];
      };
      const [x, y] = at(i);
      kit.beam([x, eave, z], [x, y, z], 0.1, thin);
      const next = at(i < 3 ? i + 1 : i - 1);
      if (i !== 3) kit.beam([x, eave, z], [next[0], next[1], z], 0.09, thin);
    }
  }
  for (let i = 0; i <= 3; i++)
    for (const side of [-1, 1]) {
      const t = i / 3;
      const x = mid + side * (mid - left) * (1 - t);
      const y = eave + 0.2 + (peak - eave) * t;
      kit.beam([x, y, -6.6], [x, y, 5], 0.12, { ...thin, color: c.blue });
    }
  for (const x of [left, right])
    for (const z of [frames[0], frames[2]]) {
      kit.beam([x, 0.5, z], [x, eave, z + 3.6], 0.09, thin);
      kit.beam([x, eave, z], [x, 0.5, z + 3.6], 0.09, thin);
    }
  person(kit, -4.4, 3.4, c.amber, 0.16, c.white);
  person(kit, 2.4, 6.2, c.blue, 0.16, c.white);
  person(kit, 6.6, 6.4, c.leafLight, 0.16, c.amber);
  return kit;
}

/** Clean production room seen with its roof off. */
export function factory() {
  const kit = new ModelKit();
  plinth(kit, 22, 17, c.white, 'paving');
  // Lower wall, glass partition and frame along two sides
  const partition = (length) => {
    kit.box(length, 1.3, 0.24, 0, 0.1, 0, { color: c.white, order: 0.15 });
    kit.box(length, 2.7, 0.08, 0, 1.4, 0, {
      color: c.pale,
      order: 0.3,
      line: 0,
    });
    for (let i = 0; i <= Math.round(length / 2.2); i++)
      kit.box(
        0.18,
        2.9,
        0.26,
        -length / 2 + 0.09 + (i * (length - 0.18)) / Math.round(length / 2.2),
        1.35,
        0,
        { color: c.stone, order: 0.32, ...fine },
      );
    for (const y of [2.9, 4.1])
      kit.box(length, 0.18, 0.28, 0, y, 0, { color: c.stone, order: 0.36 });
  };
  kit.place([0, 0, -8], 0, () => partition(21));
  kit.place([-10.4, 0, 0], RIGHT, () => partition(16));
  // Tanks with legs, domes and a shared pipe
  for (let i = 0; i < 4; i++) {
    const x = -7.6 + i * 3.5;
    const order = 0.35 + i * 0.05;
    for (const dx of [-0.8, 0.8])
      for (const dz of [-0.8, 0.8])
        kit.box(0.15, 1, 0.15, x + dx, 0.12, -5.4 + dz, {
          color: c.stone,
          order,
          line: 0,
        });
    kit.cylinder(0.35, 0.6, x, 0.75, -5.4, { color: c.stone, order, top: 1.2 });
    kit.cylinder(1.25, 2.4, x, 1.3, -5.4, {
      color: c.white,
      order,
      sides: 24,
    });
    for (const y of [1.7, 3.2])
      kit.cylinder(1.3, 0.12, x, y, -5.4, {
        color: c.blue,
        order: order + 0.1,
        sides: 24,
        line: 0,
      });
    kit.cylinder(1.25, 0.6, x, 3.7, -5.4, {
      color: c.pale,
      order: order + 0.12,
      top: 0.4,
      sides: 24,
    });
    kit.beam([x, 4.2, -5.4], [x, 5, -5.4], 0.18, { color: c.blue, ...fine });
  }
  kit.beam([-7.7, 5, -5.4], [6.6, 5, -5.4], 0.18, { color: c.blue, ...fine });
  kit.beam([6.6, 5, -5.4], [6.6, 0.2, -5.4], 0.18, { color: c.blue, ...fine });
  // Two filling lines
  for (const z of [-0.8, 4]) {
    kit.box(15, 0.2, 1.3, 0.6, 1.1, z, { color: c.dark, order: 0.4 });
    for (const side of [-0.7, 0.7])
      kit.box(15, 0.32, 0.08, 0.6, 1.04, z + side, {
        color: c.stone,
        order: 0.45,
        ...fine,
      });
    for (let i = 0; i < 7; i++)
      kit.box(0.14, 1, 1.2, -6.4 + i * 2.33, 0.12, z, {
        color: c.stone,
        order: 0.35,
        ...fine,
      });
    for (let i = 0; i < 18; i++)
      kit.cylinder(0.17, 0.5, -6.4 + i * 0.82, 1.3, z, {
        color: i % 3 ? c.white : c.roof,
        top: 0.12,
        sides: 8,
        order: 0.7 + i * 0.012,
        line: 0,
      });
    const x = z > 0 ? 2.8 : -2.4;
    kit.box(2.6, 1.3, 2.1, x, 0.12, z, { color: c.white, order: 0.6 });
    kit.box(2.6, 1.3, 2.1, x, 1.9, z, { color: c.glass, order: 0.68 });
    kit.box(2.8, 0.5, 2.3, x, 3.2, z, { color: c.white, order: 0.72 });
    kit.box(0.7, 0.5, 0.12, x + 0.7, 2.3, z + 1.12, {
      color: c.amber,
      ...fine,
    });
  }
  for (let i = 0; i < 6; i++)
    kit.box(
      1.1,
      0.8,
      1,
      8.7,
      0.16 + (i % 2) * 0.8,
      2 + Math.floor(i / 2) * 1.1,
      {
        color: c.sand,
        line: 0.45,
      },
    );
  for (const [x, z] of [
    [-4.6, 1],
    [1, 1.1],
    [-1.4, 6],
    [5.4, 5.8],
    [8.4, -1.4],
  ])
    person(kit, x, z, c.pale, 0.16, c.white);
  return kit;
}
