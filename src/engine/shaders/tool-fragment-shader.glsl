#include <default_pars>
#include <default_frag_pars>
uniform sampler2D tNoise;
uniform sampler2D tShadow;
uniform vec3 uSun;
varying vec3 vTint;
varying vec3 vShade;
varying vec3 vLocalNormal;
varying vec3 vLocalPosition;
varying vec3 vShadowCoord;
float sunReaches(vec2 uv) {
  return step(vShadowCoord.z - 0.004, texture2D(tShadow, uv).r);
}
float shadowMask() {
  vec2 texel = vShadowCoord.xy * 1024.0 - 0.5;
  vec2 corner = (floor(texel) + 0.5) / 1024.0;
  vec2 mixing = fract(texel);
  vec2 next = vec2(1.0 / 1024.0, 0.0);
  float low = mix(sunReaches(corner), sunReaches(corner + next.xy), mixing.x);
  float high = mix(sunReaches(corner + next.yx), sunReaches(corner + next.xx), mixing.x);
  float lit = mix(low, high, mixing.y);
  float edge = max(fwidth(lit), 0.08);
  return smoothstep(0.5 - edge, 0.5 + edge, lit);
}
void main() {
  vec3 normal = normalize(vLocalNormal);
  float facing = dot(normal, uSun);
  float edge = max(fwidth(facing), 0.004);
  float lit = smoothstep(0.04 - edge, 0.04 + edge, facing) * shadowMask();
  float grazing = 1.0 - smoothstep(0.42 - edge, 0.42 + edge, facing);
  vec3 color = mix(vShade, vTint * (1.0 - 0.13 * grazing), lit);
  // Paper grain, laid on the side each face looks at.
  vec3 axis = abs(normal);
  vec2 grainUv = axis.z > max(axis.x, axis.y)
    ? vLocalPosition.xy
    : axis.x > axis.y ? vLocalPosition.zy : vLocalPosition.xz;
  vec3 noise = texture2D(tNoise, grainUv * 12.0).rrr;
  gl_FragColor = vec4(blendOverlay(color, noise, 0.15), 1.0);
  #include <colorspace_fragment>
}
