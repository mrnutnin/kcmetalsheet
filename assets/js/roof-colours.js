import { Euler, Vector3 } from '../../vendor/three/three.core.min.js';

// Screen approximations from the supplied Rodtank catalogue.
const colours = [
  ['#deded6','สีขาว','White'],
  ['#e9d5a6','สีครีม','Cream'],
  ['#ffce54','สีเหลือง','Yellow'],
  ['#ed6b38','สีส้ม','Orange'],
  ['#61ba4b','สีเขียวล็อกเก็ต','Locket Green'],
  ['#116147','สีเขียวเข้ม','Dark Green'],
  ['#20a7a9','สีเขียวบางจาก','Bangchak Green'],
  ['#287fba','สีฟ้าอ่อน','Light Blue'],
  ['#38393b','สีเทาเข้ม','Dark Grey'],
  ['#233e7e','สีน้ำเงิน','Blue'],
  ['#59382e','สีน้ำตาล','Brown'],
  ['#1c1c1c','สีดำ','Black'],
  ['#bd3439','สีแดงสด','Bright Red'],
  ['#703033','สีแดงมะขาม','Tamarind Red'],
  ['#b9bec6','สีซิงค์','Zinc']
];
const section = document.querySelector('#roof-colours');
const canvas = section.querySelector('canvas');
const angle = section.querySelector('input');
const palette = section.querySelector('#palette');
const name = section.querySelector('.colour-name');
let current = 12;

const buttons = colours.map(([hex, th, en], i) => {
  const button = document.createElement('button');
  button.style.setProperty('--paint', hex);
  button.dataset.nameTh = th;
  button.dataset.nameEn = en;
  button.title = th + ' / ' + en;
  button.setAttribute('aria-label', button.title);
  button.onclick = () => select(i);
  palette.append(button);
  return button;
});

function select(index) {
  const direction = Math.sign(index-current);
  current = (index + colours.length) % colours.length;
  buttons.forEach((button,i) => button.setAttribute('aria-pressed', i === current));
  const [,th,en] = colours[current];
  const heading = name.querySelector('h3');
  const sub = name.querySelector('span');
  Object.assign(heading.dataset, {th,en});
  Object.assign(sub.dataset, {th:en,en:th});
  const lang = document.documentElement.lang;
  heading.textContent = heading.dataset[lang];
  sub.textContent = sub.dataset[lang];
  name.querySelector('small').textContent = String(current+1).padStart(2,'0') + ' / ' + colours.length;
  draw();
  if (direction && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    canvas.animate([
      {transform:'translateX('+direction*10+'%)', opacity:.3},
      {transform:'translateX(0)', opacity:1}
    ], {duration:220, easing:'ease-out'});
  }
}

// Project the folded sheet into a 2D canvas, keeping the house as the only WebGL context.
function draw() {
  const ctx = canvas.getContext('2d');
  const rotation = new Euler(.72, angle.valueAsNumber * Math.PI/180, 0);
  const profile = [[0,.13],[.06,.13],[.15,0],[.32,0],[.35,.018],[.38,0],
    [.62,0],[.65,.018],[.68,0],[.85,0],[.94,.13],[1,.13]];
  const faces = [];
  const light = new Vector3(-.55,.85,.25).normalize();
  for (let rib=0; rib<4; rib++) {
    for (let i=1; i<profile.length; i++) {
      const [x,y] = profile[i-1], [u,v] = profile[i];
      const normal = new Vector3(y-v,u-x,0).normalize().applyEuler(rotation);
      const points = [[x,y,-2.75],[u,v,-2.75],[u,v,2.75],[x,y,2.75]]
        .map(([a,b,z]) => new Vector3(rib+a-2,b,z).applyEuler(rotation));
      faces.push({points, shade: normal.dot(light), depth: points[0].z+points[2].z});
    }
  }
  ctx.clearRect(0,0,1200,680);
  const hex = colours[current][0];
  const rgb = hex.slice(1).match(/../g).map(c => parseInt(c,16));
  for (const {points,shade} of faces.sort((a,b)=>a.depth-b.depth)) {
    const gradient = ctx.createLinearGradient(260,0,900,680);
    for (const [stop,gloss] of [[0,30],[.32,2],[.56,19],[1,-10]]) {
      const channels = rgb.map(c => Math.round(c*(.54+.54*shade)+gloss));
      gradient.addColorStop(stop,'rgb('+channels.join(',')+')');
    }
    ctx.beginPath();
    for (const p of points) {
      const scale = 1260/(10-p.z);
      ctx.lineTo(600+p.x*scale,285-p.y*scale);
    }
    ctx.closePath();
    ctx.fillStyle = ctx.strokeStyle = gradient;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fill();
  }
}

angle.oninput = draw;
section.querySelector('#prev-colour').onclick = () => select(current-1);
section.querySelector('#next-colour').onclick = () => select(current+1);
let startX;
canvas.onpointerdown = event => {
  if (!event.isPrimary) return;
  startX = event.clientX;
  canvas.setPointerCapture(event.pointerId);
};
canvas.onpointerup = event => {
  if (!event.isPrimary || !canvas.hasPointerCapture(event.pointerId)) return;
  const dx = event.clientX-startX;
  if (Math.abs(dx)>30) select(current-Math.sign(dx));
};
select(current);
