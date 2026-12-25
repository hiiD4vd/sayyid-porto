import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Path,
  Shape,
  SphereGeometry,
} from 'three';

// Every tint is a pair: the lit colour and the colour it takes in shadow.
export const tints = {
  cream: [0xd3cbbb, 0x0a49b8],
  paper: [0xe9e1d0, 0x2f63bd],
  blue: [0x1f5fd0, 0x0d3a94],
  navy: [0x223a66, 0x14264a],
  ink: [0x2a56a8, 0x12357c],
};
// Printed details: no outline of their own.
const flat = { hull: false, crease: false };

const extrude = (shape, depth, bevel = 0, curveSegments = 24) => {
  const geometry = new ExtrudeGeometry(shape, {
    depth: depth - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelOffset: -bevel,
    bevelSegments: 3,
    curveSegments,
  });
  return geometry.translate(0, 0, bevel - depth / 2);
};
const roundedShape = (w, h, r) => {
  const [a, b] = [w / 2, h / 2];
  const shape = new Shape();
  shape.moveTo(-a + r, -b);
  shape.lineTo(a - r, -b);
  shape.absarc(a - r, -b + r, r, -Math.PI / 2, 0);
  shape.lineTo(a, b - r);
  shape.absarc(a - r, b - r, r, 0, Math.PI / 2);
  shape.lineTo(-a + r, b);
  shape.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI);
  shape.lineTo(-a, -b + r);
  shape.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5);
  return shape;
};
const disc = (radius, depth) =>
  new CylinderGeometry(radius, radius, depth, 48).rotateX(Math.PI / 2);

/** Collects the parts of one model; x is right, y up, z to the viewer. */
class Parts {
  list = [];

  add(geometry, tint, options = {}) {
    this.list.push({ geometry, tint: tints[tint], ...options });
    return this;
  }
  box(w, h, d, x, y, z, tint, options) {
    return this.add(new BoxGeometry(w, h, d).translate(x, y, z), tint, options);
  }
}

/** Safety helmet, its peak towards the viewer. */
export function helmet() {
  const parts = new Parts();
  const [rx, ry, rz] = [0.98, 0.98, 1.2];
  parts.add(
    new SphereGeometry(1, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2).scale(
      rx,
      ry,
      rz,
    ),
    'cream',
    { crease: false },
  );
  // Raised ribs that follow the shell from front to back.
  const rib = (x, width, rise, tint) => {
    const k = Math.sqrt(1 - (x / rx) ** 2);
    const shape = new Shape();
    shape.absellipse(0, 0, rz * k + rise, ry * k + rise, 0.16, Math.PI - 0.16);
    shape.absellipse(
      0,
      0,
      rz * k - 0.08,
      ry * k - 0.08,
      Math.PI - 0.16,
      0.16,
      true,
    );
    parts.add(
      extrude(shape, width, 0.02, 40)
        .rotateY(-Math.PI / 2)
        .translate(x, 0, 0),
      tint,
    );
  };
  rib(0, 0.3, 0.09, 'blue');
  rib(-0.42, 0.11, 0.06, 'cream');
  rib(0.42, 0.11, 0.06, 'cream');
  // Rim and peak.
  const rim = new Shape();
  rim.absellipse(0, 0, rx + 0.09, rz + 0.09, 0, Math.PI * 2);
  parts.add(
    extrude(rim, 0.13, 0.03, 48)
      .rotateX(Math.PI / 2)
      .translate(0, 0, 0),
    'cream',
  );
  const peak = new Shape();
  peak.absellipse(0, 0, rx + 0.12, rz + 0.55, 0, Math.PI);
  parts.add(
    extrude(peak, 0.09, 0.025, 48)
      .rotateX(Math.PI / 2)
      .rotateX(0.1)
      .translate(0, -0.02, 0.02),
    'cream',
  );
  // Safety cross on the front.
  const badge = (geometry, tint, lift, options) =>
    parts.add(
      geometry.translate(0, 0, lift).rotateX(-0.42).translate(0, 0.5, 1.12),
      tint,
      options,
    );
  badge(disc(0.27, 0.08), 'paper', 0.03);
  badge(new BoxGeometry(0.32, 0.11, 0.03), 'blue', 0.08, flat);
  badge(new BoxGeometry(0.11, 0.32, 0.03), 'blue', 0.08, flat);
  return parts.list;
}

