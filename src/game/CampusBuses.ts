import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { fieldReturn, junction, pierRear, lawGateX } from './campus';
import type { RoadAudio } from './RoadAudio';

type Waypoint=[number,number,number?];
const inbound=lawGateX-1.65, outbound=lawGateX+1.65;
const gate=-pierRear;

// Sample rounded corners once, then drive by metres, independent of frame rate.
function route(fromLeft:boolean){
  const points:T.Vector2[]=[];
  const lengths:number[]=[];
  let distance=0;
  function add(p:T.Vector2){
    if(points.length) distance+=points[points.length-1].distanceTo(p);
    points.push(p); lengths.push(distance);
  }
  function section(...nodes:Waypoint[]){
    nodes.forEach(([x,z,r],i)=>{
      const p=new T.Vector2(x,z);
      if(!r){add(p);return;}
      const back=points[points.length-1].clone().sub(p).setLength(r).add(p);
      const next=nodes[i+1];
      const end=new T.Vector2(next[0],next[1]).sub(p).setLength(r).add(p);
      for(const q of new T.QuadraticBezierCurve(back,p,end).getPoints(32))add(q);
    });
    return distance;
  }
  const approach=fromLeft?section([-84,11],[-35,11]):section([84,47],[22,47]);
  const entry=fromLeft?section([inbound,11,10],[inbound,0]):
    section([-1.6,47,13],[-1.6,25,5],[inbound,6,5],[inbound,0]);
  const first=section([inbound,gate]);
  const j=-junction;
  section([inbound,j+1.7,11],[99,j+1.7,11],[99,-fieldReturn,10],[52,-fieldReturn,6],[39,-254,6],[18,-254,9],
    [18,j-1.7,10],[outbound,j-1.7,10],[outbound,-150]);
  const second=section([outbound,gate]);
  const exit=section([outbound,-1]);
  const merge=fromLeft?section([outbound,5,5],[-1.6,24,5],[-1.6,47,13],[-24,47]):
    section([outbound,11,10],[14,11]);
  section([fromLeft?-84:84,fromLeft?47:11]);
  function at(d:number){
    let lo=0,hi=points.length-1;
    while(hi-lo>1){
      const m=(hi+lo)>>1;
      if(lengths[m]<d)lo=m;else hi=m;
    }
    return points[lo].clone().lerp(points[hi],(d-lengths[lo])/(lengths[hi]-lengths[lo]));
  }
  return {at,distance,first,second,approach,entry,exit,merge,fromLeft};
}

