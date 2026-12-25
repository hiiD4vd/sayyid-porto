attribute vec3 aTint;
attribute vec3 aShade;
uniform mat4 uShadowMatrix;
varying vec3 vTint;
varying vec3 vShade;
varying vec3 vLocalNormal;
varying vec3 vLocalPosition;
varying vec3 vShadowCoord;
void main() {
  vTint = aTint;
  vShade = aShade;
  vLocalNormal = normal;
  vLocalPosition = position;
  vShadowCoord = (uShadowMatrix * vec4(position + normal * 0.022, 1.0)).xyz * 0.5 + 0.5;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
