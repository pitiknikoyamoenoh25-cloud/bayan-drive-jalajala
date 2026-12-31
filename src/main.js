import * as THREE from "three";
import "./style.css";

const $ = (id) => document.getElementById(id);
const sceneHost = $("scene");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bc6d2);
scene.fog = new THREE.Fog(0x9bc6d2, 75, 230);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
sceneHost.appendChild(renderer.domElement);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 500);
const hemi = new THREE.HemisphereLight(0xdaf2ff, 0x536344, 2.0);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffefcf, 3.0);
sun.position.set(-45, 70, 30);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -85; sun.shadow.camera.right = 85;
sun.shadow.camera.top = 85; sun.shadow.camera.bottom = -85;
sun.shadow.bias = -0.0002;
scene.add(sun);

const mat = (color, roughness=0.9) => new THREE.MeshStandardMaterial({ color, roughness });
const grassMat = mat(0x638653), roadMat = mat(0x343b3d), lineMat = mat(0xe8dfbd);
const dirtMat = mat(0x92714e), concreteMat = mat(0xaaa99b);
const world = new THREE.Group(); scene.add(world);

// Rolling green terrain and lakeside horizon.
const ground = new THREE.Mesh(new THREE.PlaneGeometry(520, 520, 48, 48), grassMat);
ground.rotation.x = -Math.PI/2; ground.position.y = -0.12; ground.receiveShadow = true; world.add(ground);
const lake = new THREE.Mesh(new THREE.PlaneGeometry(210, 160), new THREE.MeshStandardMaterial({color:0x4e9fb1,roughness:.32,metalness:.08}));
lake.rotation.x=-Math.PI/2; lake.position.set(-130,-0.05,-120); world.add(lake);

// Main looping road with side branches.
const roadPoints = [
 new THREE.Vector3(-95,0,55),new THREE.Vector3(-65,0,18),new THREE.Vector3(-28,0,-8),
 new THREE.Vector3(10,0,-18),new THREE.Vector3(48,0,-5),new THREE.Vector3(83,0,28),
 new THREE.Vector3(95,0,70),new THREE.Vector3(63,0,105),new THREE.Vector3(20,0,115),
 new THREE.Vector3(-25,0,100),new THREE.Vector3(-65,0,82),new THREE.Vector3(-95,0,55)
];
const roadCurve = new THREE.CatmullRomCurve3(roadPoints, true, "catmullrom", 0.18);
function makeRoad(curve, width=11) {
 const pts=curve.getPoints(260), verts=[], indices=[];
 for(let i=0;i<pts.length;i++){
  const tangent=curve.getTangent(i/(pts.length-1)).normalize();
  const side=new THREE.Vector3(-tangent.z,0,tangent.x).normalize();
  const p=pts[i]; verts.push(p.x+side.x*width/2,.015,p.z+side.z*width/2,p.x-side.x*width/2,.015,p.z-side.z*width/2);
  if(i<pts.length-1){const n=i*2;indices.push(n,n+2,n+1,n+1,n+2,n+3);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();
 const mesh=new THREE.Mesh(g,roadMat);mesh.receiveShadow=true;world.add(mesh);
 // Dashed center markings.
 for(let i=4;i<250;i+=8){const p=curve.getPoint(i/260),t=curve.getTangent(i/260);const dash=new THREE.Mesh(new THREE.BoxGeometry(.16,.035,3.0),lineMat);dash.position.set(p.x,.06,p.z);dash.rotation.y=Math.atan2(t.x,t.z);world.add(dash);}
}
makeRoad(roadCurve);

// Smaller road branches create a village street network look.
const branchDefs=[
 [new THREE.Vector3(-65,0,18),new THREE.Vector3(-85,0,-20),new THREE.Vector3(-115,0,-48)],
 [new THREE.Vector3(10,0,-18),new THREE.Vector3(0,0,-55),new THREE.Vector3(-12,0,-90)],
 [new THREE.Vector3(63,0,105),new THREE.Vector3(85,0,132),new THREE.Vector3(115,0,145)],
 [new THREE.Vector3(-25,0,100),new THREE.Vector3(-35,0,135),new THREE.Vector3(-55,0,165)]
];
for(const pts of branchDefs) makeRoad(new THREE.CatmullRomCurve3(pts),7.5);

// Procedural tropical trees.
const trunkMat=mat(0x68452b), leafMats=[mat(0x285f3b),mat(0x397746),mat(0x4b8748)];
function tree(x,z,scale=1,palm=false){
 const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(scale);
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.22,.34,3.2,7),trunkMat);trunk.position.y=1.6;trunk.castShadow=true;g.add(trunk);
 if(palm){
  for(let i=0;i<8;i++){const a=i*Math.PI/4;const leaf=new THREE.Mesh(new THREE.ConeGeometry(.42,4.2,5),leafMats[i%3]);leaf.position.set(Math.sin(a)*1.25,3.6+Math.cos(a)*.12,Math.cos(a)*1.25);leaf.rotation.z=Math.cos(a)*.85;leaf.rotation.x=Math.sin(a)*.85;leaf.castShadow=true;g.add(leaf);}
 }else{
  for(let i=0;i<3;i++){const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.45-i*.16,1),leafMats[(i+Math.floor(x+z))%3<0?0:(i+Math.floor(x+z))%3]);crown.position.set((i-1)*.48,3.3+i*.35,(i%2)*.4);crown.scale.set(1.1,1.05,1);crown.castShadow=true;g.add(crown);}
 }
 world.add(g);
}
for(let i=0;i<120;i++){
 const x=(Math.sin(i*91.7)*.5+.5)*390-195,z=(Math.sin(i*37.1+4)*.5+.5)*390-195;
 // Keep the central road corridor clear.
 if(Math.abs(x)<110 && Math.abs(z)<125) continue;
 tree(x,z,.7+(i%5)*.12,i%4===0);
}