/** Sheet profile: a flat run that winds up into a roll at both ends. */
function sheetProfile(length, thickness, rolls) {
  const points = [];
  const spiral = (end, { radius, turns }) => {
    const steps = Math.round(turns * 40);
    const pitch = 0.05;
    const run = [];
    for (let i = 0; i <= steps; i++) {
      const angle = (i / steps) * turns * Math.PI * 2;
      const r = radius - (pitch * angle) / (Math.PI * 2);
      // Tangent to the flat run, curling towards the viewer.
      run.push([radius - r * Math.cos(angle), end * r * Math.sin(angle)]);
    }
    return run.map(([z, y]) => [z, y + (end * length) / 2]);
  };
  points.push(...spiral(-1, rolls[0]).reverse(), ...spiral(1, rolls[1]));
  const offset = points.map(([z, y], i) => {
    const [az, ay] = points[Math.max(i - 1, 0)];
    const [bz, by] = points[Math.min(i + 1, points.length - 1)];
    const size = Math.hypot(bz - az, by - ay) || 1;
    return [
      z - ((by - ay) / size) * thickness,
      y + ((bz - az) / size) * thickness,
    ];
  });
  const shape = new Shape();
  [...points, ...offset.reverse()].forEach(([z, y], i) =>
    i ? shape.lineTo(z, y) : shape.moveTo(z, y),
  );
  shape.closePath();
  return shape;
}

/** Working drawing: an open floor plan with a closed roll behind it. */
function drawing() {
  const parts = new Parts();
  const sheet = sheetProfile(1.75, 0.022, [
    { radius: 0.13, turns: 0.7 },
    { radius: 0.2, turns: 2.1 },
  ]);
  parts.add(
    extrude(sheet, 2.1, 0, 8)
      .rotateY(-Math.PI / 2)
      .scale(1, 1, 1),
    'paper',
    { crease: 50 },
  );
  // Floor plan, walls drawn as [x1, y1, x2, y2].
  const line = (x1, y1, x2, y2, size, tint = 'ink') =>
    parts.box(
      Math.abs(x2 - x1) + size,
      Math.abs(y2 - y1) + size,
      0.012,
      (x1 + x2) / 2,
      (y1 + y2) / 2,
      0.008,
      tint,
      flat,
    );
  const [l, r, b, t] = [-0.72, 0.56, -0.42, 0.56];
  [
    [l, b, -0.3, b],
    [-0.02, b, r, b],
    [l, t, r, t],
    [l, b, l, t],
    [r, b, r, t],
    [-0.12, 0.12, -0.12, t],
    [l, 0.12, -0.42, 0.12],
    [-0.2, 0.12, 0.14, 0.12],
    [0.36, 0.12, r, 0.12],
    [0.2, b, 0.2, -0.16],
  ].forEach((wall) => line(...wall, 0.045));
  // Dimension lines with their end ticks.
  line(l, 0.7, r, 0.7, 0.012);
  [l, -0.12, r].forEach((x) => line(x, 0.66, x, 0.74, 0.012));
  line(0.72, b, 0.72, t, 0.012);
  [b, 0.12, t].forEach((y) => line(0.68, y, 0.76, y, 0.012));
  // Door swings.
  [
    [-0.3, b, 0.26, 0],
    [0.14, 0.12, 0.2, 0],
    [-0.42, 0.12, 0.2, 0],
  ].forEach(([x, y, radius, start]) => {
    const arc = new Shape();
    arc.absarc(0, 0, radius, start, start + Math.PI / 2);
    arc.absarc(0, 0, radius - 0.016, start + Math.PI / 2, start, true);
    parts.add(extrude(arc, 0.012).translate(x, y, 0.008), 'ink', flat);
    line(x, y, x, y + radius, 0.014);
  });
  // Stairs.
  for (let i = 0; i < 5; i++)
    line(0.28 + i * 0.055, b + 0.02, 0.28 + i * 0.055, -0.2, 0.01);
  // Title block.
  line(0.22, -0.74, 0.92, -0.74, 0.016);
  line(0.22, -0.56, 0.92, -0.56, 0.016);
  line(0.22, -0.74, 0.22, -0.56, 0.016);
  line(0.92, -0.74, 0.92, -0.56, 0.016);
  parts.box(0.16, 0.12, 0.012, 0.32, -0.65, 0.008, 'blue', flat);
  line(0.46, -0.62, 0.84, -0.62, 0.018);
  line(0.46, -0.68, 0.7, -0.68, 0.018);
  // Closed roll, held by a band.
  const roll = (radius, length, inner, tint, at = 0) => {
    const ring = new Shape();
    ring.absarc(0, 0, radius, 0, Math.PI * 2);
    if (inner) {
      const hole = new Path();
      hole.absarc(0, 0, inner, 0, Math.PI * 2, true);
      ring.holes.push(hole);
    }
    parts.add(
      extrude(ring, length)
        .translate(0, 0, at)
        .rotateY(Math.PI / 2)
        .rotateZ(0.95)
        .translate(0.1, 0.02, -0.34),
      tint,
    );
  };
  roll(0.21, 3, 0.16, 'cream');
  roll(0.12, 2.96, 0.08, 'paper');
  roll(0.23, 0.16, 0.2, 'blue', 1.12);
  roll(0.23, 0.16, 0.2, 'blue', -1.12);
  return parts.list;
}

