import {
  CanvasTexture,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three';
import { withSceneLifecycle } from './lifecycle.js';
import { sceneStore } from '../state.js';
import {
  clientHouse,
  concreteAndSteel,
  factory,
  lawFaculty,
  primarySchool,
  serpongHouses,
  tollRoad,
  twoStoreyHouse,
} from './projectModels.js';

const DESK = [-0.05, 0.787, 0.07];
// `show` is [starts, finished, starts leaving, gone] on the scene timeline.
const PROJECTS = [
  { model: lawFaculty, scale: 0.0178, show: [6.1, 7.2, 9.5, 10] },
  {
    model: primarySchool,
    scale: 0.0175,
    at: [0, -0.015],
    show: [9.9, 11.3, 14, 14.5],
  },
  {
    model: serpongHouses,
    scale: 0.0168,
    at: [0.035, -0.01],
    show: [14.4, 15.9, 18.2, 18.7],
  },
  { model: tollRoad, scale: 0.0178, show: [18.6, 19.9, 21.6, 22.1] },
  // The last four share one base size and stand in a square.
  {
    model: twoStoreyHouse,
    at: [-0.09, -0.205],
    label: 'DED Rumah 2 Lantai',
    show: [22, 22.9],
  },
  {
    model: concreteAndSteel,
    at: [0.225, -0.205],
    label: 'Struktur Beton & Baja',
    show: [22.15, 23.05],
  },
  {
    model: clientHouse,
    at: [-0.09, 0.125],
    label: 'DED Rumah Tinggal',
    show: [22.3, 23.2],
  },
  {
    model: factory,
    at: [0.225, 0.125],
    label: 'PT Phapros Tbk',
    show: [22.45, 23.35],
  },
];
const SMALL = 0.0118;

/** The models on the desk: one per project scene, then the other four. */
export class DeskProjects extends withSceneLifecycle(Group) {
  name = 'desk_projects';

  build() {
    this.position.set(...DESK);
    this.items = PROJECTS.map(
      ({ model, scale = SMALL, at = [0, 0], label, show }) => {
        const group = model().build(this.parent);
        group.scale.setScalar(scale);
        group.position.set(at[0], 0, at[1]);
        if (label) group.add(this.sign(label, scale));
        this.add(group);
        return { group, show };
      },
    );
  }

  sign(text, scale) {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 112;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(0, 0, 768, 112);
    ctx.strokeStyle = '#101b3c';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 762, 106);
    ctx.fillStyle = '#23262f';
    ctx.font = '500 62px "Graphik Web"';
    ctx.textAlign = 'center';
    ctx.fillText(text, 384, 78, 720);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    const sign = new Mesh(
      new PlaneGeometry(0.15, 0.0219).rotateX(-0.75),
      new MeshBasicMaterial({ map: texture }),
    );
    sign.scale.setScalar(1 / scale);
    sign.position.set(0, 0.004 / scale, 0.12 / scale);
    return sign;
  }

  update() {
    const { position } =
      sceneStore.theatre.sheets[this.parent.prettyName].sequence;
    if (position === this.lastPosition) return;
    this.lastPosition = position;
    for (const { group, show } of this.items) {
      const [start, done, leave = Infinity, gone = Infinity] = show;
      const enter = MathUtils.clamp((position - start) / (done - start), 0, 1);
      const exit =
        leave === Infinity
          ? 0
          : MathUtils.clamp((position - leave) / (gone - leave), 0, 1);
      group.setBuild(enter * (1 - exit));
    }
  }
}