// Houses, sari-sari shops and civic buildings beside village roads.
const wallColors=[0xe5d6b8,0xd8c5a2,0xc7d3cb,0xd8b5a0,0xf0e8d6,0x9fb9b0];
const roofColors=[0x8a3930,0x5a5148,0x3e5964,0x9c6b37];
function house(x,z,rot=0,scale=1,shop=false){
 const group=new THREE.Group();group.position.set(x,0,z);group.rotation.y=rot;group.scale.setScalar(scale);
 const w=shop?6.2:5.0,d=shop?5.3:4.6,h=shop?3.5:3.0;
 const body=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(wallColors[Math.abs(Math.floor(x+z))%wallColors.length]));body.position.y=h/2+.15;body.castShadow=true;body.receiveShadow=true;group.add(body);
 const roof=new THREE.Mesh(new THREE.ConeGeometry(1,1,4),mat(roofColors[Math.abs(Math.floor(x*2-z))%roofColors.length]));
 roof.geometry.dispose();const rg=new THREE.BufferGeometry();
 const rv=[-w*.58,h+.12,-d*.58,w*.58,h+.12,-d*.58,w*.58,h+.12,d*.58,-w*.58,h+.12,d*.58,0,h+1.65,0];
 rg.setAttribute("position",new THREE.Float32BufferAttribute(rv,3));rg.setIndex([0,1,4,1,2,4,2,3,4,3,0,4]);rg.computeVertexNormals();
 const rm=new THREE.Mesh(rg,new THREE.MeshStandardMaterial({color:roofColors[Math.abs(Math.floor(x*2-z))%roofColors.length],roughness:.88,side:THREE.DoubleSide}));rm.castShadow=true;group.add(rm);
 const door=new THREE.Mesh(new THREE.BoxGeometry(.85,1.8,.08),mat(0x563d2d));door.position.set(0,1.05,d/2+.05);group.add(door);
 for(const sx of [-1,1]){const win=new THREE.Mesh(new THREE.BoxGeometry(.8,.75,.07),mat(0x78aeb8,.4));win.position.set(sx*1.35,1.9,d/2+.06);group.add(win);}
 if(shop){const awning=new THREE.Mesh(new THREE.BoxGeometry(w+.3,.25,1.0),mat(0x2b7780));awning.position.set(0,2.65,d/2+.45);group.add(awning);}
 world.add(group);
}
const houseSpots=[];
for(let i=0;i<62;i++){
 const t=(i+.5)/62, p=roadCurve.getPoint(t), tangent=roadCurve.getTangent(t);
 const side=new THREE.Vector3(-tangent.z,0,tangent.x);
 for(const sign of [-1,1]){
  const offset=12+(i%3)*3, x=p.x+side.x*offset*sign,z=p.z+side.z*offset*sign;
  house(x,z,Math.atan2(tangent.x,tangent.z)+(sign>0?Math.PI:0),.78+(i%4)*.1,i%9===0);
  if(i%3===0) tree(x+sign*5,z+3,.8,i%2===0);
 }
}

