import { buildServiceFrontage } from './ServiceFrontage';
import { buildAvenueGardens, lawPosters } from './LawAvenue';
import { guard } from './Guard.ts';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { treeFactory, noiseField } from './Nature.ts';
import { gatePiers, gateLanes, pierDepth, pierRear, cabinCenter, cabinDepth, cabinFront, cabinWidth, tileSize, tileEdge, kerbEdge, lawPath, servicePath, wallPath, lawEnd, fenceRuns, avenue, parkPaths, buildings, roads, paths, parking, pentagons, lawns, outline, trees, fountain, gateX, lawFenceX, cabinLeft, cabinRear } from './campus.ts';
import { StaticInstances } from './StaticInstances.ts';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';

const material = (color: string, roughness = 0.82, metalness = 0): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

function createBoxes(instances: StaticInstances, world: RAPIER.World) {
  const cube = new THREE.BoxGeometry();
  const paint = material('#ffffff');
  const transform = new THREE.Object3D();
  return (size: [number, number, number], position: [number, number, number],
          finish: string | THREE.Material, collision = false, tilt = 0) => {
    transform.position.set(...position);
    transform.scale.set(...size);
    transform.rotation.z = tilt;
    if (typeof finish === 'string') {
      instances.add(cube, paint, transform, new THREE.Color(finish), collision);
    } else {
      instances.add(cube, finish, transform, undefined, collision);
    }
    if (collision) {
      const [w,h,d] = size;
      world.createCollider(RAPIER.ColliderDesc.cuboid(w/2,h/2,d/2)
        .setTranslation(...position).setFriction(0.8), world.createRigidBody(RAPIER.RigidBodyDesc.fixed()));
    }
  };
}

// Poly Haven CC0 texture sets. Only the albedo contains sRGB colour data.
function surface(name: string, x: number, y: number, tint = '#ffffff') {
  const loader = new THREE.TextureLoader();
  function load(channel: string) {
    const map = loader.load('../shared/textures/' + name + '_' + channel + '_1k.jpg');
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(x, y);
    map.anisotropy = 4;
    return map;
  }
  const map = load('diff');
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({
    color: tint, map, roughnessMap: load('rough'), normalMap: load('nor_gl'),
    normalScale: new THREE.Vector2(0.8, 0.8)
  });
}

function signTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Unable to create AGC sign texture.');
  c.fillStyle = '#191a1d';
  c.fillRect(0, 0, 1024, 1024);
  c.save();
  c.translate(512, 512);
  c.fillStyle = '#213982';
  c.beginPath();
  c.moveTo(-44, -286); c.lineTo(0, -390); c.lineTo(44, -286); c.closePath(); c.fill();
  c.fillStyle = '#bb342b';
  c.fillRect(-28, -278, 56, 20);
  c.fillStyle = '#e8e4dc';
  c.textAlign = 'center';
  c.font = '700 105px Arial, sans-serif';
  c.fillText('AMRITSAR', 0, -90);
  c.fillText('GROUP OF', 0, 20);
  c.fillText('COLLEGES', 0, 130);
  c.restore();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function palmFactory(instances: StaticInstances, world: RAPIER.World) {
  const trunkMaterial = material('#66513b', 0.92);
  const trunkGeometry = new THREE.CylinderGeometry(0.22, 0.42, 1, 8, 1);
  const trunk = new THREE.Object3D();
  const frond = new THREE.Object3D();
  const spine = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(), new THREE.Vector3(1.485, 2.2, 0), new THREE.Vector3(3.3, -2.1, 0),
  );
  const rib = new THREE.TubeGeometry(spine, 9, 0.035, 4, false);
  const placeTrunk = (x: number, z: number, height: number) => {
    trunk.position.set(x, height / 2, z);
    trunk.scale.y = height;
    instances.add(trunkGeometry, trunkMaterial, trunk, undefined, true);
    world.createCollider(
      RAPIER.ColliderDesc.cylinder(height / 2, 0.35).setTranslation(x, height / 2, z),
      world.createRigidBody(RAPIER.RigidBodyDesc.fixed()),
    );
  };
  const leafMaterial = material('#ffffff', 0.9);
  const leafTipMaterial = material('#73862a', 0.9);
  const leafletGeometry = new THREE.ConeGeometry(0.052, 1, 4);
  const leafDummy = new THREE.Object3D();
  const colors = [new THREE.Color('#73862a'), new THREE.Color('#34551c')];
  return (x: number, z: number, height: number) => {
    placeTrunk(x, z, height);
    const branches = Math.abs(x)<10 && z>-9 ? 19 : 9;
    const size = Math.min(1,height/7);
    for (let i = 0; i < branches; i++) {
      const angle = (i / branches) * Math.PI * 2 + Math.sin(x * 7 + z) * 0.34;
      const length = 3.1 + (i % 3) * 0.25;
      frond.position.set(x, height, z);
      frond.rotation.y = -angle;
      frond.scale.setScalar(size);
      frond.scale.x *= length / 3.3;
      frond.rotation.z = 0.23 + 0.48*Math.sin(i*2.4);
      instances.add(rib, leafTipMaterial, frond);
      const leafletCount = branches>9 ? 32 : 12;
      for (let j = 1; j <= leafletCount; j++) {
        const t = j / (leafletCount + 1);
        const point = spine.getPoint(t).applyMatrix4(frond.matrix);
        const leafletLength = size*(Math.sin(t * Math.PI) * 0.86 + 0.13);
        for (const side of [-1, 1]) {
          const direction = angle + side*(1.23-t*0.55);
          const blade = new THREE.Vector3(Math.cos(direction), -0.8-t, Math.sin(direction)).normalize();
          leafDummy.position.copy(point).addScaledVector(blade, leafletLength/2);
          leafDummy.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, blade);
          leafDummy.scale.set(size, leafletLength, size);
          instances.add(leafletGeometry, leafMaterial, leafDummy, colors[j % 2]);
        }
      }
    }
  };
}



function createSign(scene: THREE.Scene): void {
  const rim = new THREE.Mesh(new THREE.TorusGeometry(4.28, 0.22, 12, 96), material('#946346', 0.45, 0.22));
  rim.position.set(gateX, 12.6, -8.45);
  rim.castShadow = true;
  scene.add(rim);
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(4.23, 96),
    new THREE.MeshStandardMaterial({ map: signTexture(), roughness: 0.56, metalness: 0.08 }),
  );
  face.position.set(gateX, 12.6, -8.43);
  face.castShadow = true;
  face.receiveShadow = true;
  scene.add(face);
}

function createGarden(scene: THREE.Scene): void {
  const shrubGeometry = new THREE.IcosahedronGeometry(0.62, 1);
  const shrubMaterial = material('#81924e', 0.98);
  const shrubs = new THREE.InstancedMesh(shrubGeometry, shrubMaterial, 30);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 30; i++) {
    const x = (i/29-0.5)*(cabinWidth-1.3);
    const z = -0.1 - (i % 4) * 0.28;
    dummy.position.set(x, 0.65 + (i % 3) * 0.12, z);
    dummy.scale.set(0.75 + (i % 3) * 0.11, 0.55 + (i % 4) * 0.09, 0.7 + (i % 2) * 0.12);
    dummy.rotation.y = i * 1.4;
    dummy.updateMatrix();
    shrubs.setMatrixAt(i, dummy.matrix);
    shrubs.setColorAt(i, new THREE.Color().setHSL(0.21 + 0.04*Math.sin(i), 0.48, 0.22 + (i%5)*0.045));
  }
  shrubs.castShadow = true;
  shrubs.receiveShadow = true;
  shrubs.position.set(gateX,0,-4);
  scene.add(shrubs);
  const grass = new THREE.InstancedMesh(new THREE.ConeGeometry(0.11, 0.55, 4), material('#5e7548'), 90);
  for (let i = 0; i < 90; i++) {
    dummy.position.set(((i*37%90)/89-0.5)*(cabinWidth-0.4), 0.56, -2.6 + (i % 6) * 0.45);
    dummy.scale.set(0.55, 0.55 + (i % 5) * 0.12, 0.55);
    dummy.rotation.set(0, i * 1.7, (i % 7 - 3) * 0.06);
    dummy.updateMatrix();
    grass.setMatrixAt(i, dummy.matrix);
  }
  grass.castShadow = true;
  grass.position.set(gateX,0,-4);
  scene.add(grass);
}

