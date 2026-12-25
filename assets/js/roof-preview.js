const canvas = document.querySelector('#roof-model');
const ctx = canvas.getContext('2d');
const form = document.querySelector('#dimensions');
let roof;
let yaw = -0.63;

function startPreview({ Vector3, Euler }) {
  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    ctx.scale(ratio, ratio);
    const { width, a, b, cover } = roof;
    const hip = roof.shape === 'hip';
    const valid = [width, a, b].every(Number.isSafeInteger) && width > 0 && a > 0 && b >= 0
      && (!hip || (roof.depth > 0 && roof.depth <= width && a > roof.depth / 2));
    document.querySelector('#no-model').hidden = valid;
    document.querySelector('.tools').hidden = !valid;
    if (!valid) return;

    // A shared illustrative ridge height preserves both measured slope lengths.
    const rise = hip ? Math.sqrt(a ** 2 - (roof.depth / 2) ** 2) : Math.min(a, b || a) * 0.36;
    const front = hip ? roof.depth / 2 : Math.sqrt(a ** 2 - rise ** 2);
    const back = hip ? front : b ? Math.sqrt(b ** 2 - rise ** 2) : 0;
    const depth = front + back;
    const height = Math.min(width, depth) * .36;
    const rotation = new Euler(.59, yaw, 0, 'XYZ');
    function point(x, y, z) {
      return new Vector3(x - width / 2, y, z - (front - back) / 2).applyEuler(rotation);
    }
    const corners = [0, width].flatMap(x => [
      point(x, 0, front), point(x, rise, 0), point(x, 0, -back),
      point(x, -height, front), point(x, -height, -back)
    ]);
    function bounds(key) {
      const values = corners.map(v => v[key]);
      return [Math.min(...values), Math.max(...values)];
    }
    const [x0, x1] = bounds('x'), [y0, y1] = bounds('y');
    const scale = Math.min((w - 94) / (x1 - x0), (h - 78) / (y1 - y0));
    function project(x, y, z) {
      const p = point(x, y, z);
      return [w / 2 + (p.x - (x0 + x1) / 2) * scale, h / 2 - (p.y - (y0 + y1) / 2) * scale];
    }
    function path(points, fill, stroke, weight = 1) {
      ctx.beginPath();
      for (const p of points) ctx.lineTo(...p);
      if (fill) {
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = weight;
        ctx.stroke();
      }
    }
    const span = (y,z) => [project(0,y,z),project(width,y,z)];
    const base = [...span(-height,front), ...span(-height,-back).reverse()];
    ctx.shadowColor = '#0d254450';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 9;
    path(base, '#b4c3d6');
    ctx.shadowColor = 'transparent';
    const near = Math.cos(yaw) >= 0;
    const side = Math.sin(yaw) <= 0 ? width : 0;
    const eave = near ? front : -back;
    const top = !near && !b && !hip ? rise : 0;
    path([...span(top,eave), ...span(-height,eave).reverse()], '#e0e8f1','#9eb1ca');
    path([[0,front],[hip ? 0 : rise,0],[0,-back],[-height,-back],[-height,front]].map(([y,z]) => project(side,y,z)), '#b9cbe0','#98aec8');
    const inset = hip ? front : 0;
    const ridge = [project(inset,rise,0), project(width-inset,rise,0)];
    const faces = [];
    function panel(size, end, color, xyz) {
      const mid = point(...xyz(size/2, end/2));
      faces.push({ size, end, color, xyz, distance: mid.z });
    }
    panel(width, front, '#356aa3', (x,z) => [x,0,z]);
    if (b || hip) panel(width, -back, '#204b82', (x,z) => [x,0,z]);
    if (hip) {
      panel(depth, 0, '#4979a8', (z,x) => [x,0,z-front]);
      panel(depth, width, '#295884', (z,x) => [x,0,z-front]);
    }
    for (const { size, end, color, xyz } of faces.sort((l,r) => l.distance - r.distance)) {
      const isEnd = hip && (end === 0 || end === width);
      const edge = u => project(...xyz(u,end));
      const peak = u => {
        const t = hip ? Math.min(1, u/inset, (size-u)/inset) : 1;
        return isEnd ? project(end ? width - t*inset : t*inset, rise*t, u-front)
          : project(u,rise*t,end*(1-t));
      };
      const upper = isEnd ? [peak(size/2)] : ridge;
      path([...upper,edge(size),edge(0)],color,'#112f56',2);
      const ribs = Math.min(100, Math.max(4, Math.round(size / (cover || 760) * 4)));
      for (let i = 1; i < ribs; i++) {
        const u = size * i / ribs;
        const line = [peak(u),edge(u)];
        path(line, null, '#092b505e', 2.6);
        path(line, null, '#b1d7ff99', .9);
      }
      path([edge(0),edge(size)], null, '#193959', 3);
    }
    path(ridge, null, '#92b4d9', 3);

    function dimension(p, q, label) {
      const x = (p[0]+q[0])/2, y = (p[1]+q[1])/2;
      const angle = Math.atan2(q[1]-p[1], q[0]-p[0]);
      const offset = Math.sign((y-h/2)*Math.cos(angle) - (x-w/2)*Math.sin(angle)) * 20;
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(angle);
      ctx.translate(0,offset);
      const edge = Math.hypot(q[1]-p[1],q[0]-p[0])/2;
      path([[-edge,0],[edge,0]],null,'#ac1e36');
      for (const end of [-edge,edge]) path([[end,-5],[end,5]],null,'#ac1e36',1.5);
      if (Math.abs(angle)>Math.PI/2) ctx.rotate(Math.PI);
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'center';
      const size = ctx.measureText(label).width + 12;
      ctx.fillStyle = '#fff';
      ctx.fillRect(-size/2,-10,size,20);
      ctx.fillStyle = '#99243b';
      ctx.fillText(label,0,4);
      ctx.restore();
    }
    const label = (key, mm) => key + ' ' + (mm / 1000).toFixed(2) + ' m';
    dimension(...span(-height,eave), label('W',width));
    if (hip) {
      dimension(project(side,-height,front),project(side,-height,-back),label('D',depth));
      dimension(project(width/2,rise,0),project(width/2,0,eave),label('A',a));
    } else {
      dimension(project(side,rise,0),project(side,0,front),label('A',a));
      if (b) dimension(project(side,rise,0),project(side,0,-back),label('B',b));
    }
  }

  form.addEventListener('roofchange', event => {
    roof = event.detail;
    draw();
  });
  updateRoof();
  new ResizeObserver(draw).observe(canvas);
  let lastX;
  canvas.onpointerdown = event => {
    if (!event.isPrimary) return;
    lastX = event.clientX;
    canvas.setPointerCapture(event.pointerId);
  };
  canvas.onpointermove = event => {
    if (!event.isPrimary || !canvas.hasPointerCapture(event.pointerId)) return;
    yaw += (event.clientX - lastX) * .012;
    lastX = event.clientX;
    draw();
  };
  document.querySelector('#left').onclick = () => { yaw -= Math.PI/6; draw(); };
  document.querySelector('#right').onclick = () => { yaw += Math.PI/6; draw(); };
  document.querySelector('#home-view').onclick = () => { yaw = -.63; draw(); };
}

import('../../vendor/three/three.core.min.js').then(startPreview).catch(() => {
  canvas.hidden = true;
  document.querySelector('#no-model').hidden = true;
  document.querySelector('.tools').hidden = true;
  document.querySelector('#fallback').hidden = false;
});