// Roadside props: lamp posts and small fences.
const poleMat=mat(0x4b4d48), lampMat=new THREE.MeshStandardMaterial({color:0xf4d88c,emissive:0x5d451c});
for(let i=0;i<28;i++){
 const p=roadCurve.getPoint(i/28),t=roadCurve.getTangent(i/28),s=new THREE.Vector3(-t.z,0,t.x);
 for(const side of [-1,1]){const x=p.x+s.x*7*side,z=p.z+s.z*7*side;const pole=new THREE.Mesh(new THREE.CylinderGeometry(.07,.1,4,6),poleMat);pole.position.set(x,2,z);world.add(pole);const arm=new THREE.Mesh(new THREE.BoxGeometry(.8,.08,.08),poleMat);arm.position.set(x+.35,3.9,z);world.add(arm);const bulb=new THREE.Mesh(new THREE.SphereGeometry(.16,8,8),lampMat);bulb.position.set(x+.7,3.85,z);world.add(bulb);}
}

// Detailed player vehicle.
const car=new THREE.Group();scene.add(car);
const carPaint=new THREE.MeshStandardMaterial({color:0xc52e25,metalness:.48,roughness:.3});
const glass=new THREE.MeshStandardMaterial({color:0x173447,metalness:.25,roughness:.18});
const black=mat(0x15191b), tireMat=mat(0x101214), chrome=new THREE.MeshStandardMaterial({color:0xb9c3c5,metalness:.8,roughness:.25});
const chassis=new THREE.Mesh(new THREE.BoxGeometry(2.15,.62,4.25),carPaint);chassis.position.y=.9;chassis.castShadow=true;car.add(chassis);
const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.72,.88,2.05),carPaint);cabin.position.set(0,1.58,-.12);cabin.castShadow=true;car.add(cabin);
const windshield=new THREE.Mesh(new THREE.BoxGeometry(1.56,.65,.06),glass);windshield.position.set(0,1.62,-1.17);car.add(windshield);
const rearGlass=new THREE.Mesh(new THREE.BoxGeometry(1.52,.58,.06),glass);rearGlass.position.set(0,1.63,.94);car.add(rearGlass);
for(const x of [-.89,.89])for(const z of [-1.18,.9]){const sideWin=new THREE.Mesh(new THREE.BoxGeometry(.05,.55,.83),glass);sideWin.position.set(x,1.63,z);car.add(sideWin);}
for(const x of [-.78,.78])for(const z of [-1.42,1.42]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.27,16),tireMat);wheel.rotation.z=Math.PI/2;wheel.position.set(x,.55,z);wheel.castShadow=true;car.add(wheel);}
for(const x of [-.72,.72]){const light=new THREE.Mesh(new THREE.BoxGeometry(.38,.2,.08),mat(0xffe9ae));light.position.set(x,.98,-2.15);car.add(light);const tail=new THREE.Mesh(new THREE.BoxGeometry(.36,.2,.08),mat(0xc51e19));tail.position.set(x,.98,2.15);car.add(tail);}
const bumper=new THREE.Mesh(new THREE.BoxGeometry(2.2,.18,.16),chrome);bumper.position.set(0,.62,-2.15);car.add(bumper);
car.position.set(-95,0,55);

// Destination sign marker.
const marker=new THREE.Group();scene.add(marker);
const markerPole=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,5,8),mat(0xf4cb50));markerPole.position.y=2.5;marker.add(markerPole);
const markerBall=new THREE.Mesh(new THREE.SphereGeometry(.7,16,12),new THREE.MeshStandardMaterial({color:0xffd14d,emissive:0x684300}));markerBall.position.y=5.2;marker.add(markerBall);
const destinationPositions={
 "Town Proper":[-95,55],"Bagumbong":[-68,18],"Bayugo":[-27,-8],"Lubo":[10,-18],"Paalaman":[48,-5],
 "Pagkalinawan":[83,28],"Palaypalay":[95,70],"Punta":[63,105],"Second District":[20,115],
 "Sipsipin":[-25,100],"Special District":[-65,82],"Third District":[-112,-45]
};
marker.position.set(-95,0,55);

