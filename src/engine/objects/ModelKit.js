import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  LineSegments,
  Matrix4,
  Mesh,
  MeshDepthMaterial,
  Quaternion,
  RGBADepthPacking,
  ShaderMaterial,
  Shape,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { edgesOf } from './meshTools.js';
import { PaperMaterial } from '../materials/PaperMaterial.js';

export const palette = {
  cream: 0xeadfca,
  white: 0xf7f1e6,
  taupe: 0xcfb9a1,
  sand: 0xd0a272,
  wood: 0xa87b52,
  brick: 0xb9614a,
  roof: 0xcb5a41,
  tile: 0xb07a52,
  slate: 0x49596f,
  gray: 0x9fabb8,
  stone: 0x8e99a6,
  concrete: 0xc9ccd0,
  asphalt: 0x626b79,
  glass: 0x34568f,
  blue: 0x3f74cf,
  pale: 0xcfdff0,
  navy: 0x23395f,
  dark: 0x39414f,
  amber: 0xe2a13b,
  earth: 0xb08e6c,
  grass: 0x93ab78,
  leaf: 0x5c8a68,
  leafLight: 0x7ea67a,
};
// Surface patterns drawn by the paper shader, in model metres.
export const PATTERNS = {
  tile: 1,
  brick: 2,
  panel: 3,
  paving: 4,
  grass: 5,
  siding: 6,
};
const UP = new Vector3(0, 1, 0);

// Each part grows from its own centre while it drops into place, so a whole
// model assembles from a single uBuild value.
export const assembleChunk = /* glsl */ `
attribute vec3 aCenter;
attribute float aOrder;
uniform float uBuild;
vec3 assemblePart(vec3 p) {
  float t = clamp((uBuild * 1.3 - aOrder) / 0.3, 0.0, 1.0);
  t = 1.0 - pow(1.0 - t, 3.0);
  vec3 placed = aCenter + (p - aCenter) * t;
  placed.y += (1.0 - t) * 5.0;
  return placed;
}
`;

// Metres along and up each face, so tiles and bricks keep their real size.
function patternCoordinates({ attributes: { position } }, pattern) {
  const values = new Float32Array(position.count * 3);
  if (!pattern) return new BufferAttribute(values, 3);
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  for (let i = 0; i < position.count; i += 3) {
    a.fromBufferAttribute(position, i);
    b.fromBufferAttribute(position, i + 1).sub(a);
    c.fromBufferAttribute(position, i + 2).sub(a);
    const normal = b.cross(c).normalize();
    const along =
      Math.abs(normal.y) > 0.95
        ? new Vector3(1, 0, 0)
        : new Vector3().crossVectors(UP, normal).normalize();
    const up = new Vector3().crossVectors(normal, along);
    for (let j = i; j < i + 3; j++) {
      a.fromBufferAttribute(position, j);
      values.set([a.dot(along), a.dot(up), PATTERNS[pattern]], j * 3);
    }
  }
  return new BufferAttribute(values, 3);
}

export class ModelKit {
  parts = [];

  frame = new Matrix4();

