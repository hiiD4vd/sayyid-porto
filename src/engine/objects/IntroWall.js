import {
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  Group,
  LineBasicMaterial,
  LineLoop,
  MathUtils,
  Mesh,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { profile } from '../../content/profile';
import { PaperMaterial } from '../materials/PaperMaterial.js';
import { withSceneLifecycle } from './lifecycle.js';
import { trackAsset } from '../services.js';
import { onSceneEvent } from '../state.js';

const WALL_Z = -3.272;
const PAPER = [0.62, 0.86];
const CANVAS = [1024, 1420];
const INK = '#23262f';
const BLUE = '#0046b4';
const RED = '#d9503f';
const TITLE = '"F37 Analog"';
const TEXT = '"Graphik Web"';
const HAND = '"Architect Pro"';

function wrap(ctx, text, x, y, width, lineHeight) {
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {
      ctx.fillText(line, x, y);
      y += lineHeight;
      line = word;
    } else line = next;
  }
  ctx.fillText(line, x, y);
  return y + lineHeight;
}
function write(ctx, text, y, { font, color = INK, line = 60, x = 84 }) {
  ctx.font = font;
  ctx.fillStyle = color;
  return wrap(ctx, text, x, y, CANVAS[0] - x - 70, line);
}
function heading(ctx, note, title) {
  write(ctx, note, 120, { font: `46px ${HAND}`, color: BLUE });
  const end = write(ctx, title, 226, {
    font: `500 100px ${TITLE}`,
    line: 100,
  });
  ctx.fillStyle = BLUE;
  ctx.fillRect(84, end - 62, 150, 9);
  return end + 40;
}
function sheetBackground(ctx, [w, h], color = '#fffaf0') {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(0,70,180,.09)';
  ctx.lineWidth = 2;
  for (let i = 64; i < w; i += 64) ctx.strokeRect(i, -5, 0, h + 10);
  for (let i = 64; i < h; i += 64) ctx.strokeRect(-5, i, w + 10, 0);
}
const cover = (ctx, image, x, y, w, h) => {
  const scale = Math.max(w / image.width, h / image.height);
  const sw = w / scale;
  const sh = h / scale;
  ctx.drawImage(
    image,
    (image.width - sw) / 2,
    (image.height - sh) / 2,
    sw,
    sh,
    x,
    y,
    w,
    h,
  );
};