const state={speed:0,throttle:false,brake:false,left:false,right:false,engine:false,yaw:0.68,last:performance.now(),cameraMode:0};
const cameraOffset=new THREE.Vector3(0,6.8,12.5), lookOffset=new THREE.Vector3(0,1.3,-3.5);
function toast(msg){const el=$("toast");el.textContent=msg;el.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),2600);}
function setDestination(name){
 const pos=destinationPositions[name]||destinationPositions["Town Proper"];marker.position.set(pos[0],0,pos[1]);
 $("location").textContent=name==="Town Proper"?"Jala-Jala Town Proper":`Barangay ${name}`;
 toast(`Destination set: ${name}. Explore the 3D town!`);
}
$("destination").addEventListener("change",e=>setDestination(e.target.value));
$("start").addEventListener("click",()=>{state.engine=true;$("startScreen").classList.add("hidden");$("status").textContent="ENGINE ON • FREE DRIVE";toast("Engine started. Enjoy free driving!");});
$("cameraBtn").addEventListener("click",()=>{state.cameraMode=(state.cameraMode+1)%2;$("cameraBtn").textContent=state.cameraMode?"CAMERA: WIDE":"CAMERA: FOLLOW";});
function hold(id,key){
 const el=$(id),on=e=>{e.preventDefault();state[key]=true;},off=e=>{e.preventDefault();state[key]=false;};
 el.addEventListener("pointerdown",on);["pointerup","pointercancel","pointerleave"].forEach(v=>el.addEventListener(v,off));
}
hold("gas","throttle");hold("brake","brake");hold("left","left");hold("right","right");
const keys={ArrowUp:"throttle",KeyW:"throttle",ArrowDown:"brake",KeyS:"brake",ArrowLeft:"left",KeyA:"left",ArrowRight:"right",KeyD:"right"};
window.addEventListener("keydown",e=>{if(keys[e.code]){e.preventDefault();state[keys[e.code]]=true;}});
window.addEventListener("keyup",e=>{if(keys[e.code])state[keys[e.code]]=false;});
window.addEventListener("blur",()=>{state.throttle=state.brake=state.left=state.right=false;});
function animate(now){
 requestAnimationFrame(animate);
 const dt=Math.min((now-state.last)/1000,.04);state.last=now;
 if(state.engine){
  if(state.throttle)state.speed=Math.min(82,state.speed+34*dt);
  else state.speed=Math.max(0,state.speed-10*dt);
  if(state.brake)state.speed=Math.max(-18,state.speed-48*dt);
  const steering=(state.left?1:0)-(state.right?1:0);
  const steerFactor=Math.min(Math.abs(state.speed)/18,1);
  if(steering)state.yaw+=steering*1.65*steerFactor*dt*(state.speed<0?-1:1);
  const direction=state.speed>=0?1:-1;
  car.position.x+=Math.sin(state.yaw)*state.speed/3.6*dt;
  car.position.z-=Math.cos(state.yaw)*state.speed/3.6*dt;
  car.rotation.y=-state.yaw;
 }
 $("speed").textContent=Math.round(Math.abs(state.speed));
 $("gear").textContent=state.speed<-.5?"R":state.speed>.5?"D":"N";
 const target=new THREE.Vector3(car.position.x,car.position.y,car.position.z);
 const offset=state.cameraMode?new THREE.Vector3(0,10,18):cameraOffset;
 const desired=offset.clone().applyAxisAngle(new THREE.Vector3(0,1,0),-state.yaw).add(target);
 camera.position.lerp(desired,.09);
 const look=lookOffset.clone().applyAxisAngle(new THREE.Vector3(0,1,0),-state.yaw).add(target);
 camera.lookAt(look);
 marker.rotation.y+=dt*.8;
 renderer.render(scene,camera);
}
requestAnimationFrame(animate);
function resize(){camera.aspect=window.innerWidth/window.innerHeight;camera.updateProjectionMatrix();renderer.setSize(window.innerWidth,window.innerHeight);}
window.addEventListener("resize",resize);
if("serviceWorker" in navigator && import.meta.env.PROD){window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(console.warn));}
