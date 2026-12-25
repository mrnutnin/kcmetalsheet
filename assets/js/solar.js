import * as T from '../../vendor/three/three.module.min.js';

// Five-minute intervals. The optional 5 kWh battery starts empty at midnight.
// Charge/discharge is capped at 2 kW. No export or battery losses in this demo.
export function simulateDay(capacity, weather, battery) {
  let stored=0;
  return Array.from({length:289},(_,step)=>{
    const hour=step/12;
    const sun=hour>6 && hour<18 ? Math.sin((hour-6)*Math.PI/12) : 0;
    const pv=capacity*.85*weather*sun;
    const balance=pv-2.5;
    const charge=battery ? Math.max(-stored*12,-2,Math.min(balance,2,(5-stored)*12)) : 0;
    const grid=Math.max(0,charge-balance);
    const surplus=Math.max(0,balance-charge);
    const result={hour,sun,pv,charge,grid,surplus,stored};
    stored=Math.max(0,Math.min(5,stored+charge/12));
    return result;
  });
}

export function createEnergy({viewer,scene,light,sky,fill,windows,renderer,requestDraw,reduced}) {
  const find=selector=>viewer.querySelector(selector);
  const time=find('#solar-time'), play=find('#day-play');
  const capacity=find('#capacity'), weather=find('#weather'), battery=find('#battery');
  const orb=find('.sky-orb'), panel=find('.energy-panel');
  const equipment=new T.Group();
  equipment.visible=false;
  scene.add(equipment);
  function unit(x,y,z,w,h,d,colour) {
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:colour}));
    mesh.position.set(x,y,z);
    equipment.add(mesh);
    return mesh;
  }
  // Inverter and storage on the side wall, with a freestanding utility meter.
  unit(4.69,2.14,3.43,.34,.84,.79,0xf2f5fc);
  unit(4.88,2.2,3.43,.05,.26,.63,0x10213c);
  const casing=unit(4.85,.64,3.43,.59,1.07,.99,0xe5ecf3);
  const meter=unit(5.23,1.03,5.17,.5,.66,.43,0x525e70);
  unit(5.23,.42,5.17,.14,.84,.14,0x49596a);
  unit(5.23,1.12,5.4,.33,.19,.04,0xcfe3ee);
  const flows=[];
  function route(colour,coords) {
    const path=new T.CurvePath();
    const points=coords.map(x=>new T.Vector3(...x));
    for(let i=1;i<points.length;i++) path.add(new T.LineCurve3(points[i-1],points[i]));
    const tube=new T.Mesh(new T.TubeGeometry(path,64,.035,6,false),new T.MeshBasicMaterial({color:colour}));
    const dots=[];
    for(let i=0;i<Math.ceil(path.getLength()/1.25);i++) {
      const dot=new T.Mesh(new T.SphereGeometry(.075,8,6),new T.MeshBasicMaterial({color:0xffffff}));
      dots.push(dot);
      tube.add(dot);
    }
    equipment.add(tube);
    const flow={path,tube,dots,reverse:false};
    flows.push(flow);
    return flow;
  }
  const pvLine=route(0xffca22,[[2.6,4.94,2.6],[4.98,3.87,2.6],[5.12,3.87,3.43],[5.12,2.2,3.43],[4.9,2.2,3.43]]);
  route(0x249aff,[[4.82,2.12,3.63],[4.82,2.12,4.43],[3.6,2.12,4.43],[3.6,2.12,4.1]]);
  const storeLine=route(0x00d590,[[4.97,2.1,3.42],[5.2,2.1,3.42],[5.2,.68,3.42],[5.12,.68,3.42]]);
  const gridLine=route(0xff8224,[[5.23,1.39,5.17],[5.23,1.66,5.17],[5.23,1.66,3.68],[4.94,1.66,3.68],[4.94,2.12,3.68]]);
  const drops=new Float32Array(420*3);
  for(let i=0;i<drops.length;i+=3) {
    drops[i]=Math.random()*15-7.5;
    drops[i+1]=Math.random()*11;
    drops[i+2]=Math.random()*15-7.5;
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(drops,3));
  const rain=new T.Points(geometry,new T.PointsMaterial({color:0xd4edff,transparent:true,opacity:.8,size:.05}));
  rain.frustumCulled=false;
  equipment.add(rain);

  let day, playing=false, elapsed=0, phase=0;
  const format=value=>value.toFixed(2)+' kW';
  function update() {
    const minute=Number(time.value);
    const {hour,sun,pv,charge,stored,grid,surplus}=day[minute/5];
    const skyFactor=Number(weather.value);
    const clock=String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0');
    find('#solar-clock').textContent=clock;
    time.setAttribute('aria-valuetext',clock);
    find('#pv-power').textContent=pv.toFixed(2);
    find('#pv-meter').max=Number(capacity.value);
    find('#pv-meter').value=pv;
    find('#grid-power').textContent=format(grid);
    find('#surplus-power').textContent=format(surplus);
    const state=find('#battery-state');
    state.parentElement.hidden=!battery.checked;
    const percent=' · '+Math.round(stored*20)+'%';
    state.dataset.th=(charge>.001?'ชาร์จ':charge<-.001?'จ่ายไฟ':'แบตเตอรี่')+percent;
    state.dataset.en=(charge>.001?'Charging':charge<-.001?'Discharging':'Battery')+percent;
    state.textContent=state.dataset[document.documentElement.lang];
    find('#battery-power').textContent=format(Math.abs(charge));
    casing.visible=battery.checked;
    pvLine.tube.visible=pv>0;
    gridLine.tube.visible=grid>.001;
    storeLine.tube.visible=Math.abs(charge)>.001;
    storeLine.reverse=charge<0;
    meter.material.emissive.set(grid>.001?0x573008:0);
    const angle=(hour-6)*Math.PI/12;
    const daylight=T.MathUtils.smoothstep(hour,5,7)*(1-T.MathUtils.smoothstep(hour,17,19));
    const brightness=daylight*(.55+.45*skyFactor);
    light.position.set(15*Math.cos(angle),Math.max(.5,16*sun),5);
    light.intensity=2.65*sun*skyFactor;
    light.castShadow=sun>.05;
    light.color.set(0xffae62).lerp(new T.Color(0xfff6ed),sun);
    sky.intensity=.32+brightness*1.6;
    fill.intensity=.22+brightness*.75;
    windows.emissive.set(0xffa93d).multiplyScalar(1-daylight);
    const tint=new T.Color(0x142447).lerp(new T.Color(0xffb37d),daylight);
    tint.lerp(new T.Color(0x8aceff),sun).lerp(new T.Color(0x8498ac),(1-skyFactor)*daylight);
    viewer.style.setProperty('--sky','#'+tint.getHexString());
    viewer.style.setProperty('--horizon','#'+new T.Color(0x263858).lerp(new T.Color(0xecf4ff),brightness).getHexString());
    viewer.style.setProperty('--ink',brightness>.56?'#10234b':'white');
    orb.hidden=sun===0||skyFactor<.35;
    orb.style.left=(10+80*(hour-6)/12)+'%';
    orb.style.top=(42-34*sun)+'%';
    orb.style.opacity=skyFactor;
    rain.visible=skyFactor<.35;
    renderer.shadowMap.needsUpdate=true;
    requestDraw();
  }
  function recalculate() {
    day=simulateDay(Number(capacity.value),Number(weather.value),battery.checked);
    update();
  }
  function setPlaying(value) {
    playing=value;
    play.setAttribute('aria-pressed',String(value));
    play.firstElementChild.className=value?'fa fa-pause':'fa fa-play';
    requestDraw();
  }
  play.onclick=()=>{
    if(!playing && (elapsed>=30 || elapsed===0)) {
      elapsed=0;
      time.value=0;
      update();
    }
    setPlaying(!playing);
  };
  time.oninput=()=>{
    setPlaying(false);
    elapsed=Number(time.value)/48;
    update();
  };
  for(const input of [capacity,weather,battery]) input.onchange=recalculate;
  function enable(on) {
    if(equipment.visible===on) return;
    viewer.classList.toggle('solar-mode',on);
    equipment.visible=on;
    panel.hidden=find('.timeline').hidden=!on;
    find('.config').hidden=on;
    if(on) return recalculate();
    setPlaying(false);
    orb.hidden=true;
    light.castShadow=true;
    light.position.set(-7,15,9);
    light.color.set(0xfff4dd);
    light.intensity=2.35;
    sky.intensity=1.85;
    fill.intensity=1.15;
    windows.emissive.set(0);
    renderer.shadowMap.needsUpdate=true;
  }
  function tick(dt) {
    if(!equipment.visible) return false;
    if(playing) {
      elapsed=Math.min(30,elapsed+dt);
      const next=Math.floor(elapsed*48/5)*5;
      if(next!==Number(time.value)) {
        time.value=next;
        update();
      }
      if(elapsed===30) setPlaying(false);
    }
    if(!reduced) phase+=dt;
    for(const {tube,path,dots,reverse} of flows) {
      if(!tube.visible) continue;
      dots.forEach((dot,i)=>{
        const step=(phase*1.75/path.getLength()+i/dots.length)%1;
        path.getPoint(reverse?1-step:step,dot.position);
      });
    }
    if(rain.visible&&!reduced) {
      for(let i=1;i<drops.length;i+=3) drops[i]=(drops[i]+11-8*dt)%11;
      geometry.attributes.position.needsUpdate=true;
    }
    return playing||!reduced;
  }
  function reset() {
    elapsed=0;
    time.value=720;
    capacity.value='5';
    weather.value='1';
    battery.checked=true;
    setPlaying(false);
    if(equipment.visible) recalculate();
  }
  return {enable,tick,reset};
}