/** Tape measure with its blade pulled out to the left. */
function tape() {
  const parts = new Parts();
  const body = new Shape();
  body.moveTo(-0.72, -0.72);
  body.lineTo(0.6, -0.72);
  body.absarc(0.6, -0.56, 0.16, -Math.PI / 2, 0);
  body.lineTo(0.76, 0.1);
  body.absarc(0.1, 0.1, 0.66, 0, Math.PI / 2);
  body.lineTo(-0.36, 0.76);
  body.absarc(-0.36, 0.4, 0.36, Math.PI / 2, Math.PI);
  body.closePath();
  parts.add(extrude(body, 0.84, 0.07), 'cream');
  // Side plate.
  parts.add(disc(0.55, 0.06).translate(0.04, 0.04, 0.43), 'blue');
  parts.add(disc(0.4, 0.06).translate(0.04, 0.04, 0.46), 'paper');
  // "5m" in plain strokes.
  const stroke = (w, h, x, y) =>
    parts.box(w, h, 0.02, x + 0.04, y + 0.04, 0.5, 'ink', flat);
  stroke(0.2, 0.05, -0.13, 0.165);
  stroke(0.05, 0.17, -0.205, 0.1);
  stroke(0.2, 0.05, -0.13, 0.02);
  stroke(0.05, 0.17, -0.055, -0.06);
  stroke(0.2, 0.05, -0.13, -0.145);
  [0.04, 0.13, 0.22].forEach((x) => stroke(0.04, 0.2, x, -0.07));
  stroke(0.22, 0.045, 0.13, 0.01);
  // Lock button and belt clip.
  parts.add(
    extrude(roundedShape(0.36, 0.2, 0.07), 0.36, 0.03)
      .rotateZ(0.62)
      .translate(-0.6, 0.72, 0),
    'blue',
  );
  // Blade: lies flat, its scale printed on top.
  const [start, end, y] = [-0.66, -2.15, -0.56];
  const length = start - end;
  parts.box(length, 0.03, 0.6, (start + end) / 2, y, 0, 'paper');
  parts.box(0.1, 0.16, 0.66, -0.73, y, 0, 'navy');
  parts.box(0.05, 0.24, 0.62, end, y - 0.09, 0, 'navy');
  for (let i = 1; i < 14; i++) {
    const long = i % 5 === 0;
    const depth = long ? 0.42 : 0.2;
    parts.box(
      long ? 0.03 : 0.018,
      0.008,
      depth,
      end + i * 0.1,
      y + 0.018,
      0.3 - depth / 2,
      long ? 'blue' : 'ink',
      flat,
    );
  }
  parts.list.forEach(({ geometry }) => geometry.translate(0.6, 0, 0));
  return parts.list;
}