function busModel(){
  const group=new T.Group();
  const parts:T.BufferGeometry[]=[];
  const amber=[-1,1].map(()=>new T.MeshBasicMaterial({color:'#a65a10'}));
  const brake=new T.MeshBasicMaterial({color:'#8c2014'});
  function part(g:T.BufferGeometry,x:number,y:number,z:number,color:string){
    const geo=g.index?g.toNonIndexed():g;
    const rgb=new T.Color(color);
    const colors=new Float32Array(geo.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i);
    geo.setAttribute('color',new T.BufferAttribute(colors,3));
    parts.push(geo.translate(x,y,z));
  }
  const box=(w:number,h:number,d:number,x:number,y:number,z:number,c:string,r=0.01)=>
    part(new RoundedBoxGeometry(w,h,d,1,r),x,y,z,c);
  const gold='#efab22',black='#182127',glass='#223c4b';
  box(2.46,2.77,8.6,0,1.84,0,gold,0.16);
  box(2.38,0.12,8.33,0,3.21,0,'#f3e8cd',0.06);
  box(1.55,0.2,2.6,0,3.32,0.4,'#b8b9af',0.08);
  const wheels:T.Group[]=[];
  for(const s of [-1,1]){
    box(0.06,1.24,8.25,s*1.22,2.27,0,black);
    for(let i=0;i<8;i++){
      box(0.04,1.04,0.91,s*1.25,2.29,i*1.02-3.57,glass);
      box(0.05,0.034,0.94,s*1.26,2.52,i*1.02-3.57,black);
    }
    box(0.04,0.16,8.42,s*1.23,1.45,0,black);
    box(0.04,0.06,8.4,s*1.23,1.29,0,'#f8edd2');
    box(0.11,0.39,0.22,s*1.38,2.39,-4.15,black);
    box(0.24,0.04,0.04,s*1.3,2.58,-4.1,black);
    box(2.25,1.21,0.065,0,2.24,s*4.28,glass,0.03);
    box(2.42,0.2,0.13,0,0.57,s*4.29,black);
    box(0.5,0.14,0.05,0,0.83,s*4.31,'#ffc42f');
    box(0.43,0.18,0.06,s*0.87,1,-4.31,'#fff5cb');
    for(const z of [-2.65,2.65]){
      const wheel=new T.Group();
      wheel.position.set(s*1.15,0.49,z);
      for(const [r,w,color] of [[0.48,0.29,0x171719],[0.29,0.31,0x9a9b93],[0.14,0.33,0x353b40]]){
        const hub=new T.Mesh(new T.CylinderGeometry(r,r,w,20).rotateZ(Math.PI/2),new T.MeshStandardMaterial({color}));
        wheel.add(hub);
      }
      const bolt=new T.Mesh(new T.BoxGeometry(0.33,0.04,0.04),new T.MeshStandardMaterial({color:0x555555}));
      bolt.position.y=0.2;wheel.add(bolt);
      group.add(wheel);wheels.push(wheel);
    }
    for(const end of [-1,1]){
      const lamp=new T.Mesh(new T.BoxGeometry(0.18,0.13,0.07),amber[s<0?0:1]);
      lamp.position.set(s*1.02,1.24,end*4.31);group.add(lamp);
    }
    const tail=new T.Mesh(new T.BoxGeometry(0.24,0.17,0.07),brake);
    tail.position.set(s*0.98,1,4.31);group.add(tail);
  }
  box(0.06,1.22,0.04,0,2.24,-4.33,black);
  for(let i=0;i<4;i++)box(1.1,0.055,0.055,0,1.05+i*0.105,-4.31,black);
  box(0.08,2.38,0.89,-1.26,1.68,-1.54,black);
  for(const k of [-1,1])box(0.05,1.88,0.35,-1.31,1.8,-1.54+k*0.21,glass);
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=80;
  const ctx=canvas.getContext('2d')!;
  ctx.fillStyle='#162533';ctx.fillRect(0,0,512,80);ctx.fillStyle='#fff7cf';
  ctx.textAlign='center';ctx.font='bold 43px Arial';ctx.fillText('AGC  •  CAMPUS BUS',256,56);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  for(const s of [-1,1]){
    const sign=new T.Mesh(new T.PlaneGeometry(2.05,0.32),new T.MeshBasicMaterial({map}));
    sign.position.set(0,2.99,s*4.31);sign.rotation.y=s<0?Math.PI:0;group.add(sign);
  }
  const shell=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:0.45}));
  shell.castShadow=shell.receiveShadow=true;group.add(shell);
  return {group,wheels,amber,brake};
}

