window.createScopeModel = function createScopeModel(studio) {
  const T = window.THREE;
  if (!T) return;
  const canvas = studio.querySelector(".scope-scene");
  let renderer;
  try {
    renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:true});
  } catch { return; }
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(36,1,.04,80);
  const body = new T.Group();
  scene.add(body);
  const mat = (color, metalness=.12, roughness=.52) => new T.MeshStandardMaterial({color,metalness,roughness});
  const enamel=mat(0xe3dfcb,.06,.46), metal=mat(0x77958b,.26,.43), graphite=mat(0x283733), rubber=mat(0x131b19,0,.85), chrome=mat(0xe4e6dc,.78,.22), orange=mat(0xdf692b);
  // Fine stippling catches the light on the painted metal enclosure.
  const grit=new Uint8Array(128*128);
  let seed=215;
  for(let i=0;i<grit.length;i++) {
    seed=(1664525*seed+1013904223)>>>0;
    grit[i]=seed>>>24;
  }
  const texture=new T.DataTexture(grit,128,128,T.RedFormat);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.repeat.set(3,3);
  texture.magFilter=texture.minFilter=T.LinearFilter;
  texture.needsUpdate=true;
  metal.bumpMap=enamel.bumpMap=texture;
  metal.bumpScale=enamel.bumpScale=.00036;

  const studioLights=new T.Scene();
  studioLights.background=new T.Color(0x70796e);
  for(const [x,y,z,w,h] of [[-4,4,4,4,3],[4,2,-2,2,5],[0,6,0,5,2]]){
    const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(3.2,3.1,2.9)}));
    panel.position.set(x,y,z);panel.lookAt(0,0,0);studioLights.add(panel);
  }
  const filter=new T.PMREMGenerator(renderer);
  scene.environment=filter.fromScene(studioLights,.05).texture;
  filter.dispose();
  function mesh(geometry,material,x,y,z,parent=body) {
    const part=new T.Mesh(geometry,material);
    part.position.set(x,y,z);
    parent.add(part);
    return part;
  }
  function box(w,h,d,x,y,z,material) {
    return mesh(new T.BoxGeometry(w,h,d),material,x,y,z);
  }
  function outlineFor(w,h,r) {
    const outline=new T.Shape();
    const a=w/2,b=h/2;
    outline.moveTo(-a+r,-b);
    outline.lineTo(a-r,-b);outline.quadraticCurveTo(a,-b,a,-b+r);
    outline.lineTo(a,b-r);outline.quadraticCurveTo(a,b,a-r,b);
    outline.lineTo(-a+r,b);outline.quadraticCurveTo(-a,b,-a,b-r);
    outline.lineTo(-a,-b+r);outline.quadraticCurveTo(-a,-b,-a+r,-b);
    return outline;
  }
  function casework(w,h,d,r,x,y,z,material) {
    const outline=outlineFor(w,h,r);
    const bevel=w>5.7 && d>.1 ? .055 : .025;
    return mesh(new T.ExtrudeGeometry(outline,{depth:d,bevelEnabled:true,bevelSegments:5,bevelSize:bevel,bevelThickness:.025,curveSegments:10}),material,x,y,z);
  }
  function cylinder(radius,depth,x,y,z,material) {
    const part=mesh(new T.CylinderGeometry(radius,radius,depth,40),material,x,y,z);
    part.rotation.x=Math.PI/2;
    return part;
  }
  function legend(text,x,y,w,h,color="#27362b") {
    const plate=document.createElement("canvas");
    plate.width=768; plate.height=120;
    const ctx=plate.getContext("2d");
    ctx.fillStyle=color;ctx.font="bold 88px monospace";ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillText(text,384,62,730);
    const texture=new T.CanvasTexture(plate);
    texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    const material=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false});
    return mesh(new T.PlaneGeometry(w,h),material,x,y,1.15);
  }

  casework(5.64,3.09,2.06,.19,0,0,-1.22,metal);
  casework(5.68,3.13,.065,.18,0,0,.84,rubber);
  casework(5.49,2.97,.075,.13,0,0,-1.32,graphite);
  for(let i=0;i<16;i++){
    box(1.98,.046,.045,1.24,-.82+i*.115,-1.367,metal);
  }
  for(const x of [-2.53,2.53]) for(const y of [-1.29,1.29]){
    cylinder(.062,.04,x,y,-1.365,chrome);
    box(.07,.012,.012,x,y,-1.39,rubber);
  }
  const rearPlate=casework(1.98,.65,.035,.035,-1.22,.49,-1.407,enamel);
  const nameplate=legend("HA / 02",-1.22,.58,1.22,.16);
  nameplate.rotation.y=Math.PI;nameplate.position.z=rearPlate.position.z-.035;
  const serial=legend("HAMZEH AL-NSOUR",-1.22,.36,1.57,.099);
  serial.rotation.y=Math.PI;serial.position.z=nameplate.position.z;
  box(.71,.48,.09,-1.65,-.69,-1.385,rubber);
  for(const x of [-1.83,-1.47,-1.65]) box(.054,.12,.09,x,x===-1.65?-.60:-.75,-1.455,chrome);
  // Folded carry handle and its two metal pivots.
  for(const x of [-1.23,1.23]) {
    casework(.22,.23,.22,.045,x,1.65,-.38,chrome);
    box(.18,.25,.18,x,1.78,-.27,graphite);
  }
  casework(2.64,.17,.2,.075,0,1.91,-.38,graphite);
  casework(5.78,3.22,.18,.18,0,0,.91,enamel);
  casework(4.24,2.91,.02,.16,-.59,0,1.108,metal);
  casework(4.16,2.83,.043,.16,-.59,0,1.13,graphite);
  casework(4.04,2.71,.013,.13,-.59,0,1.16,rubber);
  // A flared cowl around the tube, with distinct enamel and rubber edges.
  function rim(width,height,openingWidth,openingHeight,z,depth,finish){
    const profile=outlineFor(width,height,.24);
    profile.holes.push(outlineFor(openingWidth,openingHeight,.21));
    const geometry=new T.ExtrudeGeometry(profile,{depth,bevelSegments:5,
      bevelThickness:.018,bevelSize:.014,curveSegments:14});
    mesh(geometry,finish,-.59,0,z);
  }
  rim(4.28,2.97,4.025,2.69,1.15,.104,rubber);
  rim(4.29,2.98,4.09,2.76,1.235,.105,graphite);
  rim(4.31,3,4.16,2.83,1.335,.05,metal);
  for(const x of [-2.2,2.2]) for(const z of [-.85,.7]) box(.58,.18,.53,x,-1.7,z,rubber);
  for(let i=0;i<13;i++) {
    for(const side of [-1,1]){
      box(.014,.74,.046,side*2.875,.44,-.92+i*.122,rubber);
      box(.46,.014,.046,side*2.32,1.6,-.92+i*.122,rubber);
    }
  }
  for(const x of [-2.69,2.69]) for(const y of [-1.43,1.43]) {
    cylinder(.045,.04,x,y,1.12,chrome);
    box(.049,.009,.009,x,y,1.146,graphite);
  }
  casework(.96,.21,.013,.022,2.08,1.23,1.106,graphite);
  legend("HA / 02",2.08,1.23,1.05,.19,"#f4f1de");
  box(.99,.022,.012,2.08,1.07,1.124,orange);
  cylinder(.057,.025,2.72,1.22,1.13,rubber);
  cylinder(.039,.029,2.72,1.22,1.145,new T.MeshBasicMaterial({color:0xa3ff78}));
  legend("OSCILLOSCOPE",2.07,.96,1.08,.12);
  legend("TIME / DIV",2.07,.72,1,.123);
  const knob=cylinder(.274,.22,2.07,.22,1.22,graphite);
  const roller=new T.Group();
  roller.position.copy(knob.position);body.add(roller);
  roller.attach(knob);
  cylinder(.318,.034,2.07,.22,1.134,chrome);
  for(let i=-5;i<=5;i++){
    const angle=i*.45;
    box(.012,i%2===0?.062:.035,.012,2.07+.369*Math.sin(angle),.22+.369*Math.cos(angle),1.127,graphite).rotation.z=-angle;
  }
  const ridges=new T.InstancedMesh(new T.CylinderGeometry(.022,.022,.17,12),rubber,24);
  const ridgeTransform=new T.Matrix4();
  for(let i=0;i<24;i++){
    const angle=i*Math.PI/12;
    ridgeTransform.makeRotationX(Math.PI/2);
    ridgeTransform.setPosition(.263*Math.cos(angle),.263*Math.sin(angle),0);
    ridges.setMatrixAt(i,ridgeTransform);
  }
  roller.add(ridges);
  const needle=box(.026,.15,.01,2.07,.34,1.339,enamel);
  roller.attach(needle);
  casework(.67,.31,.035,.055,2.07,-.56,1.109,rubber);
  legend("CHANNEL",2.07,-.28,1,.124);
  const key=casework(.58,.21,.08,.03,2.07,-.56,1.1,orange);
  for(const x of [1.83,2.33]){
    cylinder(.137,.15,x,-1.06,1.17,chrome);
    cylinder(.093,.036,x,-1.06,1.26,rubber);
    cylinder(.036,.04,x,-1.06,1.279,chrome);
  }
  const points=[[1.83,-1.06,1.29],[1.83,-1.06,1.63],[1.86,-1.35,1.94],[1.7,-1.76,2.11],[.95,-1.765,2.39],[.48,-1.76,2.21],[.28,-1.76,1.94]];
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),60,.033,9,false),graphite,0,0,0);
  const probe=box(.13,.1,.62,.23,-1.74,1.68,graphite);
  probe.rotation.y=.22;
  box(.027,.03,.23,.14,-1.74,1.28,chrome);
  scene.add(new T.HemisphereLight(0xfffcf7,0x87928d,1.45));
  const light=new T.DirectionalLight(0xfff2d1,2.25);
  light.position.set(-3,6,5);scene.add(light);
  const fill=new T.DirectionalLight(0xd8f7ed,1.2);
  fill.position.set(4,2,-3);scene.add(fill);
  const shadow=document.createElement("canvas");
  shadow.width=shadow.height=256;
  const ctx=shadow.getContext("2d"), gradient=ctx.createRadialGradient(128,128,10,128,128,128);
  gradient.addColorStop(0,"#172e23aa");gradient.addColorStop(.58,"#21362966");gradient.addColorStop(1,"#21362900");
  ctx.fillStyle=gradient;ctx.fillRect(0,0,256,256);
  const base=mesh(new T.PlaneGeometry(8.8,5.2),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadow),transparent:true,depthWrite:false}),0,-1.79,0);
  base.rotation.x=-Math.PI/2;
  function contactShadow(x,z,w,d,opacity) {
    const material=base.material.clone();
    material.opacity=opacity;
    const patch=mesh(new T.PlaneGeometry(w,d),material,x,-1.788,z);
    patch.rotation.x=-Math.PI/2;
  }
  contactShadow(0,0,7.5,3.9,.95);
  contactShadow(1,2,2.6,.91,.44);
  for(const x of [-2.2,2.2])for(const z of [-.85,.7])contactShadow(x,z,1.6,1.2,1);
  // The fasteners, vents and sockets never move relative to the housing.
  // Submit one mesh per finish while keeping the key and the roller independent.
  body.updateMatrixWorld(true);
  const finishes=new Map();
  for(const part of [...body.children]){
    if(!part.isMesh || part===key || part.material.transparent)continue;
    const geometry=part.geometry.index?part.geometry.toNonIndexed():part.geometry.clone();
    geometry.applyMatrix4(part.matrix);
    const group=finishes.get(part.material) || [];
    group.push(geometry);
    finishes.set(part.material,group);
    body.remove(part);
    part.geometry.dispose();
  }
  for(const [finish,parts] of finishes){
    const merged=new T.BufferGeometry();
    for(const name of ["position","normal","uv"]){
      const attributes=parts.map(part=>part.getAttribute(name));
      const data=new Float32Array(attributes.reduce((sum,attr)=>sum+attr.array.length,0));
      let offset=0;
      for(const attr of attributes){data.set(attr.array,offset);offset+=attr.array.length;}
      merged.setAttribute(name,new T.BufferAttribute(data,attributes[0].itemSize));
    }
    parts.forEach(part=>part.dispose());
    body.add(new T.Mesh(merged,finish));
  }
  const screen=studio.querySelector(".display"), dial=studio.querySelector(".dial"), channel=studio.querySelector(".channel");
  // The HTML display covers this area. Write depth before shading the chassis.
  const mask=mesh(new T.ShapeGeometry(outlineFor(3.89,2.55,.52)),new T.MeshBasicMaterial({colorWrite:false}),-.59,0,1.2);
  mask.renderOrder=-100;
  const world=new T.Matrix4(), projection=new T.Matrix4(), projectedSurface=new T.Matrix4();
  let viewportWidth=0,viewportHeight=0;
  // Apply the camera projection to the interactive HTML surface in the screen bezel.
  function surface(element,cx,cy,z,physicalWidth,physicalHeight,width,height) {
    world.makeScale(physicalWidth/width,-physicalHeight/height,1);
    world.setPosition(cx-physicalWidth/2,cy+physicalHeight/2,z);
    const e=projectedSurface.multiplyMatrices(projection,world).elements;
    const matrix=[];
    for(let col=0;col<4;col++){
      const i=col*4;
      matrix.push((e[i]+e[i+3])*viewportWidth/2,(-e[i+1]+e[i+3])*viewportHeight/2,col===2?1:0,e[i+3]);
    }
    element.style.transform="matrix3d("+matrix.join(",")+")";
  }
  let current=0,frame=0,last=0,instant=false,onSlide;
  let position=0,destination=0,speed=0;
  // Preserve velocity across wheel events using the exact critically damped response.
  function advanceScroll(seconds){
    const error=position-destination;
    if(instant || (Math.abs(error)<.012 && Math.abs(speed)<.25)){
      position=destination;
      speed=0;
      return;
    }
    const rate=14;
    const decay=Math.exp(-rate*seconds);
    const slope=speed+rate*error;
    position=destination+(error+slope*seconds)*decay;
    speed=(speed-rate*slope*seconds)*decay;
  }
  let firstPaint;
  const ready=new Promise(resolve=>{firstPaint=resolve;});
  let yawOffset=0,pitchOffset=0,desiredYaw=0,desiredPitch=0,drag;
  let knobAngle=0,buttonDepth=0,buttonTarget=0,releaseTime=0;
  const hint=document.createElement("button");
  hint.className="scope-reset";
  hint.textContent="Reset view";
  hint.hidden=true;
  studio.append(hint);
  function resetOrbit(){
    yawOffset=Math.atan2(Math.sin(yawOffset),Math.cos(yawOffset));
    desiredYaw=0;
    desiredPitch=0;
    hint.hidden=true;schedule();
  }
  hint.addEventListener("click",resetOrbit);
  studio.addEventListener("pointerdown",event=>{
    if(current<.94||event.button!==0||event.target.closest("button,input,a,form"))return;
    if(drag || !event.isPrimary)return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,yaw:yawOffset,pitch:pitchOffset,pending:event.pointerType==="touch"};
    if(drag.pending)return;
    desiredYaw=yawOffset;
    desiredPitch=pitchOffset;
    studio.setPointerCapture(event.pointerId);
    studio.classList.add("turning");
    event.preventDefault();
  });
  studio.addEventListener("pointermove",event=>{
    if(drag?.id!==event.pointerId)return;
    if(drag.pending){
      const dx=Math.abs(event.clientX-drag.x),dy=Math.abs(event.clientY-drag.y);
      if(Math.max(dx,dy)<7)return;
      if(dy>=dx){drag=null;return;}
      drag.pending=false;
      studio.setPointerCapture(event.pointerId);
      studio.classList.add("turning");
    }
    const sensitivity=Math.PI/Math.min(viewportWidth*.62,viewportHeight*.77);
    desiredYaw=drag.yaw-(event.clientX-drag.x)*sensitivity;
    desiredPitch=T.MathUtils.clamp(drag.pitch+(event.clientY-drag.y)*2.3/viewportHeight,-.2,.65);
    hint.hidden=false;schedule();
  });
  function endDrag(event){
    if(event.type==="lostpointercapture" && event.target!==studio)return;
    if(drag?.id===event.pointerId){drag=null;studio.classList.remove("turning");}
  }
  for(const type of ["pointerup","pointercancel","lostpointercapture"])studio.addEventListener(type,endDrag);
  const span=2*Math.tan(Math.PI/10);
  function render(time) {
    frame=0;
    const dt=last ? T.MathUtils.clamp(time-last,1,50) : 1000/60;
    last=time;
    advanceScroll(dt/1000);
    const smooth=T.MathUtils.smoothstep;
    current=smooth(position,0,86);
    const slide=smooth(position,90,151);
    const crossing=smooth(position,196,271);
    const second=smooth(position,329,379);
    const approach=(a,b,tau=54)=>instant||Math.abs(a-b)<.0004?b:b+(a-b)*Math.exp(-dt/tau);
    yawOffset=approach(yawOffset,desiredYaw,drag?18:42);
    pitchOffset=approach(pitchOffset,desiredPitch,drag?18:42);
    roller.rotation.z=approach(roller.rotation.z,knobAngle);
    if(time>=releaseTime)buttonTarget=0;
    buttonDepth=approach(buttonDepth,buttonTarget);
    key.position.z=1.10-buttonDepth;
    studio.classList.toggle("can-turn",current>=.94);
    const w=studio.clientWidth,h=studio.clientHeight,a=w/h;
    viewportWidth=w;viewportHeight=h;
    const density=Math.min(devicePixelRatio,1.75,Math.sqrt((w<=850?950000:1650000)/(w*h)));
    if(renderer.getPixelRatio()!==density) renderer.setPixelRatio(density);
    if(canvas.clientWidth!==w || canvas.width!==Math.floor(w*renderer.getPixelRatio()) || canvas.height!==Math.floor(h*renderer.getPixelRatio())) renderer.setSize(w,h,false);
    const stacked=w<=850;
    const shiftX=stacked?0:w*.244;
    const shiftY=stacked?h/2-Math.min(215,Math.max(92,h*.19)):0;
    camera.setViewOffset(w,h,shiftX*slide*(1-2*crossing),shiftY*slide,w,h);
    const opening=Math.max(4.32/a,2.30)/span;
    studio.style.setProperty("--case-light",smooth(current,.1,.5));
    const end=Math.max(7.9/(a*span),6.55/span);
    const look=new T.Vector3(-.59*(1-current),-.32*current,1.2-.9*current);
    const readingDistance=stacked
      ? Math.max(end,6.9*h/(span*Math.min(430,Math.max(185,h*.39))))
      : Math.max(end,14.9/(a*span));
    const radius=opening*Math.pow(end/opening,current)*Math.pow(readingDistance/end,slide);
    const reveal=T.MathUtils.smoothstep(current,.13,.96);
    const inspect=T.MathUtils.smoothstep(current,.55,.94);
    const yaw=.49*reveal+yawOffset*inspect-.87*slide+.78*crossing-.23*second;
    const pitch=.24*reveal+pitchOffset*inspect-.065*slide;
    camera.position.set(look.x+radius*Math.sin(yaw)*Math.cos(pitch),look.y+radius*Math.sin(pitch),look.z+radius*Math.cos(yaw)*Math.cos(pitch));
    camera.lookAt(look);camera.updateMatrixWorld();
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    surface(screen,-.59,0,1.2,4,2.66,800,532);
    surface(dial,2.07,.22,1.35,.63,.63,64,64);
    surface(channel,2.07,-.56,1.22-buttonDepth,.73,.33,80,36);
    const frontVisible=camera.position.z>1.36;
    mask.visible=frontVisible;
    screen.style.visibility=frontVisible?"visible":"hidden";
    for(const item of [dial,channel]) item.style.visibility=frontVisible?"visible":"hidden";
    const content=screen.firstElementChild;
    // Keep the same phosphor layout throughout the camera move.
    const contentWidth=Math.min(800,opening*span*a*200)+"px";
    const contentHeight=Math.min(532,opening*span*200)+"px";
    if(content.style.width!==contentWidth)content.style.width=contentWidth;
    if(content.style.height!==contentHeight)content.style.height=contentHeight;
    renderer.render(scene,camera);
    onSlide?.(slide,crossing,second);
    firstPaint();
    if(position!==destination||speed!==0||yawOffset!==desiredYaw||pitchOffset!==desiredPitch||
      roller.rotation.z!==knobAngle||buttonDepth!==buttonTarget||time<releaseTime)frame=requestAnimationFrame(render);
    else last=0;
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(render);}
  studio.classList.add("modeled");
  return {
    ready,
    setView(next,reduced,callback){
      if(next===destination && instant===reduced && viewportWidth===studio.clientWidth &&
        viewportHeight===studio.clientHeight)return;
      if(drag && next!==destination)endDrag({pointerId:drag.id});
      if(!hint.hidden && Math.abs(next-destination)>.05)resetOrbit();
      onSlide=callback;
      if(!viewportWidth || reduced || instant!==reduced){position=next;speed=0;}
      destination=next;
      instant=reduced;
      schedule();
    },
    setFrequency(f){knobAngle=-(f-2)*.9;schedule();},
    setChannel(c){
      key.material=c===1?orange:metal;
      buttonTarget=.067;releaseTime=performance.now()+150;schedule();
    }
  };
};
