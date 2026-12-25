import * as T from '../../vendor/three/three.module.min.js';
import { mergeGeometries } from '../../vendor/three/BufferGeometryUtils.js';

// Metres, Y up. The garage faces +Z and the ridge runs along Z.
export function buildHouse(scene) {
  const group = () => {
    const g = new T.Group();
    scene.add(g);
    return g;
  };
  const site = group(), shell = group(), frame = group(), truss = group(), roof = group(), solar = group(), shutter = group();
  const parts = [roof, truss, shutter, solar];
  const mat = (color, metalness = 0, roughness = .65) => new T.MeshStandardMaterial({color, metalness, roughness});
  const wall = mat(0xf8f5ea), trim = mat(0x263340), base = mat(0xc0c6cc), black = mat(0x17212e);
  const steel = mat(0xb9c9d7,.32,.33), bright = mat(0xe6eef4,.28,.3), glass = mat(0x3b6076,.28,.18);
  const timber = mat(0xb57240), paint = mat(0xffffff,.2,.36), leaves = mat(0x547246);
  const mesh = (parent, geometry, material, x, y, z) => {
    const m = new T.Mesh(geometry,material);
    m.position.set(x,y,z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  function box(parent,material,x,y,z,w,h,d) {
    return mesh(parent,new T.BoxGeometry(w,h,d),material,x,y,z);
  }
  function beam(parent, material, a, b, width, depth) {
    const start = new T.Vector3(...a), end = new T.Vector3(...b);
    const mid = start.clone().lerp(end,.5);
    const m = box(parent,material,mid.x,mid.y,mid.z,start.distanceTo(end),width,depth);
    m.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),end.sub(start).normalize());
    return m;
  }
  box(site,base,0,-.18,.45,11.6,.28,10.7);
  box(site,mat(0xe4e4df),0,-.05,.45,11.62,.08,10.72);
  box(site,mat(0x939fa5),0,.025,0,9.24,.08,8.24);
  for(let i=0;i<5;i++) box(site,base,-3.95+i*.94,.012,4.94,.92,.045,1.82);
  for(let i=0;i<3;i++) box(site,wall,1.4,.016,4.38+i*.56,1.85,.06,.5);
  for(const x of [-5.12,5.12]) {
    box(site,mat(0x72875a),x,.026,-.2,.94,.1,8.9);
    for(let j=0;j<8;j++){
      const bush = mesh(site,new T.IcosahedronGeometry(.4,1),leaves,x,.24,j*1.08-3.96);
      bush.scale.set(.94,1+.24*Math.cos(j),1.23);
    }
  }
  // Recessed garage and glazed entrance.
  box(shell,wall,0,1.68,-3.91,9,3.3,.18);
  for(const x of [-4.41,4.41,.12]) box(shell,wall,x,1.68,0,.18,3.3,8);
  box(shell,wall,2.27,1.68,3.8,4.46,3.3,.25);
  box(shell,wall,-4.22,1.68,3.9,.56,3.3,.2);
  box(shell,wall,-.17,1.68,3.9,.68,3.3,.2);
  box(shell,wall,-2.22,3.02,3.9,3.62,.6,.2);
  box(shell,black,-2.22,1.38,-3.78,4.24,2.76,.04);
  box(shell,trim,-2.22,2.96,4.05,3.8,.4,.38);
  for(const x of [-4,-.45]) box(shell,trim,x,1.45,4.03,.12,2.84,.15);
  for(let i=0;i<34;i++) box(shell,timber,.33+i*.121,1.62,3.97,.093,3.12,.1);
  box(shell,trim,2.35,2.83,4.23,4.24,.12,1);
  function glazing(x,z,w,y,h,side=false) {
    const pane=(m,offset,dy,width,height,depth)=>side
      ? box(shell,m,x+depth/2,y+dy,z+offset,depth,height,width)
      : box(shell,m,x+offset,y+dy,z+depth/2,width,height,depth);
    pane(trim,0,0,w,h,.09);
    pane(glass,0,0,w-.14,h-.14,.11);
    for(let i=1;i<Math.ceil(w);i++) pane(black,w*(i/Math.ceil(w)-.5),0,.045,h,.14);
    pane(black,0,h*.29,w,.05,.14);
  }
  glazing(1.42,4.01,1.64,1.36,2.6);
  glazing(3.53,4.01,1.51,1.66,1.75);
  box(shell,bright,1.61,1.24,4.21,.04,.63,.05);
  for(const z of [-2.14,1.58]) {
    glazing(4.5,z,2.5,1.62,1.69,true);
    box(shell,trim,4.68,2.54,z,.46,.08,2.83);
    box(shell,base,4.58,.75,z,.22,.09,2.72);
    box(shell,trim,-4.52,2.24,z,.09,.78,2.86);
    box(shell,glass,-4.58,2.24,z,.06,.63,2.7);
  }
  for(const z of [-4,4]) {
    const shape = new T.Shape();
    shape.moveTo(-4.5,3.3);shape.lineTo(0,5.25);shape.lineTo(4.5,3.3);shape.closePath();
    const gable = mesh(shell,new T.ExtrudeGeometry(shape,{depth:.08,bevelEnabled:false}),wall,0,0,z-.04);
    gable.material.side = T.DoubleSide;
    for(let i=0;i<5;i++) box(shell,trim,0,4+i*.1,z*1.015,1.25-i*.16,.055,.04);
  }
  box(shell,trim,0,3.28,0,9.16,.17,8.17);
  // TankTruss walls remain on the slab when the roof trusses lift away.
  const section = mat(0x849bb3,.36,.34);
  function post(x,z) {
    box(frame,section,x,1.68,z,.135,3.22,.135);
    box(frame,bright,x,.105,z,.23,.08,.23);
    box(frame,steel,x,3.17,z,.17,.23,.17);
  }
  for (const x of [-4.41,4.41]) {
    box(frame,section,x,3.25,0,.16,.18,7.94);
    box(frame,steel,x,.135,0,.13,.12,7.94);
    for (const z of [-3.9,-3.46,-.82,.26,2.9,3.9]) post(x,z);
    for (const z of [-2.14,1.58]) {
      // Frame around the side windows, keeping the glazed openings clear.
      const sill = x>0 ? .72 : 1.8;
      for (const y of [sill,2.57]) box(frame,steel,x,y,z,.12,.12,2.64);
      for (const offset of [-.65,0,.65]) {
        box(frame,bright,x,(sill+.15)/2,z+offset,.095,sill-.15,.095);
        box(frame,bright,x,2.91,z+offset,.095,.64,.095);
      }
    }
    for (const [a,b] of [[-.82,.26],[2.9,3.9]]) {
      beam(frame,steel,[x,.17,a],[x,3.16,b],.085,.085);
    }
  }
  for (const z of [-3.9,3.9]) box(frame,section,0,3.25,z,8.85,.18,.16);
  for (let i=-3;i<=3;i++) post(i*1.1,-3.9);
  for (const y of [.14,1.55]) box(frame,steel,0,y,-3.9,8.86,.12,.13);
  for (const side of [-1,1]) {
    beam(frame,steel,[side*4.4,.16,-3.9],[side*2.2,3.18,-3.9],.09,.09);
  }
  // Front headers span the garage, entrance and window without blocking them.
  for (const x of [-4.05,-.39,.12,.53,2.31,2.7]) post(x,3.89);
  for (const [x,w,y] of [[-2.22,3.66,2.84],[1.42,1.78,2.74],[3.55,1.7,2.62]]) {
    box(frame,section,x,y,3.89,w,.16,.14);
    for (const offset of [-.25,.25]) {
      box(frame,bright,x+w*offset,(y+3.25)/2,3.89,.09,3.25-y,.09);
    }
  }
  box(frame,steel,3.55,.72,3.89,1.7,.13,.13);
  box(frame,section,.12,3.25,0,.14,.18,7.8);
  for (const z of [-2.6,0,2.6]) post(.12,z);

  // Repeated triangular frames and continuous longitudinal purlins.
  const slope = 1.95/4.5;
  for(let z=-3.9;z<=3.91;z+=1.3) {
    box(truss,steel,0,3.41,z,9.05,.14,.14);
    for(const side of [-1,1]) {
      beam(truss,steel,[0,5.32,z],[side*4.55,3.36,z],.16,.15);
      beam(truss,bright,[0,5.28,z],[side*1.55,3.42,z],.103,.108);
      beam(truss,steel,[side*1.55,3.42,z],[side*2.65,4.18,z],.105,.11);
      beam(truss,bright,[side*2.65,4.18,z],[side*3.22,3.42,z],.09,.1);
    }
    box(truss,steel,0,4.34,z,.1,1.87,.1);
  }
  for(const side of [-1,1]) {
    for(let i=0;i<6;i++) {
      const x=.3+i*.81;
      box(truss,steel,side*x,5.42-x*slope,0,.1,.09,8.66);
    }
    const angle = -side*Math.atan(slope);
    const length = 4.97*Math.hypot(1,slope);
    for(const z of [-4.56,4.56]) {
      box(roof,paint,side*2.485,5.514-2.485*slope,z,length+.08,.25,.095).rotation.z=angle;
    }
    box(roof,trim,side*4.99,3.32,0,.15,.2,9.19);
  }
  box(roof,paint,0,5.66,0,.25,.12,9.24);
  // Cell grid is a single texture shared by all modules.
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=320;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#8294ae';ctx.fillRect(0,0,512,320);
  for(let i=0;i<10;i++) for(let j=0;j<6;j++){
    ctx.fillStyle=(i+j)%3===0?'#172d4d':'#112541';
    ctx.beginPath();ctx.roundRect(i*51.2+1,j*320/6+1,49.8,52,4);ctx.fill();
  }
  const cells=mat(0xffffff,.15,.23);
  cells.map=new T.CanvasTexture(canvas);
  cells.map.colorSpace=T.SRGBColorSpace;
  cells.map.anisotropy=4;
  for(const x of [1.05,2.15,2.85,3.94]) box(solar,steel,x,5.72-x*slope,0,.07,.12,6.47);
  for(const x of [1.58,3.38]) for(let j=-2;j<=2;j++){
    for(const [material,offset,w,d] of [[bright,.285,1.92,1.25],[cells,.33,1.85,1.18]]) {
      box(solar,material,x,5.54-x*slope+offset,j*1.29,w,.045,d).rotation.z=-Math.atan(slope);
    }
  }

  // Batch static geometry per material within each movable part.
  for(const parent of [site,shell,frame,truss,roof,solar]) {
    const batches=new Map();
    for(const child of parent.children) {
      child.updateMatrix();
      const geometry=child.geometry.index ? child.geometry.toNonIndexed() : child.geometry;
      geometry.applyMatrix4(child.matrix);
      if(!batches.has(child.material)) batches.set(child.material,[]);
      batches.get(child.material).push(geometry);
    }
    parent.clear();
    for(const [material,geometries] of batches) {
      mesh(parent,mergeGeometries(geometries),material.clone(),0,0,0);
    }
  }
  // Sweep each cross-section from ridge to eave. Flat normals retain the folds.
  // KC760B: four pitches per 760 mm of cover, 26 mm ribs. Snap-lock is illustrative.
  function sheetGeometry(count, profile) {
    const vertices=[];
    const pitch=9.12/count;
    for (const side of [-1,1]) {
      for (let i=0;i<count;i++) {
        const edge=([u,h],x)=>[side*x,5.565-x*slope+h,(i+u)*pitch-4.56];
        for (let j=1;j<profile.length;j++) {
          const a=edge(profile[j-1],0), b=edge(profile[j-1],4.97);
          const c=edge(profile[j],4.97), d=edge(profile[j],0);
          if(side===1) vertices.push(...a,...d,...c,...a,...c,...b);
          else vertices.push(...a,...b,...c,...a,...c,...d);
        }
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.computeVertexNormals();
    return geometry;
  }
  const profiles={
    kc760:sheetGeometry(48,[
      [0,.026],[.055,.026],[.15,0],[.32,0],[.35,.004],[.38,0],
      [.62,0],[.65,.004],[.68,0],[.85,0],[.945,.026],[1,.026]
    ]),
    snap:sheetGeometry(20,[
      [0,.053],[.026,.053],[.026,.04],[.012,.04],[.023,0],
      [.977,0],[.988,.04],[.974,.04],[.974,.053],[1,.053]
    ])
  };
  const roofPaint=roof.children[0].material;
  roofPaint.side=T.DoubleSide;
  const sheets=mesh(roof,profiles.kc760,roofPaint,0,0,0);
  const setProfile=key=>{ sheets.geometry=profiles[key]; };
  const doorPaint=steel.clone();
  const slats=new T.InstancedMesh(new T.BoxGeometry(3.48,.096,.06),doorPaint,27);
  slats.castShadow=slats.receiveShadow=true;
  shutter.add(slats);
  const slat=new T.Object3D();
  function roll(progress) {
    for(let i=0;i<27;i++) {
      const height=.12+i*.1+progress*2.63;
      const arc=Math.max(0,height-2.75)/.165;
      const radius=.165-.004*arc;
      slat.position.set(-2.22,Math.min(height,2.75)+radius*Math.sin(arc),3.83+radius*Math.cos(arc));
      slat.rotation.x=-arc;
      slat.updateMatrix();
      slats.setMatrixAt(i,slat.matrix);
    }
    slats.instanceMatrix.needsUpdate=true;
    slats.computeBoundingSphere();
  }
  roll(0);
  return {parts,shell,frame,roll,setProfile,doorPaint,windows:shell.children.find(m=>m.material.color.equals(glass.color)).material,paint:roofPaint};
}