const pages = {
  profile(ctx, images) {
    ctx.fillStyle = '#c9d8ee';
    ctx.fillRect(84, 84, CANVAS[0] - 168, 560);
    const photo = images.profil;
    if (photo) {
      // Head and shoulders of the cut-out portrait
      const width = 520;
      ctx.save();
      ctx.beginPath();
      ctx.rect(84, 84, CANVAS[0] - 168, 560);
      ctx.clip();
      const height = (photo.height / photo.width) * width;
      ctx.drawImage(photo, (CANVAS[0] - width) / 2, 112, width, height);
      ctx.restore();
    }
    write(ctx, 'halo, saya', 726, { font: `50px ${HAND}`, color: BLUE });
    let y = write(ctx, profile.name, 816, {
      font: `500 92px ${TITLE}`,
      line: 90,
    });
    y = write(ctx, profile.intro, y + 4, { font: `42px ${TEXT}`, line: 56 });
    y = write(ctx, 'Terbuka untuk posisi', y + 26, {
      font: `40px ${HAND}`,
      color: RED,
    });
    write(ctx, profile.openTo, y, { font: `500 42px ${TEXT}`, line: 54 });
  },
  education(ctx) {
    const { education } = profile;
    let y = heading(ctx, 'belajar di', 'Pendidikan');
    y = write(ctx, education.degree, y + 20, {
      font: `500 64px ${TEXT}`,
      line: 74,
    });
    y = write(ctx, education.school, y, { font: `48px ${TEXT}` });
    y = write(ctx, education.period, y, {
      font: `48px ${TEXT}`,
      color: '#666a73',
    });
    ctx.fillStyle = BLUE;
    ctx.fillRect(84, y + 10, CANVAS[0] - 168, 270);
    write(ctx, education.gpa, y + 205, {
      font: `500 200px ${TITLE}`,
      color: '#fffaf0',
      x: 124,
    });
    write(ctx, 'IPK', y + 200, {
      font: `70px ${HAND}`,
      color: '#fffaf0',
      x: 720,
    });
    y = write(ctx, 'Tugas akhir', y + 380, {
      font: `46px ${HAND}`,
      color: RED,
    });
    write(ctx, education.thesis, y, { font: `45px ${TEXT}`, line: 60 });
  },
  experience(ctx) {
    let y = heading(ctx, 'sudah turun di', 'Pengalaman') + 14;
    const top = y - 20;
    for (const [role, place, period] of profile.experience) {
      ctx.fillStyle = RED;
      ctx.beginPath();
      ctx.arc(100, y - 18, 16, 0, Math.PI * 2);
      ctx.fill();
      y = write(ctx, period, y, {
        font: `42px ${HAND}`,
        color: BLUE,
        x: 150,
        line: 62,
      });
      y = write(ctx, role, y, {
        font: `500 54px ${TEXT}`,
        x: 150,
        line: 58,
      });
      y = write(ctx, place, y, { font: `43px ${TEXT}`, x: 150, line: 52 });
      y += 42;
    }
    ctx.fillStyle = 'rgba(0,70,180,.35)';
    ctx.fillRect(97, top + 30, 6, y - top - 280);
  },
  skills(ctx) {
    let y = heading(ctx, 'yang dikuasai', 'Keahlian') + 10;
    for (const skill of profile.skills) {
      ctx.strokeStyle = RED;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(88, y - 20);
      ctx.lineTo(106, y);
      ctx.lineTo(140, y - 42);
      ctx.stroke();
      y = write(ctx, skill, y, {
        font: `500 58px ${TEXT}`,
        x: 172,
        line: 88,
      });
    }
    y = write(ctx, 'Software', y + 40, { font: `50px ${HAND}`, color: BLUE });
    ctx.font = `500 44px ${TEXT}`;
    let x = 84;
    y += 22;
    for (const name of profile.software) {
      const width = ctx.measureText(name).width + 56;
      if (x + width > CANVAS[0] - 70) {
        x = 84;
        y += 112;
      }
      ctx.fillStyle = BLUE;
      ctx.fillRect(x, y - 52, width, 88);
      ctx.fillStyle = '#fffaf0';
      ctx.fillText(name, x + 28, y + 8);
      x += width + 22;
    }
    y = write(ctx, 'Hubungi saya', y + 176, {
      font: `50px ${HAND}`,
      color: BLUE,
      line: 66,
    });
    for (const line of profile.contact)
      y = write(ctx, line, y, { font: `500 41px ${TEXT}`, line: 58 });
  },
  certificates(ctx) {
    let y = heading(ctx, 'kompeten dan', 'Tersertifikasi');
    y = write(ctx, 'SKK BNSP', y, { font: `500 48px ${TEXT}`, line: 40 });
    for (const [name, level, period] of profile.certificates) {
      ctx.strokeStyle = BLUE;
      ctx.lineWidth = 6;
      ctx.strokeRect(84, y, CANVAS[0] - 168, 266);
      const end = write(ctx, name, y + 80, {
        font: `500 46px ${TEXT}`,
        x: 124,
        line: 58,
      });
      write(
        ctx,
        [level, `Berlaku ${period}`].filter(Boolean).join(' · '),
        end + 8,
        {
          font: `40px ${HAND}`,
          color: RED,
          x: 124,
        },
      );
      y += 300;
    }
  },
};

