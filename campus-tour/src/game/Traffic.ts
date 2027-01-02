import type { RoadAudio } from './RoadAudio';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const loop = 170;
const stopLine = -7;
const wrap = (s: number) => (s + loop * 1.5) % loop - loop / 2;
const paint = ['#a12520','#ebebdf','#194c73','#333b43','#ddb043','#7d8994'];

function vehicleModel(kind: number) {
  const van = kind === 2;
  const length = [4.4,4.7,5.4][kind];
  const height = [1.46,1.78,2.32][kind];
  const parts: THREE.BufferGeometry[] = [];
  function add(g: THREE.BufferGeometry, x: number, y: number, z: number, hex: string) {
    const geometry = g.index ? g.toNonIndexed() : g;
    const color = new THREE.Color(hex);
    if(hex==="#fff6ce" || hex==="#e21e16") color.multiplyScalar(5);
    const colors = new Float32Array(geometry.attributes.position.count * 3);
    for (let i=0; i<colors.length; i+=3) color.toArray(colors,i);
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
    parts.push(geometry.translate(x,y,z));
  }
  function box(w:number,h:number,d:number,x:number,y:number,z:number,color:string,r=0.03) {
    add(new RoundedBoxGeometry(w,h,d,1,r),x,y,z,color);
  }
  const base = van ? 1.22 : kind ? 1.08 : 0.94;
  const body = new RoundedBoxGeometry(length,base-0.24,1.86,2,0.16);
  body.translate(0,(base+0.24)/2,0);
  const cabin = length - (kind ? 1.18 : 1.82);
  const center = kind ? -0.43 : -0.16;
  const glass = new RoundedBoxGeometry(cabin,height-base+0.09,1.74,2,0.11);
  const pos = glass.attributes.position;
  for (let i=0;i<pos.count;i++) {
    const t = pos.getY(i)/(height-base+0.09)+0.5;
    pos.setX(i,pos.getX(i)*(1-t*(van ? 0.08 : kind ? 0.18 : 0.33)));
    pos.setZ(i,pos.getZ(i)*(1-t*0.13));
  }
  glass.computeVertexNormals();
  add(glass,center,(height+base)/2-0.045,0,'#172b38');
  box(cabin*(van ? 0.94 : kind ? 0.84 : 0.71),0.09,1.54,center,height-0.04,0,van?'#edeae1':'#272d34');
  if (van) box(2.76,height-base,1.8,-1.23,(height+base)/2,0,'#ece8dd',0.1);
  box(0.06,0.26,1,length/2,0.58,0,'#171b1d');
  for (const side of [-1,1]) {
    box(length-0.4,0.095,0.07,0,0.3,side*0.93,'#22262b');
    box(0.024,base-0.4,0.02,-0.04,base/2+0.14,side*0.932,'#252b34');
    for (const door of [-0.97,0.17])
      box(0.22,0.046,0.04,door,base-0.14,side*0.94,'#bbc0c7');
    if(kind===1) box(2.3,0.065,0.07,-0.4,height+0.04,side*0.62,'#777f87');
    for(let i=0;i<3;i++) box(0.05,0.019,0.96,length/2+0.035,0.5+i*0.07,0,'#9ca3a9');
    box(0.09,height-base,0.08,0,(height+base)/2,side*0.81,'#15191e');
    box(0.22,0.14,0.22,0.83,base+0.08,side*0.97,'#23252a');
    box(0.08,0.16,0.4,length/2-0.03,base-0.2,side*0.62,'#fff6ce');
    box(0.08,0.22,0.36,-length/2+0.03,base-0.2,side*0.64,'#e21e16');
    box(0.06,0.14,0.48,side*length/2,0.45,0,'#ece7cf');
    for (const end of [-1,1]) {
      const x = end*(length/2-0.8);
      const arch=new THREE.TorusGeometry(0.38,0.042,6,20,Math.PI);
      add(arch,x,0.36,side*0.94,'#20232a');
      for(let k=0;k<4;k++) add(new THREE.BoxGeometry(0.38,0.034,0.022).rotateZ(k*Math.PI/4),x,0.36,side*1.014,'#d3dde4');
      for (const [radius,offset,color] of [[0.355,0.87,'#151518'],[0.21,0.992,'#a9afb2'],[0.1,1.005,'#41454a']] as const)
        add(new THREE.CylinderGeometry(radius,radius,offset<0.9?0.24:0.02,20).rotateX(Math.PI/2),x,0.36,side*offset,color);
    }
  }
  return { length,height,body,trim:mergeGeometries(parts) };
}

type Car = {
  lane:number; target:number; progress:number; cooldown:number; cruise:number; offset:number;
  warned:boolean; s:number; speed:number; half:number; y:number; body:RAPIER.RigidBody;
  index:number; meshes:THREE.InstancedMesh[];
};