// Two hinged leaves per lane. Both swing toward negative Z (campus).
function entranceGates(scene: THREE.Scene, world: RAPIER.World) {
  const hingeZ=-pierRear;
  const bottom=0.19, top=3.22, mid=(bottom+top)/2;
  function makeLeaf(length:number) {
    const bars:THREE.BoxGeometry[]=[];
    function bar(x:number,y:number,width:number,height:number,depth:number){
      bars.push(new THREE.BoxGeometry(width,height,depth).translate(x,y,0));
    }
    // Stainless frame, twin kick rails and closely spaced horizontal slats.
    for(const x of [0.045,length-0.045]) bar(x,mid,0.09,top-bottom,0.105);
    bar(length/2,mid,0.048,top-bottom,0.082);
    for(let i=1;i<19;i++){
      const y=bottom+i*(top-bottom)/19;
      bar(length/2,y,length, i===13 ? 0.14 : 0.038,0.055);
      if(i%3===0) bar(length/2,y+0.06,length,0.021,0.045);
    }
    for(const y of [bottom+0.045,0.49,top-0.045]) bar(length/2,y,length,0.09,0.105);
    for(const y of [0.42,1.54,2.91]) bar(0,y,0.21,0.22,0.15);
    bar(length-0.17,1.42,0.3,0.14,0.125);
    bar(length-0.13,1.42,0.035,0.32,0.165);
    return mergeGeometries(bars);
  }
  const finish=material('#d9dce0',0.24,0.6);
  const lanes=gateLanes.map(({side,officeEdge,pierEdge,center})=>{
    const inner=officeEdge+side*0.09;
    // Allow the latch to fold flat beside the green fence.
    const outer=pierEdge-side*(side===-1?0.15:0.09);
    const length=Math.abs(outer-inner)/2-0.025;
    const geometry=makeLeaf(length);
    const leaves=[inner,outer].map((edge,i)=>{
      const direction=i===0?side:-side;
      const mesh=new THREE.Mesh(geometry,finish);
      mesh.position.set(edge,0,hingeZ);
      mesh.scale.x=direction;
      mesh.castShadow=mesh.receiveShadow=true;
      scene.add(mesh);
      const body=world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()
        .setTranslation(mesh.position.x,0,hingeZ));
      world.createCollider(RAPIER.ColliderDesc.cuboid(length/2,(top-bottom)/2,0.055)
        .setTranslation(direction*length/2,mid,0),body);
      return {mesh,body,direction};
    });
    const operate=guard(scene,officeEdge,hingeZ,side);
    return {side,center,leaves,operate,progress:[0,0],open:false,selected:0};
  });
  return (dt:number, player:THREE.Vector3, busCalled=false)=>{
    let busReady=false;
    for(const lane of lanes){
      const lateral=Math.abs(player.x-lane.center);
      const distance=Math.abs(player.z-hingeZ);
      const bus=busCalled && lane.side===-1;
      const pedestrian=player.y<5 && lateral<(lane.open?5:4) && distance<(lane.open?15:10);
      if(!lane.open && pedestrian) lane.selected=(player.x-lane.center)*lane.side>0?1:0;
      lane.open=bus||pedestrian;
      // Both guards acknowledge a bus. Only the Law passage admits vehicles.
      const ready=lane.operate(dt,lane.open||busCalled,player.z<hingeZ);
      lane.leaves.forEach(({mesh,body,direction},i)=>{
        const open=bus || (pedestrian && lane.selected===i);
        // Never close through a pedestrian standing within the swing arc.
        const inSwing=player.y<4 && distance<4.5 && Math.abs(player.x-mesh.position.x)<4.3;
        if((open&&!ready)||(!open&&inSwing))return;
        const next=THREE.MathUtils.clamp(lane.progress[i]+(open?dt:-dt)/1.15,0,1);
        if(next===lane.progress[i])return;
        lane.progress[i]=next;
        mesh.rotation.y=direction*THREE.MathUtils.smoothstep(next,0,1)*Math.PI/2;
        body.setNextKinematicRotation(mesh.quaternion);
      });
      if(bus)busReady=lane.progress.every(v=>v===1);
    }
    return busReady;
  };
}

