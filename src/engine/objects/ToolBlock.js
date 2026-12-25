import {
  BackSide,
  BufferAttribute,
  Color,
  DepthTexture,
  DoubleSide,
  Euler,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  NearestFilter,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderTarget,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { OutlineMaterial } from '../materials/OutlineMaterial.js';
import { ToolMaterial } from '../materials/ToolMaterial.js';
import { edgesOf, shadeSmooth } from './meshTools.js';
import { withSceneLifecycle } from './lifecycle.js';

// From the upper left, in front of the letter.
const SUN = new Vector3(-0.42, 0.66, 0.8).normalize();

/** One floating tool: flat paper tones, a printed shadow and ink lines. */
class ToolBlock extends withSceneLifecycle(Mesh) {
  constructor({ name, parts, rotation, scale }) {
    super(undefined, new ToolMaterial());
    this.options.name = this.name = name;
    this.rotation.set(...rotation);
    this.scale.setScalar(scale);
    this.assemble(parts());
  }
  assemble(parts) {
    const solids = [];
    const hulls = [];
    const creases = [];
    for (const { geometry, tint, hull = true, crease = 40 } of parts) {
      // Round parts shade smoothly, their hard edges stay hard.
      const solid = geometry.index ? geometry.toNonIndexed() : geometry;
      const smooth = shadeSmooth(solid, 0.6);
      solid.clearGroups();
      const { count } = solid.attributes.position;
      tint.forEach((hex, i) => {
        const values = new Float32Array(count * 3);
        const color = new Color(hex).toArray();
        for (let j = 0; j < count; j++) values.set(color, j * 3);
        solid.setAttribute(
          i ? 'aShade' : 'aTint',
          new BufferAttribute(values, 3),
        );
      });
      if (hull) {
        const grown = solid.clone();
        ['uv', 'aTint', 'aShade'].forEach((key) => grown.deleteAttribute(key));
        grown.setAttribute('normal', smooth);
        hulls.push(grown);
      }
      if (crease) creases.push(edgesOf(geometry, crease));
      solids.push(solid);
    }
    this.geometry = mergeGeometries(solids);
    this.hullGeometry = mergeGeometries(hulls);
    this.creaseGeometry = mergeGeometries(creases);
    // Turn around the middle of the tool.
    this.geometry.computeBoundingBox();
    const center = this.geometry.boundingBox.getCenter(new Vector3()).negate();
    [this.geometry, this.hullGeometry, this.creaseGeometry].forEach((item) =>
      item.translate(...center.toArray()),
    );
  }
  build() {
    this.material.uniforms.tNoise.value = this.parent.assets.textures.voronoi;
    const { uResolution } = this.Webgl.globalUniforms;
    this.hull = new Mesh(
      this.hullGeometry,
      new ShaderMaterial({
        side: BackSide,
        uniforms: {
          uResolution,
          uWidth: { value: 1.6 * this.Webgl.renderer.getPixelRatio() },
        },
        vertexShader: `uniform vec2 uResolution;
uniform float uWidth;
void main() {
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  vec2 side = (normalMatrix * normal).xy;
  side /= max(length(side), 1e-4);
  gl_Position.xy += side * uWidth * 2.0 / uResolution * gl_Position.w;
}`,
        fragmentShader:
          'void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); }',
      }),
    );
    this.lineEdges = new LineSegments2(
      new LineSegmentsGeometry().setPositions(
        this.creaseGeometry.attributes.position.array,
      ),
      new OutlineMaterial(),
    );
    this.lineEdges.renderOrder = 1;
    this.add(this.hull, this.lineEdges);
    this.printShadow();
  }
  update() {
    // Follows the resolution when the engine lowers it.
    this.hull.material.uniforms.uWidth.value =
      1.6 * this.Webgl.renderer.getPixelRatio();
  }
  /** The sun turns with the tool, so its shadow is drawn only once. */
  printShadow() {
    const { renderer } = this.Webgl;
    this.geometry.computeBoundingSphere();
    const reach = this.geometry.boundingSphere.radius * 1.02;
    const sun = SUN.clone().applyMatrix4(
      new Matrix4()
        .makeRotationFromEuler(new Euler().copy(this.rotation))
        .invert(),
    );
    const { center } = this.geometry.boundingSphere;
    const camera = new OrthographicCamera(
      -reach,
      reach,
      reach,
      -reach,
      0,
      reach * 2,
    );
    camera.position.copy(center).addScaledVector(sun, reach);
    camera.lookAt(center);
    camera.updateMatrixWorld();
    const target = new WebGLRenderTarget(1024, 1024, {
      depthTexture: new DepthTexture(1024, 1024),
      minFilter: NearestFilter,
      magFilter: NearestFilter,
    });
    const scene = new Scene();
    const caster = new Mesh(
      this.geometry,
      new MeshBasicMaterial({ side: DoubleSide }),
    );
    scene.add(caster);
    const previous = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(previous);
    caster.material.dispose();
    const { uniforms } = this.material;
    uniforms.uSun.value.copy(sun);
    uniforms.tShadow.value = target.depthTexture;
    uniforms.uShadowMatrix.value
      .copy(camera.projectionMatrix)
      .multiply(camera.matrixWorldInverse);
  }
  addGui() {}
}
export { ToolBlock };
