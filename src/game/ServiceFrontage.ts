import * as THREE from 'three';
import { buildings, lawWall, thirdGallery } from './campus.ts';

type Block = (x:number, y:number, z:number, w:number, h:number, d:number,
  finish:string | THREE.Material, collision?:boolean, tilt?:number) => void;

// A tile of staggered brick courses, with worn whitewash and dark mortar.
function brickwork(length:number, height:number, exposed:boolean) {
  const canvas=document.createElement('canvas');
  canvas.width=1024;
  canvas.height=1024;
  const ctx=canvas.getContext('2d')!;
  let seed=4057;
  const random=()=>(seed=seed*16807%2147483647)/2147483647;
  ctx.fillStyle=exposed?'#806351':'#756f65';
  ctx.fillRect(0,0,1024,1024);
  for(let row=0;row<64;row++) for(let col=-1;col<32;col++){
    const x=32*col+16*(row%2);
    const y=16*row;
    const v=Math.floor(44*random());
    ctx.fillStyle=exposed ? `rgb(${116+v},${62+v},${39+v})` :
      `rgb(${148+v},${138+v},${117+v})`;
    ctx.fillRect(x,y,30+random(),14+random());
    ctx.fillStyle='rgba(255,243,208,.35)';
    ctx.fillRect(x+1,y,29,1);
    ctx.fillStyle='rgba(34,28,21,.28)';
    ctx.fillRect(x+1,y+13,29,2);
  }
  for(let i=0;i<12000;i++){
    ctx.fillStyle=i%2?'rgba(252,238,209,.14)':'rgba(39,32,28,.16)';
    ctx.fillRect(random()*1024,random()*1024,random()*7,random()*5);
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.set(length/(32*0.235),height/(64*0.095));
  map.anisotropy=4;
  return new THREE.MeshStandardMaterial({map,bumpMap:map,bumpScale:0.10,roughness:0.97});
}

export function buildServiceFrontage(scene:THREE.Scene,block:Block) {
  const [wallX,wallD,wallW,length]=lawWall;
  const [,powerX,powerD,powerW,powerL]=buildings[1];
  const [,thirdX,thirdD,thirdW,thirdL,floors]=buildings[2];
  const powerFace=powerX-powerW/2;
  // The rear wall stays on the original building line. The gallery
  // projects over the paving, beyond the neighbouring switchgear canopy.
  const projection=thirdGallery[2];
  const thirdFace=thirdX-thirdW/2-projection;
  const wallStart=wallD-length/2;
  const wallEnd=wallD+length/2;
  const powerEnd=powerD+powerL/2;
  const wallH=6.4;
  const redLength=3.1;
  const wallFace=wallX-wallW/2;
  const steel='#52504b', dark='#282a28', rust='#704637', green='#426457';
  const cream='#eee0c4', buff='#c2a27b', white='#eae8dc';
  const cylinders: {matrix:THREE.Matrix4, color:THREE.Color}[]=[];
  function round(x:number,y:number,d:number,r:number,h:number,color:string) {
    const matrix=new THREE.Matrix4().makeScale(r,h,r).setPosition(x,y,-d);
    cylinders.push({matrix,color:new THREE.Color(color)});
  }

  block(wallX,wallH/2,-wallStart-redLength/2,wallW,wallH,redLength,
    brickwork(redLength,wallH,true),true);
  block(wallX,wallH/2,-wallD-redLength/2,wallW,wallH,length-redLength,
    brickwork(length-redLength,wallH,false),true);
  block(wallX,0.21,-wallD,wallW+0.09,0.42,length,'#74665a');
  block(wallX,wallH+0.04,-wallD,wallW+0.07,0.08,length,'#ab9481');
  for(let d=wallStart+redLength;d<wallEnd;d+=5.2) {
    block(wallFace-0.065,wallH/2,-d,0.15,wallH,0.24,'#9b9181');
    block(wallFace-0.1,0.36,-d,0.24,0.72,0.4,'#827567');
  }
  const drainD=wallStart+redLength-0.2;
  round(wallFace-0.24,3.28,drainD,0.055,6.45,'#939995');
  for(const y of [1.2,3.3,5.8]) block(wallFace-0.13,y,-drainD,0.36,0.05,0.15,steel);
  block(wallFace-0.35,0.17,-drainD,0.67,0.34,0.7,'#998d7a',true);
  round(wallFace-0.35,0.36,drainD,0.22,0.07,steel);

  // The light industrial cladding is set back behind the wall. The exposed
  // end above the switchgear has a shallow pitched roof and folded seams.
  const shedStart=wallStart+1.5;
  const shedLength=powerEnd-shedStart;
  const shedZ=-(powerEnd+shedStart)/2;
  const shedFace=powerFace+1.1;
  const shedWidth=powerW-1.1;
  const shedX=shedFace+shedWidth/2;
  const eave=10.45;
  const pitch=0.24;
  block(shedX,eave/2,shedZ,shedWidth,eave,shedLength,'#d7d5c8',true);
  for(let d=shedStart;d<powerEnd;d+=0.18)
    block(shedFace-0.022,8.36,-d,0.055,4.18,0.028,'#bdbbae');
  for(let d=shedStart;d<powerEnd;d+=4.5)
    block(shedFace-0.05,8.36,-d,0.09,4.18,0.085,'#959c99');
  for(const sign of [-1,1]) {
    block(shedX+sign*shedWidth/4,eave+pitch*shedWidth/4,shedZ,
      shedWidth*0.56,0.14,shedLength+0.28,'#a2aaa8',false,-sign*Math.atan(pitch));
    for(let u=0.09;u<shedWidth/2;u+=0.18) {
      const h=pitch*(shedWidth/2-u);
      const x=shedX+sign*u;
      block(x,eave+h/2-0.06,-powerEnd+0.1,0.181,h+0.12,0.2,'#d7d5c8');
      block(x,eave-3.5+h/2,-powerEnd-0.016,0.024,7+h,0.05,'#adafa8');
    }
  }
  block(shedX,7.62,-powerEnd-0.044,shedWidth,0.048,0.054,'#959d9e');
  block(shedX-0.92,9.82,-powerEnd-0.05,0.48,0.86,0.1,dark);
  for(let i=0;i<6;i++) block(shedX-0.92,9.5+i*0.12,-powerEnd-0.11,0.48,0.03,0.07,steel);
  round(shedFace+1.5,eave+0.6,powerD,0.19,1.5,rust);
  round(shedFace+1.5,eave+1.37,powerD,0.32,0.07,dark);

  // Vented electrical equipment and the green steel enclosure under the lean-to.
  const canopyX=powerFace-0.68;
  block(canopyX,3.78,-powerD,3.96,0.12,powerL+0.28,'#49483f',false,0.085);
  for(let d=wallEnd;d<=powerEnd;d+=0.2)
    block(canopyX,3.84,-d,3.96,0.068,0.045,steel,false,0.085);
  for(const d of [wallEnd+0.15,powerD,powerEnd-0.15]) {
    block(canopyX,3.61,-d,3.94,0.18,0.13,dark,false,0.085);
    block(powerFace-2.4,1.84,-d,0.105,3.48,0.105,rust,true);
    block(powerFace-1.87,3.03,-d,1.22,0.08,0.09,dark,false,0.77);
  }
  block(powerFace-2.41,3.44,-powerD,0.12,0.13,powerL,dark);
  block(powerFace+0.58,1.85,-powerD,1.15,3.7,powerL,'#6f7166',true);
  for(const d of [powerD-1.88,powerD+1.88]) {
    block(powerFace-0.58,1.27,-d,1.09,1.68,2.51,'#4b5652');
    for(let j=-7;j<=7;j++)
      block(powerFace-1.15,1.29,-d+j*0.15,0.19,1.48,0.067,'#79847c');
    for(const offset of [-0.68,0,0.68]) {
      round(powerFace-0.6,2.35,d+offset,0.08,0.54,dark);
      for(let j=0;j<4;j++) round(powerFace-0.6,2.18+j*0.11,d+offset,0.14,0.05,rust);
    }
  }
  const grilleX=powerFace-2.03;
  block(grilleX,0.3,-powerD,0.27,0.26,powerL,'#978874');
  // Only the main rails need collision. Leave the gaps between the bars open.
  for(let j=0;j<=40;j++) {
    const t=j%10===0 ? 0.085 : 0.03;
    block(grilleX,1.44,-wallEnd-j*powerL/40,t,2.16,t,green);
  }
  for(let j=0;j<=9;j++) {
    const t=j%3===0 ? 0.064 : 0.028;
    block(grilleX,0.36+j*0.24,-powerD,t,t,powerL,green,j%3===0);
  }
  round(powerFace-0.56,4.37,powerD-1.85,0.088,2.18,rust);
  block(powerFace-0.67,5.43,-powerD+1.85,0.34,0.15,0.16,rust,false,0.43);

  // Warm cream three-storey block, with deep open bays and projecting parapets.
  const floorH=3.8;
  const top=floorH*floors;
  const recess=2.36;
  const inner=thirdFace+recess;
  const bay=thirdL/3;
  const glass=new THREE.MeshStandardMaterial({color:'#304048',metalness:0.26,roughness:0.22});
  block(thirdX+(recess-projection)/2,top/2,-thirdD,thirdW+projection-recess,top,thirdL,cream,true);
  block(thirdFace+recess/2,0.085,-thirdD,recess,0.17,thirdL,'#a9a18e',true);
  for(let j=0;j<=3;j++) {
    const d=powerEnd+0.25+j*(thirdL-0.5)/3;
    if(j===0 || j===3){
      block(thirdFace+0.27,top/2+0.28,-d,0.66,top+0.56,0.67,cream,true);
      block(thirdFace+0.27,top+0.61,-d,1.24,0.17,1.15,buff);
    } else block(thirdFace+0.29,top/2,-d,0.58,top,0.5,cream,true);
    block(thirdFace-0.061,top/2,-d,0.035,top,0.13,buff);
  }
  for(let floor=0;floor<floors;floor++) {
    const y=floorH*floor;
    if(floor>0) {
      block(thirdFace+recess/2,y,-thirdD,recess+0.02,0.32,thirdL,cream);
      block(thirdFace+0.19,y+0.39,-thirdD,0.27,1.45,thirdL,cream);
      block(thirdFace+0.19,y+1.14,-thirdD,0.34,0.062,thirdL,'#c4b396');
    }
    for(let j=0;j<3;j++) {
      const z=-powerEnd-(j+0.5)*bay;
      block(inner-0.054,y+1.58,z,0.12,2.94,2.61,dark);
      if(floor===0) {
        for(const side of [-1,1]){
          block(inner-0.13,1.48,z+side*0.633,0.08,2.58,1.24,'#144334');
          block(inner-0.2,1.32,z+side*0.105,0.05,0.27,0.05,steel);
        }
      } else {
        block(inner-0.14,y+1.96,z,0.06,2.03,2.48,glass);
        for(const t of [-0.7,0.08,0.68])
          block(inner-0.2,y+1.96,z+t,0.07,2.1,0.045,steel);
        block(inner-0.2,y+2.47,z,0.07,0.055,2.53,steel);
        if((floor+j)%3===1) {
          block(inner-0.37,y+1.2,z+0.83,0.47,0.7,1.1,white);
          for(let k=0;k<7;k++) block(inner-0.62,y+0.97+k*0.072,z+0.83,0.03,0.03,0.9,steel);
        }
      }
    }
    for(let j=0;j<5;j++) {
      const x=inner+1.55+j*3.1;
      block(x,y+1.98,-thirdD-thirdL/2-0.02,1.86,1.77,0.065,glass);
      block(x,y+1.98,-thirdD-thirdL/2-0.07,0.08,1.78,0.064,white);
      block(x,y+1.06,-thirdD-thirdL/2-0.13,2,0.09,0.27,buff);
    }
  }
  block(thirdX-projection/2,top+0.08,-thirdD,thirdW+projection+0.25,0.42,thirdL+0.3,cream);
  block(thirdX-projection/2,top+0.34,-thirdD,thirdW+projection+0.6,0.12,thirdL+0.56,buff);

  // Street furniture on the building side of the tiled walk.
  const binX=thirdFace-0.27;
  const binD=powerEnd-0.53;
  block(binX,0.57,-binD,0.37,0.8,0.37,'#ae3225',true);
  round(binX,0.57,binD,0.275,0.8,'#ae3225');
  round(binX,0.98,binD,0.31,0.11,'#d34532');
  round(binX,1.13,binD,0.235,0.19,dark);
  round(binX,1.25,binD,0.28,0.082,'#bb3826');
  for(const s of [-1,1]) block(binX,1.12,-binD+s*0.246,0.14,0.25,0.06,'#b52d20');
  const drumX=powerFace-3.44;
  const drumD=wallEnd+0.33;
  block(drumX,0.6,-drumD,0.4,0.82,0.4,'#92271c',true);
  round(drumX,0.6,drumD,0.3,0.86,'#92271c');
  round(drumX,0.61,drumD,0.307,0.235,'#dfd5b9');
  for(const y of [0.2,0.46,0.76,1.02]) round(drumX,y,drumD,0.315,0.028,rust);
  const pipes=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,16),
    new THREE.MeshStandardMaterial({roughness:0.69}),cylinders.length);
  cylinders.forEach(({matrix,color},i)=>{
    pipes.setMatrixAt(i,matrix);
    pipes.setColorAt(i,color);
  });
  pipes.castShadow=pipes.receiveShadow=true;
  scene.add(pipes);
}
