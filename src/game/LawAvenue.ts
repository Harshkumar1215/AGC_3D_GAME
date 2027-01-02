import * as T from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { StaticInstances } from './StaticInstances.ts';
import { avenuePlanting } from './AvenuePlanting.ts';
import { lawFenceX, fenceRuns, lawWall } from './campus.ts';

type Block = (x:number,y:number,z:number,w:number,h:number,d:number,
  finish:string|T.Material,collision?:boolean,tilt?:number)=>void;

// Printed surfaces receive the same shade as the wall and foliage around them.
function print(scene:T.Scene,x:number,y:number,z:number,w:number,h:number,angle:number,
  draw:(c:CanvasRenderingContext2D)=>void){
  const canvas=document.createElement('canvas');
  canvas.width=512;
  canvas.height=Math.round(512*h/w);
  const ctx=canvas.getContext('2d')!;
  ctx.scale(1,canvas.height/640);
  ctx.fillStyle='#f1ecdc';
  ctx.fillRect(0,0,512,640);
  ctx.textAlign='center';
  draw(ctx);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=8;
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map}));
  mesh.rotation.y=angle;
  mesh.position.set(x,y,z);
  mesh.receiveShadow=true;
  scene.add(mesh);
}

function heading(c:CanvasRenderingContext2D) {
  c.fillStyle='#202f54';
  c.beginPath();
  c.moveTo(34,112); c.lineTo(80,27); c.lineTo(128,112);
  c.lineTo(80,78); c.fill();
  c.font='900 53px Arial'; c.fillText('AMRITSAR',308,78,348);
  c.fillStyle='#9e352e';
  c.font='bold 23px Arial'; c.fillText('GROUP OF COLLEGES',305,109,340);
}

export function lawPosters(scene:T.Scene,edge:number,signZ:number,front:number){
  print(scene,edge-0.09,5.12,signZ,2.42,2.3,-Math.PI/2,c=>{
    heading(c);
    c.font='bold 41px Arial'; c.fillText('CONGRATULATIONS',256,177,480);
    c.fillStyle='#263858'; c.fillRect(35,199,442,322);
    c.fillStyle='#e5b66b';
    c.font='220px Georgia'; c.fillText('⚖',256,425);
    c.font='bold 37px Arial'; c.fillText('AMRITSAR LAW COLLEGE',256,490,410);
    c.fillStyle='#283857'; c.font='bold 30px Arial'; c.fillText('ACADEMIC EXCELLENCE',256,594,465);
  });
  print(scene,edge-0.2,13.41,front-5.65,10.6,1,-Math.PI/2,c=>{
    c.fillStyle='#1f3659'; c.font='bold 39px Arial'; c.scale(1,10);
    c.fillText('AMRITSAR LAW COLLEGE',256,46,490);
  });
}