export function buildEnvironment(scene: THREE.Scene, world: RAPIER.World) {
  const instances = new StaticInstances();
  const box = createBoxes(instances, world);
  const createPalm = palmFactory(instances, world);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(190, 130), material('#68715d', 1));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.12, 26);
  ground.receiveShadow = true;
  scene.add(ground);
  world.createCollider(RAPIER.ColliderDesc.cuboid(175, 0.1, 250).setTranslation(65, -0.1, -166), world.createRigidBody(RAPIER.RigidBodyDesc.fixed()));

  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 39, 512, 112),
    surface('aerial_asphalt_01', 16, 3.47, '#b4a795'),
  );
  const relief=noiseField();
  road.material.displacementMap=relief;
  road.material.displacementScale=0.014;
  road.material.displacementBias=-0.007;
  road.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      float n = texture2D(roughnessMap,vRoughnessMapUv*0.31).r;
      roughnessFactor=clamp(roughnessFactor*(0.67+0.48*n),0.27,1.0);
    `);
  };
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.01, 29);
  road.receiveShadow = true;
  scene.add(road);
  const shoulder = surface('brown_mud_02', 25, 0.45);
  box([180, 0.18, 3.2], [0, -0.085, 7.9], shoulder);
  box([180, 0.18, 3.2], [0, 0.02, 50.1], shoulder);
  const marking = material('#ded8bd', 0.8);
  for (const z of [11.2, 18.5, 39.5, 46.8]) {
    for (let x = -87; x < 88; x += 16) box([8, 0.025, 0.14], [x, 0.015, z], marking);
  }
  for (const z of [10, 27.5, 30.5, 48])
    box([179,0.006,0.16], [0,0.014,z], marking);
  for (const z of [23,35]) {
    for (let x=-86;x<86;x+=12)
      box([4,0.006,0.14],[x,0.014,z],marking);
  }
  const median = material('#6b6b61');
  for (const side of [-1, 1]) {
    box([85, 0.34, 2.2], [side * 47.5, 0.12, 29], median, true);
  }
  const medianTop = material('#243015');
  for (const side of [-1, 1]) {
    box([85, 0.06, 1.9], [side * 47.5, 0.31, 29], medianTop);
  }

  const block = (x:number, y:number, z:number, w:number, h:number, d:number,
    finish:string | THREE.Material, solid = false, tilt = 0) =>
    box([w,h,d], [x,y,z], finish, solid, tilt);

  const concrete = surface('concrete_wall_004', 2, 2, '#fff1d9');
  const stone = surface('concrete_wall_004', 3, 0.45, '#e8c8a7');
  const slate = surface('concrete_wall_004', 1, 2, '#655d58');
  const glass = material('#32484e', 0.13, 0.48);
  const soil = surface('brown_mud_02', 22, 5.75, '#f4e8d9');
  block(0,-0.05,-14,180,0.1,46.6,soil);

  // Shallow roadside depressions with reflective water and muddy edges.
  const water = new THREE.MeshStandardMaterial({
    color: '#504435', roughness: 0.085, metalness: 0.38, envMapIntensity: 1.2
  });
  const wetEarth = material('#483728',0.42);
  const pools: THREE.BufferGeometry[]=[];
  function puddle(x:number,z:number,w:number,d:number) {
    const outline = new THREE.Shape();
    for (let i=0;i<96;i++) {
      const a = i*Math.PI/48;
      const r = 0.87+0.09*Math.sin(5*a+x)+0.06*Math.cos(11*a)+0.04*Math.sin(21*a);
      const u = w*r*Math.cos(a), v = d*r*Math.sin(a);
      if (i===0) outline.moveTo(u,v);
      else outline.lineTo(u,v);
    }
    const geo = new THREE.ShapeGeometry(outline);
    pools.push(geo.clone().translate(x,-z,0));
    for (const finish of [wetEarth,water]) {
      const patch = new THREE.Mesh(geo,finish);
      patch.rotation.x = -Math.PI/2;
      patch.position.set(x,finish===water ? 0.023 : 0.018,z);
      if (finish===wetEarth) patch.scale.set(1.04,1.1,1);
      patch.receiveShadow = true;
      scene.add(patch);
    }
  }
  for (const [x,z,w,d] of [[23,6,4,1.2],
    [30,8,2,0.65],[-4,27,4,0.8],[10,31.4,3.6,0.75],[17,31,1,0.5],[-24,49,6,1.2]])
    puddle(x,z,w,d);

  const mirror = new Reflector(mergeGeometries(pools),{
    textureWidth:512,textureHeight:256,color:0x756f65,clipBias:0.001,multisample:0
  });
  mirror.name='Road reflections';
  mirror.rotation.x=-Math.PI/2;
  mirror.position.y=0.028;
  mirror.visible=false;
  scene.add(mirror);

  const sandstone = material('#ac8c75');
  const inset = material('#37353a');
  const steelGate = material('#d9d9cf',0.32,0.43);
  // Warm reflected light from the concrete forecourt on the shaded inner faces.
  const innerStone=stone.clone();
  innerStone.emissive.set('#79644f');
  const innerCream=concrete.clone();
  innerCream.emissive.set('#ab9982');
  function gatePier(x:number,pierWidth:number) {
    const z=-pierRear+pierDepth/2;
    block(x,4.9,z,pierWidth-0.04,9.8,pierDepth-0.04,innerStone,true);
    for(let y=0.35;y<9.5;y+=0.94){
      block(x,y,z,pierWidth,0.19,pierDepth,inset);
      block(x,y+0.17,z,pierWidth,0.052,pierDepth,inset);
      block(x,y+0.55,z,pierWidth-0.02,0.018,pierDepth-0.02,slate);
    }
    block(x,9.94,z,pierWidth,0.32,pierDepth,sandstone);
  }
  const pavementTop = 0.017 + 0.15; // Road surface plus a 15 cm kerb.
  // Keep the street face and canopy overhang fixed as the office extends inward.
  block(gateX,2.56,-cabinCenter,cabinWidth,5.12,cabinDepth,sandstone,true);
  block(gateX,5.28,-cabinCenter+0.35,cabinWidth+1,0.32,cabinDepth+0.7,'#725435');
  for (let y=0.4;y<5;y+=0.45)
    block(gateX,y,-8.84,cabinWidth,0.035,0.04,slate);
  // Campus-facing guard room: sandstone courses, white transom door and landing.
  const rear=-cabinRear;
  const doorX=cabinLeft+1.12;
  const ivoryTrim=material('#ede8dd',0.56);
  block(gateX,2.56,rear-0.025,cabinWidth,5.12,0.05,innerStone);
  for(let i=1;i<=14;i++) block(gateX,i*0.35,rear-0.06,cabinWidth,0.017,0.025,'#866f59');
  block(gateX,5.28,rear-0.24,cabinWidth+1,0.33,0.52,ivoryTrim);
  block(gateX,0.09,rear-0.08,cabinWidth,0.18,0.18,slate);
  block(doorX,1.69,rear-0.105,1.47,3.02,0.11,'#756c5f');
  block(doorX,1.69,rear-0.17,1.36,2.94,0.075,ivoryTrim);
  block(doorX,2.38,rear-0.22,1.14,1.36,0.03,glass);
  block(doorX,0.93,rear-0.22,1.13,1.24,0.03,'#d1d3cf');
  block(doorX+0.54,1.52,rear-0.28,0.065,0.27,0.075,slate);
  block(doorX+0.47,1.58,rear-0.32,0.21,0.045,0.065,steelGate);
  block(doorX,0.15,rear-0.42,1.7,0.30,0.84,concrete,true);
  block(doorX,0.115,rear-0.99,1.86,0.23,0.30,stone,true);
  for(const side of [-1,1]) block(gateX+side*(cabinWidth/2-2.2),4.62,rear-0.11,0.16,0.24,0.11,slate);
  // Service window facing the inbound lane, ahead of the hinge line.
  const cabinEdge = cabinWidth/2;
  const cabinFrame = material('#e1d6c1');
  block(cabinLeft-0.035,1.75,-10.25,0.07,1.32,2.2,cabinFrame);
  block(cabinLeft-0.08,1.75,-10.25,0.04,1.16,2.04,glass);
  block(cabinLeft-0.11,1.75,-10.25,0.04,1.16,0.055,cabinFrame);
  block(cabinLeft-0.13,1.06,-10.25,0.26,0.08,2.32,slate);
  const supportPitch=(cabinWidth-0.5)/3;
  for (const i of [-1,0,1]) {
    const supportX=gateX+i*supportPitch;
    const top = i===0 ? 8.25 : 8.9;
    const front = i===0 ? -8.84 : -9;
    const depth = i===0 ? 2.9*1.5 : 2.9;
    block(supportX,(5.44+top)/2,front-depth/2,supportPitch-0.18,top-5.44,depth,sandstone,i===0);
    for(let y=5.8;y<top-0.15;y+=0.9){
      block(supportX,y,front-depth-0.015,supportPitch-0.17,0.14,0.04,inset);
      block(supportX,y+0.18,front-depth-0.015,supportPitch-0.17,0.05,0.04,inset);
      for(const delta of [0,0.16])
        block(supportX,y+delta,front+0.01,supportPitch-0.17,0.1,0.04,slate);
    }
  }
  const backing = new THREE.Mesh(new THREE.CylinderGeometry(4.26,4.26,0.4,96),slate);
  backing.rotation.x = Math.PI/2;
  backing.position.set(gateX,12.6,-8.68);
  backing.castShadow = true;
  scene.add(backing);
  for (const side of [-1,1]) {
    for (let i=0;i<35;i++)
      block(side*(6.2+i*2.4),0.16,30.11,2.38,0.29,0.045,i%2 ? '#ded9c4' : '#34342f');
  }
  createSign(scene);
  for (const {side,x,width} of gatePiers) {
    gatePier(x,width);
    if (side===-1) {
      // Bridge the hinge offset on the fence side without occupying the swing.
      for(const y of [0.42,1.54,2.91])
        block(x+width/2+0.05,y,-pierRear+0.055,0.2,0.18,0.11,steelGate);
    }
    for (let j=0;j<6;j++)
      block(gateX+side*(4.3+j*1.53),11-(4.3+j*1.53-7.85)*Math.tan(0.25),-8.58,0.028,1.62,0.035,inset,false,-side*0.25);
    for (const [y,h,finish] of [[11,1.65,sandstone],[10.13,0.14,slate],[11.88,0.14,slate]] as const)
      block(gateX+side*7.85,y,-9.6,12.25,h,2,finish,false,-side*0.25);
    // Light-coloured panel joints on the inner arch only.
    block(gateX+side*7.85,11,-10.69,12.25,1.68,0.16,innerCream,false,-side*0.25);
    block(gateX+side*7.85,11,-10.78,12.25,0.022,0.025,slate,false,-side*0.25);
    for(let i=0;i<6;i++){
      const u=4.3+i*1.53;
      block(gateX+side*u,11-(u-7.85)*Math.tan(0.25),-10.78,0.024,1.69,0.025,slate,false,-side*0.25);
    }
    block(gateX+side*52.4,2.3,-10,75.2,4.6,1,'#978772',true);
    block(gateX+side*52.4,4.65,-10,75.2,0.2,1.3,slate);
    for (let i=0;i<10;i++)
      createPalm(side*(21+i*6),-13-(i%3),7+i%5);
  }
  // Join the two faces of the circular sign with a continuous drum.
  const drum=new THREE.Mesh(new THREE.CylinderGeometry(4.24,4.24,2.1,96,1,true),inset);
  drum.rotation.x=Math.PI/2;
  drum.position.set(gateX,12.6,-9.85);
  scene.add(drum);
  const reverseSign=new THREE.Mesh(new THREE.CylinderGeometry(4.26,4.26,0.24,96),inset);
  reverseSign.rotation.x=Math.PI/2;
  reverseSign.position.set(gateX,12.6,-10.94);
  scene.add(reverseSign);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(4.19,0.16,10,96),innerCream);
  rim.position.set(gateX,12.6,-11.07);
  scene.add(rim);
  const updateGates=entranceGates(scene,world);
  for (const side of [-1,1]) {
    for(const y of [1.05,2.15,3.25,4.35])
      block(gateX+side*cabinEdge/2,y,-8.82,cabinEdge-0.15,0.17,0.08,inset);
  }
  block(gateX,0.17,-5,cabinWidth,0.34,4.1,'#435431',true);
  // Match the Law College fence. Keep the corner posts inside the cabin width.
  const fenceGreen = '#215039';
  const postWidth = 0.055, railWidth = 0.07;
  const fenceHeight = 0.89 + 0.43; // Standing capsule centre plus jacket shoulder offset.
  const topRail = fenceHeight - railWidth/2;
  const railLevels = [topRail/2,topRail];
  const fencePost = (x:number,z:number) =>
    block(x,fenceHeight/2,z,postWidth,fenceHeight,postWidth,fenceGreen);
  const frontZ = -2.95, cabinFace = -cabinFront;
  const sideLength = frontZ - cabinFace;
  const halfSpan = cabinEdge - railWidth/2;
  const frontBays = Math.ceil(2*halfSpan/3);
  const sideBays = Math.ceil(sideLength/3);
  for(let i=0;i<=frontBays;i++)
    fencePost(gateX-halfSpan+i*2*halfSpan/frontBays,frontZ);
  for(const y of railLevels)
    block(gateX,y,frontZ,cabinWidth,railWidth,railWidth,fenceGreen);
  const fenceCollider = (x:number,z:number,w:number,d:number) =>
    world.createCollider(RAPIER.ColliderDesc.cuboid(w/2,fenceHeight/2,d/2)
      .setTranslation(x,fenceHeight/2,z));
  fenceCollider(gateX,frontZ,cabinWidth,railWidth);
  for(const side of [-1,1]){
    const x=gateX+side*halfSpan;
    const centerZ=(frontZ+cabinFace)/2;
    for(let i=1;i<=sideBays;i++)
      fencePost(x,frontZ-i*(sideLength-postWidth/2)/sideBays);
    for(const y of railLevels)
      block(x,y,centerZ,railWidth,railWidth,sideLength,fenceGreen);
    fenceCollider(x,centerZ,railWidth,sideLength);
  }
  createGarden(scene);
  const strip=cabinWidth/12;
  const border=new THREE.BoxGeometry(strip,0.31,0.34);
  const borderPart=new THREE.Object3D();
  const yellow=material('#edb432');
  const bloom=new THREE.IcosahedronGeometry(0.09,0);
  const petals=material('#ffffff');
  for(let i=0;i<12;i++){
    borderPart.position.set(cabinLeft+(i+0.5)*strip,0.16,-2.76);
    instances.add(border,i%2?yellow:inset,borderPart);
  }
  for(let i=0;i<48;i++){
    borderPart.position.set(gateX+(i/47-0.5)*(cabinWidth-0.5),0.82+0.16*Math.sin(i*4),-3.48+0.16*Math.cos(i));
    instances.add(bloom,petals,borderPart,new THREE.Color(i%3?'#f0b127':'#ce3831'));
  }
  for(const side of [-1,1]){
    createPalm(gateX+side*(cabinEdge-0.65),-6.35,7.9-side*0.15);
    createPalm(gateX+side*2.15,-4.55,3.4);

  }
  // Kerbside lamp and approach paving.
  block(gateX-16.4,5.6,-5,0.15,11.2,0.15,inset,true);
  block(gateX-15.45,11.54,-5,2.12,0.13,0.13,inset,false,0.37);
  block(gateX-14.25,11.94,-5,0.85,0.16,0.36,steelGate);
  block(0,0.006,5.6,36,0.025,7.8,surface('aerial_asphalt_01',4,1,'#ab9c94'));
  block(gateX,0.006,-3.6,32,0.025,10.6,surface('concrete_wall_004',6,2,'#d2bfae'));
  for(let j=0;j<15;j++) block(gateX,0.031,1.55-j*0.7,32,0.004,0.018,'#82776b');
  for(let j=-11;j<=11;j++) block(gateX+j*1.4,0.031,-3.6,0.014,0.004,10.6,'#82776b');

  // Layered tree crowns break up the skyline behind the perimeter wall.
  const growTree=treeFactory(instances);
  let seed = 97;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const branch = new THREE.Object3D();
  const blades = new THREE.ConeGeometry(0.045,1,3);
  const hedge = new THREE.InstancedMesh(blades,material('#ffffff'),36000);
  for (let i=0;i<hedge.count;i++) {
    const x = (i%2 ? -1 : 1)*(6+random()*83);
    branch.position.set(x,0.38,28.2+random()*1.6);
    branch.scale.set(1.8,0.15+random()*0.48,1);
    branch.rotation.set(random()-0.5,random()*6,random()-0.5);
    branch.updateMatrix();
    hedge.setMatrixAt(i,branch.matrix);
    hedge.setColorAt(i,new THREE.Color().setHSL(0.2+random()*0.08,0.55,0.05+random()*0.09));
  }
  hedge.castShadow = hedge.receiveShadow = true;
  scene.add(hedge);

  for (let tree = 0; tree < 60; tree++) {
    const x = tree * 3 - 89 + random();
    const z = tree%3===0 ? 56+random()*8 : -18-random()*14;
    if (z<0 && Math.abs(x)<55) continue;
    const height = 5 + random()*7;
    block(x,height/2,z,0.65,height,0.65,'#514536');
    growTree(x,z,height);
  }

  // Shopfront and printed fascia.
  const blue = material('#072c71');
  block(35,3,-5,18,6,9,concrete,true);
  block(39,2.4,-0.35,9,4.8,0.4,glass);
  for (const x of [34.5,37.5,40.5,43.5]) block(x,2.4,0,0.24,4.8,0.4,blue);
  block(39,4.6,0,9.5,0.55,1.7,blue);
  block(30,2,-0.2,6,1.6,0.65,glass);
  block(30,1.2,0,6.5,0.2,1.2,stone);
  function panel(x:number,y:number,w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void) {
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = Math.round(2048*h/w);
    const c = canvas.getContext('2d')!;
    draw(c);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    block(x,y,0, w,h,1,blue);
    const print = new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map}));
    print.position.set(x,y,0.51);
    scene.add(print);
  }
  panel(35,6,18.4,2.2,c=>{
    c.fillStyle='#103f89';
    c.fillRect(0,0,2048,245);
    for (const x of [35,1050]) {
      c.fillStyle='#df2826';
      c.fillRect(x,37,170,170);
      c.fillStyle='white';
      c.fillRect(x+32,69,106,106);
      c.fillStyle='#103f89';
      c.fillRect(x+56,93,58,58);
      c.fillStyle='white';
      c.font='bold 126px Arial';
      c.fillText(x===35?'ਐਚ ਡੀ ਐਫ ਸੀ ਬੈਂਕ':'HDFC BANK',x+210,167,740);
    }
  });
  panel(32,10.6,12,7,c=>{
    c.fillStyle='#fffaf0';
    c.fillRect(0,0,2048,1200);
    c.textAlign='center';
    c.fillStyle='#183974';
    c.font='900 106px Arial';
    c.fillText('AMRITSAR GROUP OF COLLEGES',1024,163,1940);
    c.fillStyle='#bc442e';
    c.font='bold 100px Arial';
    c.fillText('ADMISSIONS OPEN',1024,340);
    const courses=['ENGINEERING','MANAGEMENT','PHARMACY','LAW','AGRICULTURE','COMPUTER APPLICATIONS'];
    courses.forEach((course,i)=>{
      const x=70+(i%2)*980, y=440+Math.floor(i/2)*220;
      c.fillStyle='#243f83';
      c.fillRect(x,y,920,165);
      c.fillStyle='#efb444';
      c.fillRect(x,y,22,165);
      c.fillStyle='white';
      c.font='bold 65px Arial';
      c.fillText(course,x+470,y+104,830);
    });
    c.fillStyle='#efb444';
    c.fillRect(0,1120,2048,80);
  });

  for (const x of [-25,49]) block(x,8,3,0.24,16,0.24,slate,true);
  for (let i=0;i<4;i++) {
    const y=13+i*0.85;
    const cable = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-25,y,3), new THREE.Vector3(12,y-3,3), new THREE.Vector3(49,y,3));
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(cable,32,0.036,5),slate));
  }
  for (const x of [-92,92]) block(x,3,31,2,6,84,slate,true);
  block(0,3,72,188,6,2,slate,true);
  // Return each boundary wall into the back of its gate pillar.
  for (const [index,{x:pillarX}] of gatePiers.entries()) {
    const [wallX,depth] = outline[index];
    const join = 11.4;
    block(wallX,1.45,-(depth+join)/2,0.45,2.9,depth-join+0.45,'#ab9278',true);
    block((wallX+pillarX)/2,1.45,-join,Math.abs(pillarX-wallX)+0.45,2.9,0.45,'#ab9278',true);
  }
  for (let i=1; i<outline.length; i++) {
    const [a,b] = outline[i];
    const [x,d] = outline[(i+1)%outline.length];
    block((x+a)/2,1.45,-(d+b)/2,Math.abs(x-a)+0.45,2.9,Math.abs(d-b)+0.45,'#ab9278',true);
  }
  block(75,-0.16,-202,310,0.22,384,'#7c854a');
  const turf = new THREE.Shape(outline.map(([x,d])=>new THREE.Vector2(x,d)));
  const campus = new THREE.Mesh(new THREE.ShapeGeometry(turf),material('#596f40'));
  campus.rotation.x=-Math.PI/2;
  campus.position.y=0.002;
  campus.receiveShadow=true;
  scene.add(campus);
  for (const [name,x,d,w,h] of lawns) {
    if (name==='ACET Park') {
      // Continue the grass to the perimeter and the opening beside the park sign.
      const lawn=surface('concrete_wall_004',4,8,'#81954b');
      lawn.normalScale.set(0.18,0.18);
      block(x+0.35,-0.03,-d+1.9,w+2.1,0.08,h+9,lawn);
    } else block(x,-0.03,-d,w,0.08,h,'#516034');
  }
  for (const [i,[x,d,w,h]] of roads.entries())
    if (i>0) block(x,0.006+i*0.0005,-d,w,0.022,h,'#777675');

  // The same three concrete panels run all the way from gate to junction.
  const [driveCenter,driveDepth,driveWidth,driveLength] = avenue;
  const driveway=surface('concrete_wall_004',2,41,'#bdb7b1');
  // Multi-scale aggregate, weathering along the kerbs and recessed expansion joints.
  driveway.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      vec2 metres=vMapUv*vec2(${driveWidth/2},${driveLength/41});
      float side=min(metres.x,${driveWidth}-metres.x);
      float fine=texture2D(map,vMapUv*4.71).r;
      float dirt=texture2D(map,vMapUv*0.361).g;
      vec2 pitch=vec2(${driveWidth/3},2.45);
      vec2 grid=(metres-vec2(0.,${cabinRear-driveDepth+driveLength/2}))/pitch;
      vec2 dist=abs(fract(grid+.5)-.5)*pitch;
      vec2 aa=max(vec2(.003),fwidth(metres)*.55);
      vec2 join=(1.-smoothstep(vec2(.002),vec2(.016)+aa,dist))*min(vec2(1.),.021/aa);
      float edge=1.-smoothstep(0.,0.62,side);
      float weather=1.-smoothstep(0.,0.08,min(dist.x,dist.y));
      diffuseColor.rgb*=clamp(.66+fine*1.26+dirt*.54,.5,1.26)
        * (1.-.34*edge-.23*weather-.48*max(join.x,join.y));
    `);
  };
  const slabs=new THREE.Mesh(new THREE.PlaneGeometry(driveWidth,driveLength),driveway);
  slabs.rotation.x=-Math.PI/2;
  slabs.position.set(driveCenter,0.022,-driveDepth);
  slabs.receiveShadow=true;
  scene.add(slabs);
  for (const [i,path] of paths.entries()) {
    const [x,d,w,h]=path;
    if (parkPaths.includes(path)) {
      block(x,0.015,-d,w,0.038,h,concrete);
      continue;
    }
    if (path!==lawPath && path!==servicePath && path!==wallPath) {
      if (i===1) {
        block(x,pavementTop/2,-d,w,pavementTop,h,concrete,true);
        for(let k=1;k<6;k++) block(x,pavementTop+0.002,-d+h/2-k*h/6,w,0.003,0.015,slate);
      } else block(x,0.028+i*0.001,-d,w,0.035,h,'#cfb48c');
      continue;
    }
    // Continuous sidewalk to the guard office, with bevelled collision edges.
    block(x,pavementTop/2,-d,w,pavementTop,h,'#999384');
    const edges=[];
    for (const end of [-h/2,h/2]) for (const side of [-1,1])
      edges.push(side*w/2,0,end,side*(w/2-0.34),pavementTop,end);
    world.createCollider(RAPIER.ColliderDesc.convexHull(new Float32Array(edges))!.setTranslation(x,0,-d));
  }
  // One straight kerb, from the steps at the guard office to the tiled walk.
  const tileStart=21;
  const entryLength=tileStart-cabinRear;
  const entryZ=-(tileStart+cabinRear)/2;
  block((kerbEdge+tileEdge)/2,pavementTop/2,entryZ,tileEdge-kerbEdge,pavementTop+0.014,entryLength,'#8a8179');
  for(let i=1;i<9;i++)
    block((tileEdge-5)/2,pavementTop+0.002,-cabinRear-i*entryLength/9,-5-tileEdge,0.003,0.015,slate);
  const lawLength=buildings[0][4];
  block(-3.45,pavementTop/2,-lawEnd+lawLength/2,3.1,pavementTop,lawLength,'#999384',true);
  const paving=document.createElement('canvas');
  paving.width=paving.height=256;
  const brush=paving.getContext('2d')!;
  brush.fillStyle='#716e69';
  brush.fillRect(0,0,256,256);
  const palette=['#757470','#b49a6b','#969087','#67696a'];
  for(let i=0;i<4;i++) for(let j=0;j<4;j++){
    brush.fillStyle=palette[(i+(j%2)*2+Math.floor(j/2))%4];
    brush.fillRect(i*64,j*64,63,63);
  }
  // Fine aggregate and a slightly worn edge on each 50 cm paver.
  for(let n=0;n<7200;n++){
    brush.fillStyle=n%2?'#3c312024':'#ffffff33';
    brush.fillRect(random()*256,random()*256,1.2,1.2);
  }
  function tiledWalk(center:number,length:number,innerEdge:number) {
    const tileWidth=innerEdge-tileEdge;
    const tileMap=new THREE.CanvasTexture(paving);
    tileMap.colorSpace=THREE.SRGBColorSpace;
    tileMap.wrapS=tileMap.wrapT=THREE.RepeatWrapping;
    tileMap.repeat.set(tileWidth/(4*tileSize),length/(4*tileSize));
    tileMap.offset.y=-(center+length/2)/(4*tileSize);
    tileMap.anisotropy=8;
    const tiles=new THREE.Mesh(new THREE.PlaneGeometry(tileWidth,length),new THREE.MeshStandardMaterial({map:tileMap,roughness:0.79}));
    tiles.rotation.x=-Math.PI/2;
    tiles.position.set(tileEdge+tileWidth/2,pavementTop+0.003,-center);
    tiles.receiveShadow=true;
    scene.add(tiles);
    const count=Math.round(length/0.86);
    for(let i=0;i<count;i++){
      const z=-center+length/2-(i+0.5)*length/count;
      block((kerbEdge+tileEdge)/2,pavementTop/2,z,0.18,pavementTop+0.014,length/count-0.008,
        ['#817d74','#88857d','#89847d','#807e79'][i%4]);
    }
  }
  tiledWalk((tileStart+lawEnd)/2,lawEnd-tileStart,-3);
  tiledWalk(wallPath[1],wallPath[3],-4);
  tiledWalk(servicePath[1],servicePath[3],servicePath[0]+servicePath[2]/2);
  // The same green rail starts at the pier and breaks at the two park entrances.
  for(const [a,b] of fenceRuns){
    const length=b-a, z=-(a+b)/2;
    block(lawFenceX,0.085,z,0.18,0.17,length,slate);
    fenceCollider(lawFenceX,z,railWidth,length);
    const posts=Math.ceil(length/2.95);
    for(let i=0;i<=posts;i++)fencePost(lawFenceX,-a-i*length/posts);
    for(const y of railLevels)block(lawFenceX,y,z,railWidth,railWidth,length,fenceGreen);
  }
  buildAvenueGardens(scene,instances,world,block);
  const board=new THREE.Mesh(new THREE.PlaneGeometry(1.34,1.34),
    new THREE.MeshStandardMaterial({map:signTexture()}));
  board.rotation.y=Math.PI;
  board.position.set(gatePiers[0].x,2.97,-pierRear-0.09);
  scene.add(board);
  block(gatePiers[0].x,2.97,-pierRear-0.04,1.48,1.68,0.08,ivoryTrim);
  // Foliage on the far side of the park wall breaks the skyline.
  for(const [px,d,h] of [[-36,115,7.6],[-37.5,123,8],[-36.2,129,7.4],[-36,141,9.3],[-35.4,148,7.3]]){
    block(px,h/2,-d,0.37,h,0.37,'#524537');
    growTree(px,-d,h);
  }
  const [parkX,parkD,parkW,parkH] = parking;
  block(parkX,0.008,-parkD,parkW,0.025,parkH,'#777975');
  for (let d=parkD-8;d<=parkD+8;d+=3)
    for (const x of [parkX-3.5]) block(x,0.03,-d,6,0.01,0.1,'#fff2ca');
  for (const [x,d] of pentagons) {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(9,9,0.07,5),material('#b18a64'));
    pad.position.set(x,0,-d);
    scene.add(pad);
    for (const offset of [-5,5]) block(x,0.32,-d+offset,4,0.6,0.8,'#805a41',true);
  }
  const trim = material('#edece4');
  buildServiceFrontage(scene,block);
  const blueRoof = material('#3c7ec2',0.48,0.16);
  for (const [name,x,d,w,h,floors] of buildings) {
    const height = floors*3.8;
    if(name==='2 Powerhouse' || name==='3 Building') continue;
    const flat = x<35 && d>110 || d>=340 || d===294;
    const roof = flat ? concrete : blueRoof;
    block(x,height/2,-d,w,height,h,trim,true);
    if (name==='1 Law') {
      const front=-d+h/2;
      const wall=x-w/2;
      const edge=wall-3.1;
      const bay=h/12;
      const pier=material('#b29573');
      const chalk=material('#e8dfce');
      const pane=material('#23354e',0.14,0.42);
      const aluminum=material('#c4ccd0',0.4,0.22);
      const sill=material('#bbb1a2');
      const pipe=material('#812d33');
      // The ground floor projects beyond the recessed upper galleries.
      const groundFace=wall-2.45;
      block((wall+groundFace)/2,2.7,-d,wall-groundFace,5.4,h,chalk,true);
      block(x,height+1.05,-d,w,2.1,h,chalk);
      block(x,height+2.22,-d,w,0.24,h,sill);
      // Flat terrace, parapet, stair headroom and rooftop tank.
      const roofY=height+2.34;
      const iron=material('#252728',0.52,0.45);
      for(const side of [-1,1]){
        block(x+side*(w/2-0.11),roofY+0.28,-d,0.22,0.56,h-0.44,chalk);
        block(x,roofY+0.28,-d+side*(h/2-0.11),w,0.56,0.22,chalk);
      }
      block(x+2,roofY+1.35,-d-4,5,2.7,6,chalk);
      block(x+2,roofY+2.77,-d-4,5.6,0.2,6.5,sill);
      block(x+1,roofY+1.1,-d-0.96,1.3,2.2,0.1,iron);
      const tank=new THREE.Mesh(new THREE.CylinderGeometry(0.83,0.83,1.65,24),slate);
      tank.position.set(x+3,roofY+0.83,-d-9);
      tank.castShadow=true;
      scene.add(tank);
      // The end stair tower turns the cream gallery facade around onto the service wall.
      block((edge+wall)/2,11.7,-lawEnd+bay/2+0.025,wall-edge,12.6,bay+0.12,chalk,true);
      block((edge+wall)/2,18.15,-lawEnd+bay/2,wall-edge+0.72,0.3,bay+0.6,sill);
      block(x-2.8,18.5,-lawEnd+2.6,4.4,1.9,5.2,chalk);
      block(x-2.8,19.53,-lawEnd+2.6,5,0.21,5.8,sill);
      block(edge-0.12,12.1,-lawEnd+0.18,0.25,11.9,0.48,chalk);
      for(let y=5.85;y<17.7;y+=0.48)
        block(edge-0.018,y,-lawEnd+bay/2,0.04,0.014,bay-0.28,'#b4aa98');
      // Wall-mounted sign at the far stair, facing the road.
      const signZ=front-11.5*bay;
      block(edge+0.46,2.7,signZ,1,5.4,bay-0.2,chalk,true);
      const board=document.createElement('canvas');
      board.width=768; board.height=416;
      const ink=board.getContext('2d')!;
      ink.fillStyle='#39291e'; ink.fillRect(0,0,768,416);
      ink.strokeStyle=ink.fillStyle='#fff0cf'; ink.lineWidth=12;
      ink.strokeRect(8,8,752,400);
      ink.textAlign='center'; ink.font='900 94px Arial';
      ink.fillText('AMRITSAR',384,176,682);
      ink.fillText('LAW COLLEGE',384,301,682);
      const boardMap=new THREE.CanvasTexture(board);
      boardMap.colorSpace=THREE.SRGBColorSpace;
      boardMap.anisotropy=8;
      const plaque=new THREE.Mesh(new THREE.PlaneGeometry(2.62,1.42),new THREE.MeshBasicMaterial({map:boardMap}));
      plaque.rotation.y=-Math.PI/2;
      plaque.position.set(edge-0.08,3.18,signZ);
      scene.add(plaque);
      lawPosters(scene,edge,signZ,front);
      for(const offset of [-0.63,0.63]){
        const z=front-8.5*bay+offset;
        block(groundFace-0.34,2.25,z,0.64,0.95,1.18,sill);
        block(groundFace-0.4,1.73,z,0.8,0.07,1.22,iron);
        const fan=new THREE.Mesh(new THREE.CircleGeometry(0.36,24),iron);
        fan.position.set(groundFace-0.675,2.25,z);
        fan.rotation.y=-Math.PI/2;
        scene.add(fan);
        for(let j=-4;j<=4;j++)
          block(groundFace-0.7,2.25+j*0.075,z,0.02,0.019,0.72,aluminum);
      }
      const pipeZ=front-7*bay;
      block(edge-0.23,8.8,pipeZ,0.13,17.2,0.13,pipe);
      block(edge-0.23,0.34,pipeZ-5.8,0.14,0.14,11.6,pipe);
      for(const y of [1.7,6.95,10.75,14.55]){
        block(edge-0.11,y,pipeZ-0.61,0.42,0.7,0.88,pipe);
        for(const side of [-1,1])
          block(edge-0.33,y,pipeZ-0.61+side*0.17,0.04,0.34,0.18,chalk);
      }
      for(let j=0;j<=12;j++) {
        const z=front-0.21-(h-0.42)*j/12;
        block(edge+0.42,8.56,z,0.8,17.12,0.42,pier,true);
      }
      for(const level of [5.4,9.2,13,16.8]) {
        block(wall-1.5,level,-d,3.55,0.29,h,sill);
        block(edge,level+0.34,-d,0.32,1.02,h,chalk);
        block(x,level+0.34,front-0.13,w,1.02,0.26,chalk);
        block(wall-1.55,level+0.34,front-0.13,3.1,1.02,0.26,chalk);
      }
      function lawWindow(face:number,y:number,z:number,winH:number,winW:number) {
        block(face-0.045,y,z,0.085,winH,winW,pane);
        for(const t of [-0.5,0.22,0.5])
          block(face-0.105,y,z+winW*t,0.082,winH,0.053,aluminum);
        for(const side of [-1,1])
          block(face-0.11,y+side*winH/2,z,0.12,0.075,winW+0.09,aluminum);
      }
      for(let i=0;i<12;i++) {
        const z=front-(i+0.5)*bay;
        for(let level=0;level<3;level++) {
          const y=5.4+level*3.8;
          const face=i<2-level ? groundFace : wall;
          if(face!==wall) block((wall+face)/2,y+1.9,z,wall-face,3.8,bay,chalk);
          lawWindow(face,y+1.95,z,2.15,2.2);
          if(i%4===2) {
            block(wall-0.25,y+2.93,z,0.46,0.62,0.94,sill);
            for(let k=0;k<6;k++) block(wall-0.5,y+2.72+k*0.08,z,0.03,0.028,0.74,slate);
          }
        }
        if(i===11) continue;
        if(i===6 || i===10) {
          if(i===10) {
            for(const side of [-1,1]){
              const railZ=z+side*1.39;
              block(groundFace-1.86,pavementTop+0.88,railZ,3.98,0.24,0.17,chalk,false,Math.atan2(0.17,0.36));
              for(const step of [0,3,6,9])
                block(groundFace-0.24-step*0.36,pavementTop+(10-step)*0.17+0.48,railZ,0.065,0.96,0.065,iron);
              for(const rise of [0.46,0.96])
                block(groundFace-1.86,pavementTop+0.935+rise,railZ,3.72,0.058,0.058,iron,false,Math.atan2(0.17,0.36));
            }
          }
          lawWindow(groundFace,3.33,z,2.92,2.3);
          for(let step=0;step<10;step++)
            block(groundFace-0.24-step*0.36,pavementTop+(10-step)*0.085,z,0.37,(10-step)*0.17,2.95,sill,true);
          block(groundFace-0.2,5,z,0.35,0.3,3.1,stone);
        } else {
          lawWindow(groundFace,0.93,z,0.82,2.45);
          lawWindow(groundFace,3.86,z,1.72,2.45);
        }
      }

      for (const y of [3.8,7.3,11.1,14.9]) {
        block(0.2,y,front+0.01,2.55,1.68,0.035,pane);
        block(0.4,y,front+0.05,0.06,1.68,0.05,aluminum);
      }
      for(let y=5.9;y<16.8;y+=0.4)
        block(8,y,front+0.012,9.8,0.022,0.03,sill);
      for(const px of [2.8,13.1]) block(px,10.8,front+0.055,0.53,12.6,0.13,pier);
      block(8,2.15,front+0.015,8.8,4.3,0.04,slate);
      for(let y=0.12;y<4.3;y+=0.16) block(8,y,front+0.05,8.8,0.05,0.06,sill);
      continue;
    }
    block(x,height+0.2,-d,w+0.8,0.4,h+0.8,roof);
    if (!flat) {
      const pitch = Math.min(0.18,3/w);
      for (const sign of [-1,1])
        block(x+sign*w/4,height+0.42+w*pitch/4,-d,w*0.52,0.24,h+0.85,roof,false,-sign*pitch);
    }
    if (d>=340 || name==='Academic wing') {
      for (let offset=-h/2+2;offset<h/2-1;offset+=3.2)
        block(x,height+(flat?0.51:2.15),-d+offset,w*0.78,0.15,2.6,'#293955');
    }
    if (name==='Engineering' || (d===fountain[1]+20 && Math.abs(x-fountain[0])===29)) continue;
    for (let level=0;level<floors;level++) {
      const y = level*3.8;
      block(x,y+2.1,-d,w+0.15,1.65,h+0.15,glass);
      block(x,y+3.38,-d,w+0.8,0.24,h+0.8,trim);
    }
    for (let j=-w/2+1.2;j<w/2-0.6;j+=3.6)
      block(x+j,height/2,-d,1.25,height,h+0.45,trim);
    for (let j=-h/2+1.2;j<h/2-0.6;j+=3.6)
      block(x,height/2,-d+j,w+0.45,height,1.25,trim);
    if (!name) continue;
    if (x===8 || x===7 || name==='6 Canteen') {
      block(x-w/2-0.3,1.5,-d,0.55,3,3,glass);
      block(x-w/2-1,3.2,-d,2.5,0.22,5,blueRoof);
    }
    const front = -d+h/2;
    block(x,1.55,front+0.18,4,3.1,0.46,glass);
    block(x,3.3,front+1,8,0.3,2.5,blueRoof);
    const canvas = document.createElement('canvas');
    canvas.width=768; canvas.height=96;
    const c = canvas.getContext('2d')!;
    c.fillStyle='#14344c'; c.fillRect(0,0,768,96);
    c.fillStyle='#fff3df'; c.textAlign='center'; c.font='bold 52px Arial';
    c.fillText(name.toUpperCase(),384,68,740);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;
    const plaque=new THREE.Mesh(new THREE.PlaneGeometry(8,1),new THREE.MeshBasicMaterial({map}));
    plaque.position.set(x,3.95,front+1);
    scene.add(plaque);
  }
  const crown = new THREE.IcosahedronGeometry(1,1);
  const leaves = material('#ffffff');
  for (const [x,d] of trees) {
    const height = 4+random()*3;
    block(x,height/2,-d,0.44,height,0.44,'#62513b',true);
    growTree(x,-d,height);
  }
  // Engineering rotunda and circular arrival drive.
  const [fx,fd] = fountain;
  const radial = (geometry:THREE.BufferGeometry, finish:THREE.Material, y:number, depth=fd) => {
    const mesh = new THREE.Mesh(geometry,finish);
    mesh.position.set(fx,y,-depth);
    mesh.castShadow = y>0.2;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };
  // Four-storey entrance with a double-height glazed lobby and rounded bays.
  const navy = material('#192c46',0.4,0.18);
  const ivory = material('#eeeae0');
  const frame = material('#586371');
  const unit = new THREE.BoxGeometry();
  const part = new THREE.Object3D();
  function facadePanel(x:number,y:number,z:number,w:number,h:number,t:number,finish:THREE.Material,yaw=0) {
    part.position.set(x,y,z);
    part.scale.set(w,h,t);
    part.rotation.y=yaw;
    instances.add(unit,finish,part);
  }
  function windowBay(x:number,y:number,z:number,angle=0,width=1.84,height=2.05) {
    const tall = height>4;
    const bar = (u:number,v:number,w:number,h:number,depth:number,mat:THREE.Material) =>
      facadePanel(x+u*Math.cos(angle)+depth*Math.sin(angle),y+v,z-u*Math.sin(angle)+depth*Math.cos(angle),w,h,0.065,mat,angle);
    bar(0,0,width,height,0.05,glass);
    const count = tall ? 5 : 3;
    for(let j=0;j<=count;j++) bar(width*(j/count-0.5),0,0.055,height,0.10,frame);
    for(let j=0;j<(tall?12:1);j++) bar(0,tall ? -height/2+j*height/12 : 0.47,width,0.06,0.11,frame);
    facadePanel(x,y+height/2+0.07,z,width+0.34,0.14,0.56,ivory,angle);
    facadePanel(x,y-height/2,z,width+0.16,0.09,0.35,ivory,angle);
  }
  for(const side of [-1,1]) {
    const wing=fx+side*29;
    for(let floor=0;floor<4;floor++) {
      const y=2+floor*3.8;
      for(let j=0;j<12;j++) {
        for(const face of [-1,1])
          windowBay(wing+face*5.5,y,-fd-j*3.6,face*Math.PI/2);
      }
      for(const offset of [-3.4,0,3.4]) windowBay(wing+offset,y,2-fd);
      for(const offset of [12,15.5,19,22.3]) windowBay(fx+side*offset,y,-18.5-fd);
      if(floor>=2)
        for(const offset of [5.5,8.5]) windowBay(fx+side*offset,y,-18.5-fd);
    }
    for(const offset of [-0.35,0,0.35])
      facadePanel(wing-side*4.9+offset,7.6,2.12-fd,0.18,15.2,0.38,ivory);
    windowBay(fx+side*7.35,3.85,-18.5-fd,0,5.6,7.35);
    facadePanel(fx+side*7.4,7.6,-17.9-fd,6.2,0.36,1.9,navy);
    // Projecting classroom windows above the recessed ground floor.
    const bx=fx+side*15.5;
    radial(new THREE.CylinderGeometry(8,8,11.65,64),ivory,9.65,fd+25.25).position.x=bx;
    for(const a of [-0.43,0,0.43])
      for(const y of [5.8,9.6,13.4])
        windowBay(bx+8*Math.sin(a),y,-25.25-fd+8*Math.cos(a),a,1.9);
  }
  const plaza=fd+19;
  radial(new THREE.CylinderGeometry(4.5,4.5,7.7,64),glass,3.85,plaza);
  radial(new THREE.CylinderGeometry(4.5,4.5,7.8,64),ivory,11.6,plaza);
  world.createCollider(RAPIER.ColliderDesc.cylinder(7.75,4.5).setTranslation(fx,7.75,-plaza));
  for(let i=-3;i<=3;i++) {
    const a=i*Math.PI/7;
    const x=fx+4.5*Math.sin(a), z=-plaza+4.5*Math.cos(a);
    windowBay(x,3.8,z,a,1.94,7.4);
    for(const y of [9.6,13.4]) windowBay(x,y,z,a,1.35);
    const edge=a+Math.PI/14;
    facadePanel(fx+4.53*Math.sin(edge),7.7,-plaza+4.53*Math.cos(edge),0.27,15.4,0.35,ivory,edge);
  }
  radial(new THREE.CylinderGeometry(5,5,0.36,64),navy,7.6,plaza);
  radial(new THREE.CylinderGeometry(4.75,4.75,0.95,64),ivory,15.05,plaza);
  const stripe = new THREE.SphereGeometry(4.48,12,24,0,Math.PI/8,0,Math.PI/2);
  const domeBlue = material('#2889bf',0.45,0.2);
  for(let i=0;i<16;i++) {
    part.position.set(fx,15.5,-plaza);
    part.scale.set(1,1.04,1);
    part.rotation.y=(i+0.5)*Math.PI/8;
    instances.add(stripe,i%2?domeBlue:ivory,part);
  }
  facadePanel(fx,20.52,-plaza,0.055,1.1,0.055,frame);
  // Stone-clad canopy supports and college name fascia.
  block(fx,3.7,-12.9-fd,9,0.52,5.6,navy);
  for(const side of [-1,1]) {
    const x=fx+side*3.65;
    block(x,1.74,-10.9-fd,0.92,3.48,0.92,stone,true);
    for(let j=0;j<14;j++) for(let k=0;k<4;k++)
      block(x-0.34+k*0.225,0.125+j*0.246,-10.42-fd,0.215,0.238,0.05,
        ['#786f62','#b5ac97','#d4cbb6','#999489'][(j*7+k*3+j*k)%4]);
  }
  const nameplate=document.createElement('canvas');
  nameplate.width=1536; nameplate.height=120;
  const ink=nameplate.getContext('2d')!;
  ink.fillStyle='#19273a'; ink.fillRect(0,0,1536,120);
  ink.fillStyle='#f5e8c7'; ink.font='bold 78px Arial'; ink.textAlign='center';
  ink.fillText('AMRITSAR COLLEGE OF ENGG. & TECHNOLOGY',768,87,1480);
  const signMap=new THREE.CanvasTexture(nameplate);
  signMap.colorSpace=THREE.SRGBColorSpace;
  const fascia=new THREE.Mesh(new THREE.PlaneGeometry(9,0.7),new THREE.MeshBasicMaterial({map:signMap}));
  fascia.position.set(fx,3.7,-10.08-fd);
  scene.add(fascia);

  // Drive, planted island and shallow central pool.
  radial(new THREE.RingGeometry(8.8,16,96),material('#b8b2a3'),0.058).rotation.x=-Math.PI/2;
  radial(new THREE.CylinderGeometry(8.8,8.8,0.14,96),material('#628043'),0.07);
  radial(new THREE.CylinderGeometry(2.65,2.75,0.48,64),material('#a56950'),0.26);
  radial(new THREE.CylinderGeometry(2.4,2.4,0.05,64),material('#579dad',0.13),0.51);
  world.createCollider(RAPIER.ColliderDesc.cylinder(0.25,2.7).setTranslation(fx,0.25,-fd));
  block(fx,0.14,-8.4-fd,2.5,0.04,11.2,'#b99179');
  for(let i=0;i<112;i++) {
    const a=i*Math.PI/56;
    if(Math.cos(a)<-0.98) continue;
    facadePanel(fx+8.8*Math.sin(a),0.13,-fd+8.8*Math.cos(a),0.5,0.22,0.22,i%2?ivory:navy,a);
    branch.position.set(fx+8.25*Math.sin(a),0.39,-fd+8.25*Math.cos(a));
    branch.scale.set(0.42,0.34,0.44);
    instances.add(crown,leaves,branch,new THREE.Color(i%5?'#436223':'#ad4553'));
  }
  for(const side of [-1,1]) {
    for(const offset of [-3.5,2.7]) createPalm(fx+side*5.3,-fd+offset,3.3+offset*0.12);
    for(let j=0;j<38;j++) {
      branch.position.set(fx+side*(11+j*0.31),0.58,-16.35-fd);
      branch.scale.set(0.48,0.58,0.52);
      instances.add(crown,leaves,branch,new THREE.Color('#345c2c'));
    }
  }
  for (const x of [39,87]) block(x,0.02,-228,0.12,0.025,56,'#efe9cd');
  for (const d of [200,228,256]) block(63,0.02,-d,48,0.025,0.12,'#efe9cd');
  for (const d of [201,255]) {
    for (const x of [59.5,66.5]) block(x,1.2,-d,0.12,2.4,0.12,trim,true);
    block(63,2.42,-d,7.12,0.12,0.12,trim);
  }
  instances.flush(scene);
  return updateGates;
}