// Order here is the order of the walk along the wall.
const SHEETS = [
  { page: 'profile', at: [-2.32, 2.42], tilt: 0.02 },
  { page: 'education', at: [-1.38, 2.38], tilt: -0.025 },
  { page: 'experience', at: [-0.47, 2.43], tilt: 0.018 },
  { page: 'skills', at: [-0.6, 1.45], tilt: -0.02 },
  { page: 'certificates', at: [-1.72, 1.42], tilt: 0.022 },
];
const PHOTOS = [
  { image: 'ugm-1', at: [-1.86, 2.68], size: [0.27, 0.2], tilt: -0.08 },
  { image: 'sd-1', at: [-0.93, 2.72], size: [0.26, 0.2], tilt: 0.07 },
  { image: 'tol-1', at: [-0.92, 2.1], size: [0.27, 0.2], tilt: -0.06 },
  { image: 'serpong-1', at: [-1.17, 1.62], size: [0.27, 0.2], tilt: 0.06 },
  { image: 'ded-klien-1', at: [-1.16, 1.28], size: [0.3, 0.21], tilt: -0.05 },
  { image: 'ded-2lantai-1', at: [-2.3, 1.66], size: [0.36, 0.26], tilt: -0.05 },
];

const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const FORWARD = new Vector3(0, 0, -1);

export class IntroWall extends withSceneLifecycle(Group) {
  name = 'intro_wall';
  progress = 0;
  smooth = 0;
  images = {};
  materials = [];
  from = { position: new Vector3(), quaternion: new Quaternion() };
  to = { position: new Vector3(), quaternion: new Quaternion() };

  load() {
    const names = ['profil', ...PHOTOS.map(({ image }) => image)];
    trackAsset(
      Promise.all([
        document.fonts.load(`500 40px ${TITLE}`),
        document.fonts.load(`400 40px ${TEXT}`),
        document.fonts.load(`500 40px ${TEXT}`),
        document.fonts.load(`40px ${HAND}`),
        ...names.map(async (name) => {
          const image = new Image();
          image.src = `/images/proyek/${name}.webp`;
          await image.decode();
          this.images[name] = image;
        }),
      ]).catch((error) => console.warn('Intro wall is incomplete.', error)),
    );
  }

  build() {
    // The blank template sheets make room for the real ones.
    this.parent.components.papers?.removeFromParent();
    SHEETS.forEach(({ page, at, tilt }, index) => {
      const texture = this.draw(CANVAS, (ctx) => {
        sheetBackground(ctx, CANVAS);
        pages[page](ctx, this.images);
      });
      this.pin(texture, PAPER, at, tilt, index);
    });
    PHOTOS.forEach(({ image, at, size, tilt }, index) => {
      const pixels = [512, Math.round((512 * size[1]) / size[0])];
      const texture = this.draw(pixels, (ctx) => {
        ctx.fillStyle = '#fffaf0';
        ctx.fillRect(0, 0, ...pixels);
        if (this.images[image])
          cover(
            ctx,
            this.images[image],
            20,
            20,
            pixels[0] - 40,
            pixels[1] - 40,
          );
      });
      this.pin(texture, size, at, tilt, SHEETS.length + index);
    });
    onSceneEvent('introWall', (value) => (this.progress = value));
  }

  draw(size, paint) {
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = size;
    paint(canvas.getContext('2d'));
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }

  pin(texture, [w, h], [x, y], tilt, index) {
    const scene = this.parent;
    const geometry = new PlaneGeometry(w, h, 10, 10);
    const { position, uv } = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      // Lower corners lift off the wall a little
      const down = 0.5 - position.getY(i) / h;
      const out = Math.abs(position.getX(i) / w) * 2;
      position.setZ(i, 0.018 * down * down * out * out);
      // The shared paper shader reads its texture rotated by half a turn.
      uv.setXY(i, 1 - uv.getX(i), 1 - uv.getY(i));
    }
    geometry.setAttribute('uv1', uv.clone());
    geometry.computeVertexNormals();
    const material = new PaperMaterial();
    Object.assign(material.uniforms, {
      tVoronoi: { value: scene.assets.textures.voronoi },
      tNoise: { value: scene.assets.textures.voronoi },
      tTexture: { value: texture },
      uWipeProgress: { value: 0 },
      uSize: { value: new Vector3(w, h, 0.01) },
      ...scene.globalUniforms.sun,
    });
    material.uniforms.uBaseColor.value = new Color(0xf4eee2);
    material.uniforms.uNoiseIntensity.value = 0.12;
    Object.assign(material.defines, {
      USE_TEXTURE_MAP: true,
      DYNAMIC_SHADOWS: scene.sun.castShadow,
    });
    this.materials.push(material);
    const paper = new Mesh(geometry, material);
    paper.receiveShadow = true;
    const border = new LineLoop(
      new BufferGeometry().setFromPoints(
        [
          [-0.5, 0.5, 0.001],
          [0.5, 0.5, 0.001],
          [0.5, -0.5, 0.019],
          [-0.5, -0.5, 0.019],
        ].map(([px, py, pz]) => new Vector3(px * w, py * h, pz)),
      ),
      new LineBasicMaterial({ color: 0x101b3c }),
    );
    const pin = new Mesh(
      new CylinderGeometry(0.011, 0.011, 0.02, 14).rotateX(Math.PI / 2),
      this.pinMaterial(index % 2 ? 0x0046b4 : 0xe76051),
    );
    pin.position.set(0, h / 2 - 0.028, 0.012);
    const group = new Group();
    group.add(paper, border, pin);
    group.position.set(x, y, WALL_Z + index * 0.0015);
    group.rotation.z = tilt;
    this.add(group);
  }
  pinMaterial(color) {
    return new LineBasicMaterial({ color });
  }

  /** Camera pose for a stop: -1 = the desk, 0 = whole wall, 1.. = one sheet. */
  pose(stop, desk, camera, target) {
    if (stop < 0 || stop > SHEETS.length) {
      target.position.copy(desk.position);
      target.quaternion.copy(desk.quaternion);
      return;
    }
    const tangent = Math.tan(MathUtils.degToRad(camera.fov / 2)) * 2;
    const fit = (w, h) => Math.max(h, w / camera.aspect) / tangent;
    const narrow = camera.aspect < 1;
    if (stop === 0) {
      const distance = narrow ? 6.6 : fit(2.9, 2.35);
      target.position.set(-1.1, narrow ? 1.9 : 2.02, WALL_Z + distance);
      target.quaternion.setFromUnitVectors(FORWARD, FORWARD);
      return;
    }
    const [x, y] = SHEETS[stop - 1].at;
    const distance = narrow
      ? fit(PAPER[0] * 1.12, PAPER[1] * 1.12)
      : fit(0, PAPER[1] * 1.2);
    const side = (stop % 2 ? 1 : -1) * (narrow ? 0.05 : 0.22);
    const look = new Vector3(x, y + (narrow ? 0.03 : 0.045), WALL_Z);
    target.position.set(x + side, look.y + 0.03, WALL_Z + distance);
    target.quaternion.setFromUnitVectors(
      FORWARD,
      look.sub(target.position).normalize(),
    );
  }

  /** Called with the camera already placed at the desk by the timeline. */
  applyTo(camera) {
    const steps = SHEETS.length + 2;
    this.smooth =
      Math.abs(this.progress - this.smooth) > 0.25
        ? this.progress
        : MathUtils.damp(this.smooth, this.progress, 9, this.Webgl.clockDelta);
    if (Math.abs(this.progress - this.smooth) < 1e-5)
      this.smooth = this.progress;
    const active = this.smooth > 0 && this.smooth < 1;
    // Sunlight patterns fade while the sheets are being read.
    const reading =
      MathUtils.smoothstep(this.smooth, 0, 0.12) *
      (1 - MathUtils.smoothstep(this.smooth, 0.9, 1));
    for (const { uniforms } of this.materials)
      uniforms.uShadowIntensity.value = 1 - reading;
    if (!active) return;
    const at = this.smooth * steps;
    const index = Math.min(Math.floor(at), steps - 1);
    // Move during the first part of each step, then rest on the sheet.
    const last = index === steps - 1;
    const t = ease(MathUtils.clamp((at - index) / (last ? 1 : 0.62), 0, 1));
    const desk = {
      position: camera.position.clone(),
      quaternion: camera.quaternion.clone(),
    };
    this.pose(index - 1, desk, camera, this.from);
    this.pose(last ? -1 : index, desk, camera, this.to);
    camera.position.lerpVectors(this.from.position, this.to.position, t);
    camera.quaternion.slerpQuaternions(
      this.from.quaternion,
      this.to.quaternion,
      t,
    );
    camera.updateMatrixWorld();
  }
}