export function buildAvenueGardens(scene:T.Scene,instances:StaticInstances,world:RAPIER.World,block:Block){
  const {palm,shrub}=avenuePlanting(instances,world);
  const x=lawFenceX-0.71;
  for(const [start,end] of fenceRuns){
    block(x,0.041,-(start+end)/2,1.43,0.08,end-start,'#50552c');
    for(let d=start+0.64;d<end-0.45;d+=1.35)
      shrub(x+0.2,-d,0.88,0.59+0.12*Math.cos(d*2),1.61);
    for(let d=start+2.4;d<end-0.6;d+=4.35){
      if (d>108 && d<123) continue;
      palm(x-(d>66 && d<75?0.39:0.06),-d,7.6+1.3*Math.sin(d*7));
      shrub(x,-d+1.26,1.1,1.35+0.48*Math.cos(d),1.24);
    }
  }
  // The trough is behind the footpath. No palms grow between the kerb and the road.
  const [,mid,,length]=lawWall;
  block(-1.87,0.048,-mid,4.26,0.094,length,'#514935');
  block(-3.91,0.125,-mid,0.17,0.135,length,'#9c9784');
  for(let i=0;i<10;i++){
    const d=mid-length/2+1.6+i*4.13;
    palm(-2.97+0.16*Math.cos(i),-d,8.75+Math.cos(i*4.3)*1.05);
    shrub(-1.97,-d+0.31,1.48,1.97+0.38*Math.sin(i),1.77);
    shrub(-2.43,-d-1.56,1.36,1.53+0.4*Math.cos(i),1.57);
    shrub(-0.74,-d-0.65,1.35,1.22,2.68);
  }
  // A second layer of foliage screens the boundary between trunks.
  for(let d=22;d<110;d+=3.2){
    const signClearance = [32,47,70.5,84,97].some(depth=>Math.abs(d-depth)<4.6);
    shrub(-16.12,-d,1.26,signClearance ? 1.22 : 2.5+0.68*Math.sin(d*1.66),3.4);
    if(!signClearance && Math.cos(d*3)>0) palm(-16.38,-d,4.8+Math.sin(d*2.3),true);
  }
  palm(-3.21,-104.45,5.85);
  shrub(-2.95,-105.9,1.15,1.41,1.94);
  shrub(-2.75,-109.6,1.38,1.7,1.47);

  // The wall steps back here. The railing gaps open directly onto the garden paths.
  palm(-17.46,-111.96,9.3,true);
  palm(-21.1,-111.2,6.8);
  for(let j=0;j<7;j++)shrub(-19-j*2,-111.14,2.38,1.92+0.3*Math.cos(j),1.58);
  palm(-20.7,-113.5,8.1,true);
  for(const [px,d,h] of [[-18,120,4.3],[-22.7,124,6.1],[-28.6,119.5,7.8],
    [-21,136,5.3],[-30.8,132,8.1],[-28,141,6.3],[-18.3,142,5.1]]){
    palm(px,-d,h);
    shrub(px,-d,2.36,0.71,2.26);
  }
  // Planted islands just inside the breaks in the railing.
  for(const [px,d] of [[-19,112.84],[-20.3,121.37],[-21.3,141.12]]){
    for(let j=0;j<32;j++){
      const a=j*Math.PI/16;
      const bx=px+2.65*Math.sin(a), bz=-d+1.48*Math.cos(a);
      block(bx,0.094,bz,0.17+0.39*Math.abs(Math.cos(a)),0.16,0.14+0.21*Math.abs(Math.sin(a)),
        j%3===0?'#754632':'#956248');
      if(j%4===0) shrub(px+1.88*Math.sin(a),-d+0.87*Math.cos(a),0.87,0.65+0.27*Math.sin(2*a),0.88);
    }
    palm(px,-d,3.96);
  }
  for(let d=119.6;d<143;d+=1.8)shrub(-32,-d,1.36,1.1,2);
  for(const d of [121,132,140]){
    for(const offset of [-0.76,0.76])
      block(-26.85,0.23,-d+offset,0.6,0.46,0.12,'#504b42',true);
    for(let i=0;i<4;i++) {
      block(-27.15+i*0.16,0.48,-d,0.14,0.06,2.13,'#386550');
      block(-27.15,0.58+i*0.13,-d,0.065,0.11,2.13,'#386550');
    }
  }

  // Both directions see the printed side of the boards. Keep posts behind the rail.
  for(const [d,title,detail] of [
    [32,'D.Pharm.','PHARMACY'],[47,'B.Tech.','ENGINEERING'],
    [70.5,'LL.B.','B.A. LL.B.'],[84,'MBA','MANAGEMENT'],
    [97,'AMRITSAR','LAW COLLEGE'],[113.68,'NAAC','NBA']
  ] as const){
    const px=lawFenceX-0.43;
    block(px,0.81,-d,0.07,1.62,0.074,'#36372e');
    block(px,2.28,-d,1.09,1.34,0.055,'#52473a');
    for(const side of [-1,1])print(scene,px,2.28,-d+side*0.033,1.04,1.29,side>0?0:Math.PI,c=>{
      c.strokeStyle='#665346'; c.lineWidth=5; c.strokeRect(19,20,474,600);
      c.fillStyle='#223345';
      if(title==='NAAC'){
        c.fillStyle='#537c87'; c.font='bold 99px Arial'; c.fillText(title,192,186,300);
        c.fillStyle='#baad92'; c.font='bold 55px Arial'; c.fillText('GRADE',185,252);
        c.font='bold 205px Arial'; c.fillText('A',392,251,126);
        c.fillRect(58,296,392,2); c.fillStyle='#537c87';
        c.font='900 122px Arial'; c.fillText(detail,256,432);
        c.font='bold 29px Arial'; c.fillText('ACCREDITED COURSES',256,480,402);
        c.fillStyle='#312f2a'; c.font='bold 34px Arial'; c.fillText('CE | CSE | ECE | ME',256,546);
      } else {
        heading(c);
        c.fillStyle='#212331';
        c.font='900 98px Arial'; c.fillText(title,256,308,421);
        c.font='900 85px Arial'; c.fillText(detail,256,501,420);
        if(title==='LL.B.'){
          c.font='30px Arial';
          c.fillText('3 Years',256,354); c.fillText('5 Years',256,550);
        }
      }
    });
  }
}
