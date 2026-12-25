import { Matrix4, Vector3 } from 'three';
import { SceneShaderMaterial } from './SceneShaderMaterial.js';
import toolVertexShader from '../shaders/tool-vertex-shader.glsl?raw';
import toolFragmentShader from '../shaders/tool-fragment-shader.glsl?raw';

class ToolMaterial extends SceneShaderMaterial {
  constructor() {
    super({
      vertexShader: toolVertexShader,
      fragmentShader: toolFragmentShader,
      uniforms: {
        tNoise: { value: null },
        tShadow: { value: null },
        uSun: { value: new Vector3(0, 1, 0) },
        uShadowMatrix: { value: new Matrix4() },
      },
    });
  }
}
export { ToolMaterial };