/** Calculator lying on a bill of quantities. */
function calculator() {
  const parts = new Parts();
  // Sheet with its table.
  const turn = 0.2;
  const onSheet = (geometry, tint, options) =>
    parts.add(
      geometry.rotateZ(turn).translate(-0.28, 0.1, -0.2),
      tint,
      options,
    );
  const mark = (w, h, x, y, tint = 'ink') =>
    onSheet(new BoxGeometry(w, h, 0.012).translate(x, y, 0.02), tint, flat);
  onSheet(new BoxGeometry(1.9, 2.45, 0.03), 'paper');
  mark(1.62, 0.2, 0, 0.94, 'blue');
  for (let i = 0; i < 9; i++) {
    const y = 0.72 - i * 0.21;
    mark(1.62, 0.01, 0, y - 0.105);
    mark([0.5, 0.38, 0.46, 0.3][i % 4], 0.035, -0.5, y);
    mark(0.14, 0.035, 0.12, y);
    mark([0.3, 0.24, 0.34][i % 3], 0.035, 0.6, y);
  }
  [-0.81, -0.02, 0.3, 0.81].forEach((x) => mark(0.01, 1.9, x, -0.115));
  // Calculator.
  const lean = -0.12;
  const onBody = (geometry, tint, options) =>
    parts.add(
      geometry.rotateZ(lean).translate(0.38, -0.22, 0.02),
      tint,
      options,
    );
  onBody(extrude(roundedShape(1.3, 1.9, 0.13), 0.3, 0.04), 'cream');
  onBody(
    extrude(roundedShape(1.06, 0.4, 0.05), 0.05).translate(0, 0.62, 0.16),
    'navy',
  );
  // Seven-segment figures on the display, right aligned.
  const segments = {
    0: 'abcdef',
    2: 'abged',
    5: 'afgcd',
    8: 'abcdefg',
    7: 'abc',
  };
  const [w, h, s] = [0.105, 0.1, 0.022];
  const place = {
    a: [w, s, 0, h],
    b: [s, h, w / 2, h / 2],
    c: [s, h, w / 2, -h / 2],
    d: [w, s, 0, -h],
    e: [s, h, -w / 2, -h / 2],
    f: [s, h, -w / 2, h / 2],
    g: [w, s, 0, 0],
  };
  [...'28750'].forEach((digit, i) =>
    [...segments[digit]].forEach((key) => {
      const [sw, sh, sx, sy] = place[key];
      onBody(
        new BoxGeometry(sw, sh, 0.012).translate(
          -0.36 + i * 0.195 + sx,
          0.62 + sy,
          0.192,
        ),
        'paper',
        flat,
      );
    }),
  );
  for (let row = 0; row < 4; row++)
    for (let column = 0; column < 4; column++) {
      const x = -0.405 + column * 0.27;
      const y = 0.22 - row * 0.29;
      const accent = column === 3;
      onBody(
        extrude(roundedShape(0.21, 0.22, 0.05), 0.09, 0.015).translate(
          x,
          y,
          0.18,
        ),
        accent ? 'blue' : 'paper',
        { crease: false },
      );
      if (!accent) continue;
      const sign = (sw, sh, sy = 0) =>
        onBody(
          new BoxGeometry(sw, sh, 0.012).translate(x, y + sy, 0.23),
          'paper',
          flat,
        );
      if (row === 3) {
        sign(0.1, 0.022, 0.026);
        sign(0.1, 0.022, -0.026);
      } else {
        sign(0.1, 0.024);
        if (row === 0) {
          sign(0.024, 0.036, 0.055);
          sign(0.024, 0.036, -0.055);
        }
        if (row === 2) sign(0.024, 0.1);
      }
    }
  return parts.list;
}

// Clockwise from the top left, like the corners of the scene.
export const toolModels = [
  { name: 'helmet', parts: helmet, rotation: [0.42, 0.62, -0.1], scale: 1 },
  { name: 'drawing', parts: drawing, rotation: [-0.12, -0.42, -0.1], scale: 1 },
  {
    name: 'calculator',
    parts: calculator,
    rotation: [-0.2, -0.42, 0.04],
    scale: 1,
  },
  { name: 'tape', parts: tape, rotation: [0.4, 0.3, 0.08], scale: 0.95 },
];