export class Traffic {
  private cooldown = 0;
  private time = 0;
  private readonly lamps = ['#ff2715','#ffb000','#00fa70'].map(color =>
    new THREE.MeshBasicMaterial({color,toneMapped:false}));
  private readonly roads: {direction:number; centers:number[]; cars:Car[]}[] = [];
  private readonly transform = new THREE.Object3D();

  constructor(scene:THREE.Scene, world:RAPIER.World) {
    const steel = new THREE.MeshStandardMaterial({color:'#363a40',metalness:0.5});
    const white = new THREE.MeshStandardMaterial({color:'#e8e4d3'});
    function fixture(g:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number) {
      const mesh = new THREE.Mesh(g,m);
      mesh.position.set(x,y,z);
      mesh.castShadow = y>0.1;
      scene.add(mesh);
      return mesh;
    }
    for (const dir of [1,-1]) {
      const x = dir===1 ? -3 : -stopLine;
      const z = 29-dir*22;
      fixture(new THREE.BoxGeometry(0.36,0.018,17.5),white,stopLine*dir,0.036,29-dir*10);
      fixture(new THREE.CylinderGeometry(0.11,0.16,6.5,12),steel,x,3.25,z);
      world.createCollider(RAPIER.ColliderDesc.cylinder(3.25,0.16).setTranslation(x,3.25,z));
      fixture(new THREE.BoxGeometry(0.16,0.16,10),steel,x,6.36,z+dir*5);
      for (const offset of [0,9.8]) {
        const head = new THREE.Group();
        head.position.set(x,offset ? 5.48 : 3.76,z+dir*offset);
        head.rotation.y = -dir*0.76;
        scene.add(head);
        head.add(new THREE.Mesh(new RoundedBoxGeometry(0.78,2.05,0.46,2,0.1),steel));
        this.lamps.forEach((m,i)=>{
          const lens = new THREE.Mesh(new THREE.SphereGeometry(0.256,20,12),m);
          lens.scale.z = 0.42;
          lens.position.set(0,(1-i)*0.62,0.24);
          head.add(lens);
        });
      }
    }
    const stripes = new THREE.InstancedMesh(new THREE.BoxGeometry(6,0.012,0.48),white,38);
    const matrix = new THREE.Matrix4();
    for (let i=0;i<38;i++) stripes.setMatrixAt(i,matrix.makeTranslation(0,0.035,10.5+i));
    stripes.receiveShadow = true;
    scene.add(stripes);
    const models = [0,1,2].map(kind=>{
      const model = vehicleModel(kind);
      const meshes = [
        new THREE.InstancedMesh(model.body,new THREE.MeshStandardMaterial({metalness:0.42,roughness:0.25}),8),
        new THREE.InstancedMesh(model.trim,new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.32}),8)
      ];
      meshes[1].material.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
          'totalEmissiveRadiance += max(vColor.rgb-vec3(1.0),vec3(0.0));');
      };
      for (const mesh of meshes) {
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        scene.add(mesh);
      }
      return {...model,meshes,count:0};
    });
    // Lane zero is the left-hand driving lane on each carriageway.
    // Leave the outer shoulders clear for campus buses.
    for(const direction of [1,-1]){
      const centers=direction===1 ? [14.9,20,25] : [43.1,38,33];
      const cars:Car[]=[];
      for(let i=0;i<12;i++){
        const lane=i%3;
        const kind=(Math.floor(i/3)+lane+(direction===1?0:1))%3;
        const model=models[kind];
        const index=model.count++;
        const s=wrap(-68+Math.floor(i/3)*loop/4+lane*13+5*Math.sin(i*17+direction));
        const offset=.29*Math.sin(i*5+direction);
        const z=centers[lane]+offset;
        const cruise=[14.8,11.7,8.4][kind]+1.55*Math.cos(i*9+direction);
        const y = model.height/2;
        const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(direction*s,y,z));
        world.createCollider(RAPIER.ColliderDesc.cuboid(model.length/2,y,0.94),body);
        model.meshes[0].setColorAt(index,new THREE.Color(paint[(i+lane*2)%paint.length]));
        cars.push({lane,target:lane,progress:0,cooldown:0,cruise,offset,warned:false,s,speed:s< -24||s>0?cruise*.75:0,half:model.length/2,y,body,index,meshes:model.meshes});
      }
      this.roads.push({direction,centers,cars});
    }
    this.update(0,new THREE.Vector3());
  }

  get crossingClear(){
    return this.roads.every(({cars})=>cars.every(c=>Math.abs(c.s)>19+c.half));
  }

  update(dt:number,player:THREE.Vector3,sound?:RoadAudio,yaw=0,reserve=false) {
    this.cooldown=Math.max(0,this.cooldown-dt);
    let activity=0;
    this.time = (this.time+dt)%21;
    const phase = reserve || this.time<7 ? 0 : this.time<18 ? 2 : 1;
    this.lamps.forEach((m,i)=>m.color.set(['#ff2715','#ffb000','#00fa70'][i]).multiplyScalar(i===phase?3:0.035));
    for (const {cars,direction,centers} of this.roads) {
      // During a merge, both lanes are reserved. Check the circular road
      // distance so a car wrapping at the world boundary is still visible.
      const space=(car:Car,lane:number)=>{
        let ahead=loop, behind=loop, leader=car.cruise, rearSpeed=0;
        for(const other of cars){
          if(other===car || (other.lane!==lane && other.target!==lane))continue;
          const distance=(other.s-car.s+loop)%loop;
          const margin=other.half+car.half;
          if(distance-margin<ahead){ahead=distance-margin;leader=other.speed;}
          if(loop-distance-margin<behind){behind=loop-distance-margin;rearSpeed=other.speed;}
        }
        return {ahead,behind,leader,rearSpeed};
      };
      for(const car of cars){
        car.cooldown=Math.max(0,car.cooldown-dt);
        const current=space(car,car.lane);
        const passing=current.ahead<32 && car.cruise>current.leader+1.2;
        // Finish before the crossing. Never weave through a queue at red.
        if(car.lane===car.target && car.cooldown===0 && car.speed>4 &&
           (car.s>14 || car.s<(reserve?-51:-39)) && current.ahead>4){
          const right=car.lane+1,left=car.lane-1;
          for(const lane of passing?[right,left]:[left]){
            if(lane<0 || lane>=centers.length)continue;
            const next=space(car,lane);
            const rearGap=6+Math.max(0,next.rearSpeed-car.speed)*2;
            const frontGap=9+Math.max(0,car.speed-next.leader)*1.8;
            if(next.behind<rearGap || next.ahead<frontGap)continue;
            if(passing ? next.ahead<current.ahead+5 : next.ahead<35 || next.behind<14)continue;
            const person=direction*player.x-car.s;
            if(person> -5 && person<35 && Math.abs(player.z-centers[lane])<4)continue;
            car.target=lane;
            break;
          }
        }
        const changing=car.target!==car.lane;
        const clearance=changing?Math.min(current.ahead,space(car,car.target).ahead):current.ahead;
        let gap=clearance-1.9;
        const limit=car.cruise;
        const from=centers[car.lane]+car.offset,to=centers[car.target]+car.offset;
        let z=THREE.MathUtils.lerp(from,to,THREE.MathUtils.smoothstep(car.progress,0,1));
        const front = car.s+car.half;
        const line = (reserve?-21:stopLine)-front;
        if (line>=-0.001 && (phase===0 || (phase===1 && line+0.001>=car.speed**2/10)))
          gap = Math.min(gap,line);
        const pedestrian = direction*player.x-front;
        const lateral=Math.max(0,Math.min(z,to)-player.z,player.z-Math.max(z,to));
        if (lateral>2.3 || pedestrian<0 || pedestrian>22) car.warned=false;
        if (lateral<1.9 && pedestrian>=0 && pedestrian-1.4<gap) {
          // Only the approaching driver whose path is blocked may warn once.
          if (!car.warned && this.cooldown===0 && pedestrian<Math.max(4,car.speed*1.55)
              && (car.speed>0.5 || gap>2)) {
            sound?.honk(direction*front-player.x,z-player.z,yaw);
            car.warned=true;
            this.cooldown=1.8;
          }
          gap=Math.min(gap,pedestrian-1.4);
        }
        const target = Math.min(limit,Math.sqrt(9*Math.max(0,gap)));
        car.speed = Math.max(car.speed-5*dt,Math.min(target,car.speed+3*dt));
        const travel=Math.max(0,Math.min(gap,car.speed*dt));
        const s=car.s+travel;
        car.s = wrap(s);
        // Travel along a smooth 22 m arc. A stopped car cannot slide sideways.
        const previousZ=z;
        if(changing){
          car.progress=Math.min(1,car.progress+travel/22);
          z=THREE.MathUtils.lerp(from,to,THREE.MathUtils.smoothstep(car.progress,0,1));
          if(car.progress>=1){
            car.lane=car.target;
            car.progress=0;
            car.cooldown=3.5;
          }
        }
        const x = direction*car.s;
        activity+=car.speed/limit/(1+((x-player.x)**2+(z-player.z)**2)/125);
        // Teleport at the loop boundary without sweeping across the whole road.
        if (s>=loop/2) car.body.setTranslation({x,y:car.y,z},true);
        car.body.setNextKinematicTranslation({x,y:car.y,z});
        this.transform.position.set(x,0.02,z);
        this.transform.rotation.y=(direction===1?0:Math.PI)-Math.atan2(direction*(z-previousZ),Math.max(.001,travel));
        car.body.setNextKinematicRotation(this.transform.quaternion);
        this.transform.updateMatrix();
        for (const mesh of car.meshes) {
          mesh.setMatrixAt(car.index,this.transform.matrix);
          mesh.instanceMatrix.needsUpdate = true;
        }
      }
    }
    sound?.update(player.z,Math.min(1,activity/2));
  }
}