  /** Runs `draw` with everything it adds moved, turned and scaled. */
  place(at, turn, draw, scale = 1) {
    const outer = this.frame;
    this.frame = outer.clone().multiply(
      new Matrix4()
        .makeRotationY(turn)
        .scale(new Vector3(scale, scale, scale))
        .setPosition(...at),
    );
    draw(this);
    this.frame = outer;
    return this;
  }
  /** `line` is the strength of the drawn outline, 0 leaves it out. */
  add(
    geometry,
    {
      at = [0, 0, 0],
      rotate,
      color = palette.cream,
      order,
      line = 0.6,
      pattern,
    } = {},
  ) {
    const matrix = new Matrix4();
    if (rotate instanceof Quaternion) matrix.makeRotationFromQuaternion(rotate);
    else if (rotate) matrix.makeRotationY(rotate);
    matrix.setPosition(...at);
    geometry.applyMatrix4(matrix.premultiply(this.frame));
    this.parts.push({ geometry, color, order, line, pattern });
    return this;
  }
  /** Profile in x and y, pulled out along z. */
  prism(points, depth, x, y, z, options = {}) {
    const shape = new Shape();
    points.forEach(([px, py], i) =>
      i ? shape.lineTo(px, py) : shape.moveTo(px, py),
    );
    shape.closePath();
    const geometry = new ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    geometry.translate(0, 0, -depth / 2);
    return this.add(geometry, { ...options, at: [x, y, z] });
  }
  /** Folded roof sheet with its ridge along z. */
  fold(span, rise, length, x, y, z, options = {}) {
    const a = span / 2;
    const t = options.thickness ?? 0.22;
    return this.prism(
      [
        [-a, 0],
        [0, rise],
        [a, 0],
        [a, -t],
        [0, rise - t * 1.3],
        [-a, -t],
      ],
      length,
      x,
      y,
      z,
      options,
    );
  }
  /** Half ring lying on y, open towards -z. */
  halfRing(inner, outer, h, x, y, z, options = {}) {
    const shape = new Shape();
    shape.absarc(0, 0, outer, Math.PI, Math.PI * 2, false);
    shape.absarc(0, 0, inner, Math.PI * 2, Math.PI, true);
    const geometry = new ExtrudeGeometry(shape, {
      depth: h,
      bevelEnabled: false,
      curveSegments: 24,
    });
    geometry.rotateX(-Math.PI / 2);
    return this.add(geometry, { ...options, at: [x, y, z] });
  }
  blob(radius, x, y, z, options = {}) {
    const geometry = new IcosahedronGeometry(radius, 2);
    const { position } = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const [a, b, c] = [position.getX(i), position.getY(i), position.getZ(i)];
      const k =
        1 +
        0.09 * Math.sin((a * 5 + x * 3) / radius) * Math.cos((c * 4) / radius) +
        0.06 * Math.sin((b * 7 + z) / radius);
      position.setXYZ(i, a * k, b * k * 0.88, c * k);
    }
    return this.add(geometry, { line: 0, ...options, at: [x, y, z] });
  }
  /** Box that stands on y (x and z are its centre). */
  box(w, h, d, x, y, z, options = {}) {
    return this.add(new BoxGeometry(w, h, d), {
      ...options,
      at: [x, y + h / 2, z],
    });
  }
  cylinder(radius, h, x, y, z, options = {}) {
    return this.add(
      new CylinderGeometry(
        options.top ?? radius,
        radius,
        h,
        options.sides ?? 16,
      ),
      { ...options, at: [x, y + h / 2, z] },
    );
  }
  beam(from, to, size = 0.2, options = {}) {
    const a = new Vector3(...from);
    const b = new Vector3(...to);
    const direction = b.clone().sub(a);
    const length = direction.length();
    return this.add(new BoxGeometry(size, length, size), {
      ...options,
      rotate: new Quaternion().setFromUnitVectors(UP, direction.normalize()),
      at: a.add(b).multiplyScalar(0.5).toArray(),
    });
  }
  /** Four-sided roof whose ridge runs along x. */
  hipGeometry(w, h, d) {
    const a = w / 2;
    const b = d / 2;
    const ridge = Math.max(a - b, 0.2);
    const corners = [
      [-a, 0, b],
      [a, 0, b],
      [a, 0, -b],
      [-a, 0, -b],
      [-ridge, h, 0],
      [ridge, h, 0],
    ];
    const faces = [
      [0, 1, 5],
      [0, 5, 4],
      [2, 3, 4],
      [2, 4, 5],
      [1, 2, 5],
      [3, 0, 4],
      [0, 3, 2],
      [0, 2, 1],
    ];
    const points = faces.flat().map((i) => corners[i]);
    const geometry = new BufferGeometry();
    geometry.setAttribute(
      'position',
      new Float32BufferAttribute(points.flat(), 3),
    );
    geometry.setAttribute(
      'uv',
      new Float32BufferAttribute(
        points.map(([x, , z]) => [x / w, z / d]).flat(),
        2,
      ),
    );
    geometry.computeVertexNormals();
    return geometry;
  }
  hip(w, h, d, x, y, z, options = {}) {
    return this.add(this.hipGeometry(w, h, d), { ...options, at: [x, y, z] });
  }

  build(scene) {
    const centers = this.parts.map(({ geometry }) => {
      geometry.computeBoundingBox();
      return geometry.boundingBox.getCenter(new Vector3());
    });
    const top = Math.max(...centers.map((center) => center.y), 1);
    const solids = [];
    const lines = [];
    this.parts.forEach(({ geometry, color, order, line, pattern }, index) => {
      const center = centers[index];
      const start =
        order ?? (center.y / top) * 0.8 + ((index * 0.618) % 1) * 0.2;
      const tag = (target, tint) => {
        const count = target.attributes.position.count;
        const fill = (name, values) => {
          const array = new Float32Array(count * values.length);
          for (let i = 0; i < count; i++) array.set(values, i * values.length);
          target.setAttribute(name, new BufferAttribute(array, values.length));
        };
        fill('aCenter', center.toArray());
        fill('aOrder', [start]);
        if (tint) fill('aColor', tint.toArray());
        return target;
      };
      if (line) {
        const edges = tag(edgesOf(geometry, 35));
        const { count } = edges.attributes.position;
        edges.setAttribute(
          'aLine',
          new BufferAttribute(new Float32Array(count).fill(line), 1),
        );
        lines.push(edges);
      }
      const solid = geometry.index ? geometry.toNonIndexed() : geometry;
      solid.setAttribute('uv1', solid.attributes.uv.clone());
      solid.clearGroups();
      solid.setAttribute('aPattern', patternCoordinates(solid, pattern));
      solids.push(tag(solid, new Color(color)));
    });
    const uBuild = { value: 0 };
    const material = new PaperMaterial();
    Object.assign(material.uniforms, {
      tVoronoi: { value: scene.assets.textures.voronoi },
      tNoise: { value: scene.assets.textures.voronoi },
      uSize: { value: new Vector3(1, 1, 1) },
      ...scene.globalUniforms.sun,
      uDiffuseSmoothness: { value: 0.45 },
      uBuild,
    });
    material.uniforms.uNoiseIntensity.value = 0.14;
    Object.assign(material.defines, {
      IS_MAQUETTE: true,
      DYNAMIC_SHADOWS: scene.sun.castShadow,
    });
    const solid = new Mesh(mergeGeometries(solids), material);
    solid.castShadow = true;
    solid.receiveShadow = true;
    solid.customDepthMaterial = new MeshDepthMaterial({
      depthPacking: RGBADepthPacking,
    });
    solid.customDepthMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.uBuild = uBuild;
      shader.vertexShader = (assembleChunk + shader.vertexShader).replace(
        '#include <begin_vertex>',
        'vec3 transformed = assemblePart(position);',
      );
    };
    const outline = new LineSegments(
      mergeGeometries(lines),
      new ShaderMaterial({
        uniforms: { uBuild, uColor: { value: new Color(0x101b3c) } },
        vertexShader: `${assembleChunk}
attribute float aLine;
varying float vLine;
void main() {
  vLine = aLine;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(assemblePart(position), 1.0);
  gl_Position.z -= 0.0004 * gl_Position.w;
}`,
        fragmentShader: `uniform vec3 uColor;
varying float vLine;
void main() {
  gl_FragColor = vec4(uColor, vLine);
  #include <colorspace_fragment>
}`,
        transparent: true,
      }),
    );
    outline.renderOrder = 1;
    const group = new Group();
    group.add(solid, outline);
    // Parts move in the shader, so the static bounds are not reliable.
    group.children.forEach((child) => (child.frustumCulled = false));
    group.setBuild = (value) => {
      uBuild.value = value;
      group.visible = value > 0.001;
    };
    group.setBuild(0);
    return group;
  }
}
