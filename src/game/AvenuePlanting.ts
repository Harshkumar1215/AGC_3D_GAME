import * as T from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import type { StaticInstances } from './StaticInstances.ts';

function paint(width:number, height:number, draw:(ctx:CanvasRenderingContext2D)=>void) {
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  draw(canvas.getContext('2d')!);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

// The middle column follows the rachis. Both sides fold down from it, so
// the leaflets remain visible from underneath and in profile along the road.
function frond(fan:boolean) {
  const points:number[]=[], uv:number[]=[], triangles:number[]=[];
  const segments=16;
  for(let i=0;i<=segments;i++){
    const t=i/segments, theta=1.10-2.78*t;
    const x=(Math.sin(1.10)-Math.sin(theta))/2.78;
    const y=(Math.cos(theta)-Math.cos(1.10))/2.78;
    const width=fan ? 0.28 : 0.175;
    for(let j=-1;j<=1;j++){
      const sag=width*Math.abs(j)*(fan ? 0.26 : 1.48);
      points.push(x+sag*Math.sin(theta)*0.56,y-sag*(0.36+0.64*Math.cos(theta)),width*j);
      uv.push(t,(j+1)/2);
      if(i<segments && j<1) {
        const k=i*3+j+1;
        triangles.push(k,k+1,k+3,k+3,k+1,k+4);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(triangles);
  geo.computeVertexNormals();
  return geo;
}

export function avenuePlanting(instances:StaticInstances, world:RAPIER.World) {
  // Private sequence keeps the rest of the campus independent of planting density.
  let seed=1847;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  const bark=paint(256,1024,c=>{
    c.fillStyle='#897769';
    c.fillRect(0,0,256,1024);
    for(let y=0;y<1024;y+=2+random()*16) {
      c.fillStyle=random()<0.6 ? '#392c2325' : '#ebdbba20';
      c.fillRect(0,y,256,1+random()*7);
    }
    for(let y=0;y<1024;y+=12+random()*15) {
      for(const offset of [0,2]){
        c.strokeStyle=offset ? '#dec8a689' : '#33241eac';
        c.lineWidth=offset ? 1 : 2;
        c.beginPath();
        c.moveTo(0,y+offset);
        c.bezierCurveTo(80,y+offset-6,150,y+offset+6,256,y+offset);
        c.stroke();
      }
    }
    for(let i=0;i<6500;i++){
      c.fillStyle=i%2 ? '#b6ac843e' : '#33241e49';
      c.fillRect(random()*256,random()*1024,random()*6,random()*4);
    }
    const sheath=c.createLinearGradient(0,0,0,190);
    sheath.addColorStop(0,'#475027');
    sheath.addColorStop(0.75,'#82904ae0');
    sheath.addColorStop(1,'#76834d00');
    c.fillStyle=sheath;
    c.fillRect(0,0,256,190);
  });
  const trunk=new T.CylinderGeometry(0.76,1,1,10,8);
  const vertices=trunk.getAttribute('position');
  for(let i=0;i<vertices.count;i++){
    const t=vertices.getY(i)+0.5;
    const scale=1+0.48*(1-t)**18+0.27*t**9;
    vertices.setX(i,vertices.getX(i)*scale);
    vertices.setZ(i,vertices.getZ(i)*scale);
  }
  trunk.computeVertexNormals();
  const trunkMat=new T.MeshStandardMaterial({map:bark,roughness:0.96});
  const greens=['#233021','#303b21','#41462b','#77814d','#536432','#30432b'];
  function crown(fan:boolean) {
    const map=paint(1024,512,c=>{
      c.fillStyle='#969656';
      c.beginPath();
      c.moveTo(0,244);
      c.lineTo(fan?450:1024,256);
      c.lineTo(0,268);
      c.fill();
      const count=fan?53:144;
      for(let i=0;i<count;i++){
        const t=i/count, side=i%2 ? -1:1;
        const x=fan?334:56+t*906;
        const dx=fan ? 638-234*t*t : 42+random()*157;
        const dy=side*(fan ? t*245 : (0.51+random()*0.52)*Math.sin(t*Math.PI)**0.43*246);
        const w=fan?10:2.5+random()*6;
        const spread=fan?9:0;
        const bend=(random()-0.3)*54;
        c.fillStyle=greens[Math.floor(random()*greens.length)];
        c.beginPath();
        c.moveTo(x,256);
        c.quadraticCurveTo(x+dx*0.4+bend-w,256+dy*0.65+side*spread,x+dx,256+dy);
        c.quadraticCurveTo(x+dx*0.4+bend+w,256+dy*0.65-side*spread,x+w,256);
        c.fill();
      }
    });
    return {
      geo:frond(fan),
      mat:new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:0.34})
    };
  }
  const datePalm=crown(false);
  let fanPalm:ReturnType<typeof crown>|undefined;
  const part=new T.Object3D();
  function palm(x:number,z:number,height:number,fan=false) {
    const {geo,mat}=fan ? fanPalm??=crown(true) : datePalm;
    const reach=Math.min(height*0.37,3.15)*(0.97+random()*0.2);
    const stem=height-reach*0.52;
    const radius=Math.min(0.145,0.021*height)*(fan?1.42:1);
    const phase=random()*2*Math.PI;
    part.position.set(x,stem/2,z);
    part.rotation.set(0,phase,0);
    part.scale.set(radius,stem,radius);
    instances.add(trunk,trunkMat,part);
    world.createCollider(RAPIER.ColliderDesc.cylinder(stem/2,radius).setTranslation(x,stem/2,z));
    const count=fan?33:24;
    for(let i=0;i<count;i++){
      const t=i/(count-1);
      const dry=fan && i<5;
      const angle=dry ? -1.24+random()*0.43 : -0.97+1.89*t+random()*0.37;
      const size=reach*(0.73+random()*0.42);
      part.rotation.set((random()-0.5)*0.65,phase+2.4*i,angle,'YXZ');
      part.position.set(x,stem-0.28*(1-t),z);
      part.scale.set(size,size*(0.85+random()*0.41),size*(0.78+random()*0.4)*(fan?0.75:1));
      const tint=new T.Color(dry ? '#cb8456' : '#fffbe2').multiplyScalar(0.54+0.6*t+random()*0.17);
      instances.add(geo,mat,part,tint);
    }
  }

  // Rounded, clipped hedge with a second fringe of small leaf clusters.
  const foliage=paint(512,512,c=>{
    for(let i=0;i<14300;i++){
      const a=random()*2*Math.PI, r=Math.sqrt(random())*244;
      c.fillStyle=greens[Math.floor(random()*greens.length)];
      c.beginPath();
      c.ellipse(256+r*Math.cos(a),256+r*Math.sin(a),1+random()*4,2+random()*3,a+random(),0,Math.PI*2);
      c.fill();
    }
  });
  const leaf=new T.MeshLambertMaterial({map:foliage,alphaTest:0.44,side:T.DoubleSide});
  const bush=new T.SphereGeometry(0.5,10,8);
  const p=bush.getAttribute('position'), tex=bush.getAttribute('uv');
  const round=(v:number)=>0.5*Math.sign(v)*Math.pow(Math.abs(v*2),0.76);
  for(let i=0;i<p.count;i++){
    const size=1+0.09*Math.sin(31*p.getX(i)+17*p.getY(i)+55*p.getZ(i));
    p.setXYZ(i,round(p.getX(i))*size,round(p.getY(i))*size,round(p.getZ(i))*size);
    tex.setXY(i,tex.getX(i)*0.65+0.175,tex.getY(i)*0.65+0.175);
  }
  bush.computeVertexNormals();
  const spray=new T.PlaneGeometry(1,1);
  function shrub(x:number,z:number,width:number,height:number,depth:number) {
    const tint=new T.Color(random()<0.5 ? '#dadfc3' : '#ffedc4').multiplyScalar(0.68+random()*0.44);
    part.position.set(x,height*0.5,z);
    part.rotation.set(0,0,0);
    part.scale.set(width,height,depth);
    instances.add(bush,leaf,part,tint);
    for(let i=0;i<12;i++){
      const a=i*2.4, t=random()*0.86+0.1;
      const r=0.46*Math.sqrt(1-(2*t-1)**4);
      part.position.set(x+width*r*Math.sin(a),height*t,z+depth*r*Math.cos(a));
      part.rotation.set(-t,a,random()*Math.PI,'YXZ');
      part.scale.setScalar(Math.min(width,height,depth)*0.48);
      instances.add(spray,leaf,part,tint.clone().multiplyScalar(0.7+t*0.68));
    }
  }
  return {palm,shrub};
}
