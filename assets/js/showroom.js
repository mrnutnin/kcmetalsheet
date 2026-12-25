const viewer = document.querySelector('.viewer');
const find = selector => viewer.querySelector(selector);
const all = selector => [...viewer.querySelectorAll(selector)];
const loading = find('.loading');

// A catalogue jump may arrive before the lazy-loaded house is ready.
const tryColour = document.querySelector('#roof-colours a');
let pendingColour;
let previewColour = button => { pendingColour = button; };
tryColour.onclick = () => {
  const button = document.querySelector('#palette [aria-pressed=true]');
  if (button) previewColour(button);
};

const observer = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  observer.disconnect();
  init().catch(error => {
    console.warn('3D preview unavailable', error);
    const fallback = document.createElement('a');
    fallback.href = '#products';
    fallback.dataset.th = 'ไม่สามารถเปิดโมเดล 3D ได้ ดูภาพผลิตภัณฑ์แทน →';
    fallback.dataset.en = '3D unavailable. View product images →';
    fallback.textContent = fallback.dataset[document.documentElement.lang];
    viewer.replaceChildren(fallback);
    viewer.style.display = 'block';
    viewer.style.padding = '32px';
  });
}, {rootMargin:'150px'});
observer.observe(viewer);

async function init() {
  const [T,{OrbitControls},{buildHouse},{createEnergy}] = await Promise.all([
    import('../../vendor/three/three.module.min.js'),
    import('../../vendor/three/OrbitControls.js'),
    import('./building.js'),
    import('./solar.js')
  ]);
  const canvas=find('canvas'), stage=find('.scene');
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(32,1,.1,160);
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=false;
  controls.minPolarAngle=.12;
  controls.maxPolarAngle=Math.PI*.49;
  controls.autoRotateSpeed=.56;
  controls.zoomSpeed=.7;
  const light=new T.DirectionalLight(0xfff4dd,2.35);
  light.position.set(-7,15,9);
  light.castShadow=true;
  light.shadow.mapSize.set(1024,1024);
  Object.assign(light.shadow.camera,{left:-11,right:11,top:12,bottom:-10,near:.2,far:48});
  light.shadow.normalBias=.025;
  light.shadow.bias=-.0003;
  const sky=new T.HemisphereLight(0xf4f8ff,0xd8dce6,1.85);
  scene.add(light,sky);
  const fill=new T.DirectionalLight(0xe6f0ff,1.15);
  fill.position.set(9,5,-4);
  scene.add(fill);
  const ground=new T.Mesh(new T.PlaneGeometry(100,100),new T.ShadowMaterial({opacity:.14}));
  ground.rotation.x=-Math.PI/2;
  ground.position.y=-.33;
  ground.receiveShadow=true;
  scene.add(ground);
  const {parts,shell,frame:wallFrame,paint,doorPaint,setProfile,roll,windows}=buildHouse(scene);
  const [roof,truss,shutter,solar]=parts;
  const pins=all('.pin'), buttons=all('.part-list button');
  const modes=all('[data-mode]'), toggle=find('#shutter-toggle');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const spin=find('#spin');
  const anchors=[[-3.7,4.01,.2],[.45,4.18,4.14],[-2.22,1.42,4.1],[2.55,4.86,-.4]].map(p=>new T.Vector3(...p));
  const target=new T.Vector3(), position=new T.Vector3();
  const orbit=new T.Spherical(), destination=new T.Spherical();
  const ray=new T.Raycaster(), point=new T.Vector3();
  const views=[
    [[0,3.05,0],[-.62,.88,1],20.5],
    [[0,1.8,0],[.68,.38,1],23],
    [[-1.8,1.68,4],[.32,.2,1],10],
    [[2.1,4.2,0],[1,1.48,.47],16]
  ];
  let mode='home', selected=-1, open=false, rotating=!reduced;
  let split=0, xray=0, door=0, moving=false, active=false, frame=0, last=0;
  let width=1,height=1,idleUntil=0;
  const energy=createEnergy({viewer,scene,light,sky,fill,windows,renderer,requestDraw,reduced});
  function setSpin(value) {
    rotating=value;
    spin.setAttribute('aria-pressed',String(value));
    spin.firstElementChild.className=value?'fa fa-pause':'fa fa-play';
    requestDraw();
  }
  function frameView(immediate=false) {
    const exploded=mode==='split';
    const [center,angle,distance]=mode==='energy' ? [[.6,2.25,.45],[1.12,.74,.8],26] : selected>=0 ? views[selected] :
      [[0,exploded?4.1:1.38,0],[.72,.58,1],exploded?34:25];
    const scale=Math.max(1,(exploded?1.04:1.38)/camera.aspect);
    controls.minDistance=6;
    controls.maxDistance=55*scale;
    target.set(...center);
    position.set(...angle).normalize().multiplyScalar(distance*scale).add(target);
    // Interpolate around the building, including when selecting the opposite facade.
    orbit.setFromVector3(camera.position.clone().sub(controls.target));
    destination.setFromVector3(position.clone().sub(target));
    const turn=destination.theta-orbit.theta;
    destination.theta=orbit.theta+Math.atan2(Math.sin(turn),Math.cos(turn));
    moving=!immediate&&!reduced;
    if(!moving) {
      camera.position.copy(position);
      controls.target.copy(target);
    }
    requestDraw();
  }
  function choose(next,index=-1) {
    mode=next;
    energy.enable(mode==='energy');
    selected=index;
    setSpin(false);
    modes.forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
    buttons.forEach((b,i)=>{
      b.setAttribute('aria-pressed',i===index);
      pins[i].setAttribute('aria-pressed',i===index);
    });
    all('.part-info p').forEach((p,i)=>p.hidden=i!==Math.max(index,0));
    find('#roof-profiles').hidden=index>0;
    find('#paint-picker').hidden=index>0 && index!==2;
    showPaint();
    toggle.hidden=index!==2;
    find('#roof-estimate').hidden=index!==0;
    const detail=find('.config a');
    detail.href=index<0?'#products':'#product-'+(index+1);
    frameView();
  }
  modes.forEach(b=>b.onclick=()=>choose(b.dataset.mode,b.dataset.mode==='xray'?1:b.dataset.mode==='energy'?3:-1));
  const selectPart=i=>choose(i===1?'xray':i===3?'energy':'home',i);
  buttons.forEach((b,i)=>b.onclick=pins[i].onclick=()=>selectPart(i));
  function setDoor(value) {
    open=value;
    const label=toggle.firstElementChild;
    label.dataset.th=value?'ปิดประตู':'เปิดประตู';
    label.dataset.en=value?'Close shutter':'Open shutter';
    label.textContent=label.dataset[document.documentElement.lang];
    requestDraw();
  }
  toggle.onclick=()=>setDoor(!open);
  const profiles=all('#roof-profiles button');
  function selectProfile(button) {
    setProfile(button.dataset.profile);
    profiles.forEach(b=>b.setAttribute('aria-pressed',b===button));
    renderer.shadowMap.needsUpdate=true;
    requestDraw();
  }
  profiles.forEach(b=>b.onclick=()=>selectProfile(b));

  const swatches=all('.swatches button');
  const colours=new Map();
  function showPaint() {
    const doorSelected=selected===2;
    const button=colours.get(doorSelected?doorPaint:paint);
    const lang=document.documentElement.lang;
    swatches.forEach(b=>b.setAttribute('aria-pressed',b===button));
    const targetLabel=find('#paint-target');
    targetLabel.dataset.th=doorSelected?'สีประตูม้วน':'สีหลังคา';
    targetLabel.dataset.en=doorSelected?'Shutter colour':'Roof colour';
    targetLabel.textContent=targetLabel.dataset[lang];
    const label=find('#paint-label');
    label.dataset.th=button.dataset.nameTh;
    label.dataset.en=button.dataset.nameEn;
    label.textContent=label.dataset[lang];
  }
  function applyPaint(material,button) {
    colours.set(material,button);
    material.color.set(button.style.getPropertyValue('--paint'));
    const zinc=button===swatches[0] || button.dataset.nameEn==='Zinc';
    material.metalness=zinc ? .38 : .2;
    material.roughness=zinc ? .28 : .4;
  }
  function resetFinishes() {
    selectProfile(profiles[0]);
    applyPaint(paint,swatches[0]);
    applyPaint(doorPaint,swatches[0]);
    showPaint();
  }
  resetFinishes();
  swatches.forEach(button=>button.onclick=()=>{
    applyPaint(selected===2?doorPaint:paint,button);
    showPaint();
    requestDraw();
  });
  previewColour=button=>{
    applyPaint(paint,button);
    choose('home',0);
  };
  spin.onclick=()=>{idleUntil=0;setSpin(!rotating)};
  find('#reset-view').onclick=()=>{
    choose('home');
    energy.reset();
    resetFinishes();
    setDoor(false);
  };
  const expand=find('#expand-view');
  function updateExpand() {
    const full=document.fullscreenElement===viewer||viewer.classList.contains('expanded');
    expand.firstElementChild.className=full?'fa fa-compress':'fa fa-expand';
    expand.setAttribute('aria-pressed',String(full));
  }
  expand.onclick=async()=>{
    if(document.fullscreenElement) return document.exitFullscreen();
    if(!viewer.classList.contains('expanded')&&viewer.requestFullscreen) {
      try { await viewer.requestFullscreen(); return; } catch { /* use CSS on mobile */ }
    }
    viewer.classList.toggle('expanded');
    updateExpand();
  };
  document.addEventListener('fullscreenchange',updateExpand);
  find('#roof-estimate').onclick=()=>{
    if(document.fullscreenElement===viewer || viewer.classList.contains('expanded')) expand.click();
  };
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape') {
      viewer.classList.remove('expanded');
      updateExpand();
    }
  });

  let down;
  controls.addEventListener('start',()=>{moving=false;idleUntil=Infinity;});
  controls.addEventListener('end',()=>{idleUntil=performance.now()+5500;requestDraw()});
  controls.addEventListener('change',requestDraw);
  canvas.addEventListener('pointerdown',e=>{down=e.isPrimary?[e.clientX,e.clientY]:null});
  canvas.addEventListener('pointerup',e=>{
    if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5) return;
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera({x:(e.clientX-rect.left)*2/width-1,y:1-(e.clientY-rect.top)*2/height},camera);
    const hit=ray.intersectObjects(mode==='xray'?[truss,wallFrame]:[...parts,wallFrame,...(mode==='split'?[]:[shell])],true)[0];
    if(!hit) return;
    const index=hit.object.parent===wallFrame?1:parts.indexOf(hit.object.parent);
    if(index===2&&selected===2) setDoor(!open);
    else if(index>=0) selectPart(index);
  });
  function fade(group,opacity) {
    for(const object of group.children) {
      const material=object.material;
      if(material.transparent!==(opacity<1)) {
        material.transparent=opacity<1;
        material.depthWrite=opacity===1;
        material.needsUpdate=true;
      }
      object.visible=opacity>0;
      material.opacity=opacity;
      object.castShadow=opacity===1;
    }
  }
  function markers() {
    const occupied=[];
    pins.forEach((pin,i)=>{
      point.copy(anchors[i]).add(parts[i].position).project(camera);
      const x=(1+point.x)*width/2;
      let y=(1-point.y)*height/2;
      const gap=width<480?30:36;
      if(i===1 && occupied.some(p=>Math.hypot(x-p.x,y-p.y)<gap)) y+=gap*.65;
      pin.hidden=selected>=0 || point.z>1 || x<18 || x>width-18 || y<18 || y>height-18 ||
        (i===2&&camera.position.z<4) || (i===3&&camera.position.x< -4) ||
        occupied.some(p=>Math.hypot(x-p.x,y-p.y)<gap);
      if(pin.hidden) return;
      occupied.push({x,y});
      pin.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)';
    });
  }
  function requestDraw() {
    if(active&&!frame) frame=requestAnimationFrame(draw);
  }
  function draw(now) {
    frame=0;
    if(!active) return;
    const seconds=last ? Math.max(0,(now-last)/1000) : 0;
    const dt=Math.min(seconds,.055);
    last=now;
    const k=reduced?1:1-Math.exp(-dt*7);
    if(moving) {
      orbit.theta+=(destination.theta-orbit.theta)*k;
      orbit.phi+=(destination.phi-orbit.phi)*k;
      orbit.radius+=(destination.radius-orbit.radius)*k;
      controls.target.lerp(target,k);
      camera.position.setFromSpherical(orbit).add(controls.target);
      if(camera.position.distanceTo(position)<.01) moving=false;
    }
    const approach=(value,goal)=>Math.abs(value-goal)<.001?goal:value+(goal-value)*k;
    if (split!==Number(mode==='split') || xray!==Number(mode==='xray') || door!==Number(open)) {
      renderer.shadowMap.needsUpdate=true;
    }
    const previousSplit=split;
    split=approach(split,Number(mode==='split'));
    const opacity=approach(xray,Number(mode==='xray'));
    if(opacity!==xray || previousSplit!==split){
      xray=opacity;
      fade(shell,Math.max(0,1-xray-split));
      fade(shutter,1-xray);
      fade(roof,1-xray);
      fade(solar,1-xray);
    }
    truss.position.y=split*1.65;
    roof.position.y=split*4.1;
    solar.position.y=split*6.4;
    shutter.position.z=split*2.1;
    if(door!==Number(open)) {
      const delta=reduced?1:dt*.85;
      door=open?Math.min(1,door+delta):Math.max(0,door-delta);
      roll(door);
    }
    controls.autoRotate=rotating&&!moving&&now>=idleUntil;
    controls.update(dt);
    const animateEnergy=energy.tick(seconds);
    renderer.render(scene,camera);
    markers();
    loading.hidden=true;
    if(animateEnergy||(rotating&&idleUntil!==Infinity)||moving||door!==Number(open)||split!==Number(mode==='split')||xray!==Number(mode==='xray')) requestDraw();
  }
  new ResizeObserver(()=>{
    width=stage.clientWidth;
    height=stage.clientHeight;
    if(!width||!height) return;
    renderer.setSize(width,height,false);
    camera.aspect=width/height;
    camera.updateProjectionMatrix();
    frameView(true);
  }).observe(stage);
  new IntersectionObserver(([entry])=>{
    active=entry.isIntersecting;
    last=0;
    requestDraw();
  }).observe(stage);
  idleUntil=performance.now()+5000;
  setSpin(rotating);
  function openSolar() {
    if(location.hash==='#solar') choose('energy',3);
  }
  window.addEventListener('hashchange',openSolar);
  document.querySelector('#product-4 a[href="#solar"]').addEventListener('click',openSolar);
  openSolar();
  if(pendingColour) previewColour(pendingColour);
}
