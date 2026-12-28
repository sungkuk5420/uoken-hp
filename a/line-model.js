import * as THREE from '../vendor/three/three.module.min.js';
import { buildReal } from '../real/building-real.js';
import { plan } from '../data.js';
import { wash } from './plates.js';

const FINE = /^(board|deck|clapboard|tread|steel)/;

export function lineModel(canvas, { onLost }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const cutZ = new THREE.Plane(new THREE.Vector3(0, 0, -1), 30), cutH = new THREE.Plane(new THREE.Vector3(0, -1, 0), 14), cutX = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 60);
  renderer.clippingPlanes = [cutZ, cutH, cutX];
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 400), real = buildReal(plan, { props: false });
  real.repaint((name, hex) => hex && new THREE.MeshBasicMaterial({ color: wash(hex), vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  const lines = { bold: [], fine: [] };
  for (const m of real.meshes) {
    const c = m.geometry.attributes.color;
    for (let i = 0; i < c.array.length; i++) c.array[i] = 1 - (1 - c.array[i]) * 0.45;
    const e = new THREE.EdgesGeometry(m.geometry, 15);
    lines[FINE.test(m.userData.material) ? 'fine' : 'bold'].push(e.attributes.position.array);
    e.dispose();
  }
  for (const [key, opacity] of [['bold', 0.62], ['fine', 0.2]]) {
    const all = new Float32Array(lines[key].reduce((n, a) => n + a.length, 0)); let at = 0;
    for (const a of lines[key]) { all.set(a, at); at += a.length; }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(all, 3));
    scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#2b2a28', transparent: true, opacity })));
  }
  scene.add(real.group);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); onLost(); });
  let W = 1, H = 1;
  return {
    resize(w, h) { W = w; H = h; renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false); },
    draw([az, el, zoom, tx, ty, tz, z, h, x]) {
      const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180, k = 2 * Math.exp(zoom);
      cutZ.constant = z; cutH.constant = h; cutX.constant = x;
      cam.left = -W / k; cam.right = W / k; cam.top = H / k; cam.bottom = -H / k;
      cam.up.set(-Math.sin(e) * Math.cos(a), Math.cos(e), -Math.sin(e) * Math.sin(a));
      cam.position.set(tx + 150 * Math.cos(e) * Math.cos(a), ty + 150 * Math.sin(e), tz + 150 * Math.cos(e) * Math.sin(a));
      cam.lookAt(tx, ty, tz);
      cam.updateProjectionMatrix();
      renderer.render(scene, cam);
    },
  };
}
