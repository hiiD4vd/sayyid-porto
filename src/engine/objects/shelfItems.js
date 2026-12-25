import {
  BoxGeometry,
  CylinderGeometry,
  EdgesGeometry,
  Float32BufferAttribute,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { edgesOf } from './meshTools.js';
import { helmet } from './toolModels.js';

// Top of the cabinet and the front of the books, next to the mesh origin.
const BASE = -0.06;
const FRONT = 0.07;

/**
 * Puts project folders, books and a helmet where the template kept its logo
 * cubes. The mesh stays, so it keeps the light and ink of the room.
 */
export function dressShelf(mesh) {
  const solids = [];
  const lines = [];
  const add = (geometry, crease = 35) => {
    const solid = geometry.index ? geometry.toNonIndexed() : geometry;
    solid.clearGroups();
    solids.push(solid);
    if (crease) lines.push(edgesOf(geometry, crease));
  };
  /** Box from its left edge, standing on y, with its face at z. */
  const box = (x, y, z, w, h, d) =>
    add(new BoxGeometry(w, h, d).translate(x + w / 2, y + h / 2, z - d / 2));

  // Project folders: a label and a finger hole on every spine.
  [0.262, 0.262, 0.262].forEach((h, i) => {
    const x = -0.08 + i * 0.053;
    const z = FRONT - (i === 1 ? 0.012 : 0);
    box(x, BASE, z, 0.051, h, 0.19);
    box(x + 0.01, BASE + 0.13, z + 0.002, 0.031, 0.095, 0.002);
    add(
      new CylinderGeometry(0.011, 0.011, 0.002, 20)
        .rotateX(Math.PI / 2)
        .translate(x + 0.0255, BASE + 0.05, z + 0.001),
    );
  });
  // Books, each with two bands on its spine.
  let x = 0.082;
  [
    [0.024, 0.215, 0.15],
    [0.034, 0.19, 0.16],
    [0.02, 0.228, 0.15],
  ].forEach(([w, h, d], i) => {
    const z = FRONT - 0.006 - i * 0.004;
    box(x, BASE, z, w, h, d);
    [0.16, 0.8].forEach((at) =>
      box(x, BASE + h * at, z + 0.0015, w, 0.012, 0.0015),
    );
    x += w + 0.001;
  });
  // Two books lying down carry the helmet.
  box(0.176, BASE, FRONT + 0.005, 0.2, 0.034, 0.16);
  box(0.186, BASE + 0.034, FRONT - 0.004, 0.178, 0.026, 0.145);
  const seat = (geometry) =>
    geometry
      .scale(0.068, 0.068, 0.068)
      .rotateY(-0.5)
      .translate(0.275, BASE + 0.07, FRONT - 0.085);
  helmet().forEach(({ geometry, crease }) => add(seat(geometry), crease));
  // The round shell has no edges of its own: draw its outline from the front.
  const arc = [];
  const steps = 32;
  for (let i = 0; i < steps; i++)
    for (const step of [i, i + 1]) {
      const angle = (step / steps) * Math.PI;
      // The widest section of the shell, seen along the view.
      const [side, up] = [Math.cos(angle), Math.sin(angle)];
      const k = 1.005 / Math.hypot(Math.cos(0.5) / 0.98, Math.sin(0.5) / 1.2);
      arc.push(side * k * Math.cos(0.5), up * 0.985, -side * k * Math.sin(0.5));
    }
  const outline = new EdgesGeometry();
  outline.setAttribute('position', new Float32BufferAttribute(arc, 3));
  lines.push(seat(outline));

  mesh.geometry = mergeGeometries(solids);
  mesh.geometry.setAttribute('uv1', mesh.geometry.attributes.uv.clone());
  const ink = mesh.children.find((child) => child.isLineSegments);
  if (ink) ink.geometry = mergeGeometries(lines);
}