// One road corridor is reserved while a bus crosses the median.
export class CampusBuses {
  private routes=[route(true),route(false)];
  private pool:ReturnType<CampusBuses['create']>[]=[];
  private timer=0;
  private time=0;
  private nextLeft=Math.random()<0.5;
  private crossing?:ReturnType<CampusBuses['create']>;
  private scene:T.Scene;
  private world:R.World;
  constructor(scene:T.Scene,world:R.World){this.scene=scene;this.world=world;}
  private create(){
    const model=busModel();
    this.scene.add(model.group);
    const body=this.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
    this.world.createCollider(R.ColliderDesc.cuboid(1.26,1.62,4.34),body);
    return {...model,body,path:this.routes[0],d:0,speed:0,active:false,called:false,warned:false,wait:0};
  }
  private start(){
    const path=this.routes[this.nextLeft?0:1];
    if(this.pool.some(b=>b.active && b.path.at(b.d).distanceTo(path.at(0))<14))return;
    let b=this.pool.find(bus=>!bus.active);
    if(!b){b=this.create();this.pool.push(b);}
    Object.assign(b,{active:true,path,d:0,speed:9,called:false,warned:false,wait:0});
    b.group.visible=true;
    b.body.setEnabled(true);
    const p=path.at(0);
    b.body.setTranslation({x:p.x,y:1.65,z:p.y},true);
    b.body.setRotation(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),path.fromLeft?-Math.PI/2:Math.PI/2),true);
    this.nextLeft=!this.nextLeft;
    this.timer+=120;
  }
  get reserveRoad(){return !!this.crossing;}
  update(dt:number,player:T.Vector3,yaw:number,sound:RoadAudio,roadClear:boolean,gateReady:boolean){
    this.time+=dt;this.timer-=dt;
    if(this.timer<=0){this.timer=Math.max(-dt,this.timer);this.start();}
    let request=false;
    for(const b of this.pool){
      if(!b.active)continue;
      const {path:r,d}=b;
      const pos=r.at(d);
      const forward=r.at(d+1).sub(r.at(d-1)).normalize();
      const gateD=d<(r.first+r.second)/2?r.first:r.second;
      const distance=gateD-d;
      const inboundTrip=gateD===r.first;
      let gap=Infinity;
      const crossingStart=r.fromLeft?r.exit:r.approach;
      const crossingEnd=r.fromLeft?r.merge:r.entry;
      if(d>crossingStart-20 && d<crossingEnd){
        if(!this.crossing)this.crossing=b;
        if(this.crossing!==b||!roadClear)gap=Math.max(0,crossingStart-d);
      }else if(this.crossing===b)this.crossing=undefined;
      const honk=()=>sound.honk(pos.x-player.x,pos.y-player.z,yaw,true);
      const stop=distance-(inboundTrip?7:10);
      if(distance>0 && !b.called){
        gap=Math.min(gap,Math.max(0,stop));
        if(stop<0.08 && b.speed<0.4){
          honk();b.called=true;b.wait=0.65;
        }
      }
      if(b.called){
        request=true;
        b.wait-=dt;
        if(distance>0 && (!gateReady||b.wait>0))gap=Math.min(gap,Math.max(0,stop));
        if(distance< -10)b.called=false;
      }
      // Check the swept centreline so the driver also sees around corners.
      if(player.y<4 && Math.hypot(player.x-pos.x,player.z-pos.y)<26){
        const person=new T.Vector2(player.x,player.z);
        let blocked=false;
        for(let i=0;i<=22;i+=0.5){
          if(r.at(d+i).distanceTo(person)<1.95){
            gap=Math.min(gap,Math.max(0,i-5));
            blocked=true;
            if(!b.warned && gap<8){honk();b.warned=true;}
            break;
          }
        }
        if(!blocked)b.warned=false;
      }else b.warned=false;
      for(const other of this.pool){
        if(!other.active||other===b)continue;
        const ahead=other.path.at(other.d).sub(pos);
        const along=ahead.dot(forward);
        if(along<=0||along>30||Math.abs(ahead.cross(forward))>2.95)continue;
        const heading=other.path.at(other.d+1).sub(other.path.at(other.d-1)).normalize();
        if(forward.dot(heading)>0.6 || other.d>d)
          gap=Math.min(gap,Math.max(0,along-10.5));
      }
      const turn=r.at(d+6).sub(pos).normalize().cross(forward);
      const limit=Math.abs(turn)>0.08?4.3:d<r.entry||d>r.exit?10:7.2;
      const target=Math.min(limit,Math.sqrt(6*gap));
      b.brake.color.set(target<b.speed-0.1||target<0.4?0xff3020:0x681711);
      const signal=r.at(d+13).sub(pos).normalize().cross(forward);
      b.amber.forEach((light,i)=>{
        const blink=(i===0?signal:-signal)>0.035 && this.time%0.8<0.4;
        light.color.set(blink?0xffb315:0x744711).multiplyScalar(blink?3:1);
      });
      b.speed=T.MathUtils.clamp(target,b.speed-4*dt,b.speed+2.2*dt);
      const move=Math.min(gap,b.speed*dt);
      // Final swept-spacing check for queues that extend around a bend.
      const nextPos=r.at(d+move);
      const axis=r.at(d+move+2).sub(r.at(d+move-2)).normalize();
      const blocked=this.pool.some(other=>{
        if(!other.active || b===other)return false;
        const offset=other.path.at(other.d).sub(nextPos);
        if(offset.lengthSq()>100)return false;
        const otherAxis=other.path.at(other.d+2).sub(other.path.at(other.d-2)).normalize();
        const cross=Math.abs(axis.cross(otherAxis)), dot=Math.abs(axis.dot(otherAxis));
        const length=4.42*(1+dot)+1.39*cross, width=1.39*(1+dot)+4.42*cross;
        return Math.abs(axis.dot(offset))<length && Math.abs(otherAxis.dot(offset))<length &&
          Math.abs(axis.cross(offset))<width && Math.abs(otherAxis.cross(offset))<width;
      });
      if(blocked){b.speed=0;continue;}
      b.d+=move;
      const p=r.at(b.d),t=r.at(b.d+2).sub(r.at(b.d-2));
      b.group.position.set(p.x,0.03,p.y);
      b.group.rotation.y=Math.atan2(-t.x,-t.y);
      b.body.setNextKinematicTranslation({x:p.x,y:1.65,z:p.y});
      b.body.setNextKinematicRotation(b.group.quaternion);
      b.wheels.forEach((wheel,i)=>{
        wheel.rotation.order='YXZ';
        wheel.rotation.x-=move/0.48;
        wheel.rotation.y=i%2===0?-turn:0;
      });
      if(b.d>=r.distance){
        b.active=false;b.group.visible=false;b.body.setEnabled(false);
      }
    }
    return request;
  }
}

