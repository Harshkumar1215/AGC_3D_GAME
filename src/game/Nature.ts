import * as T from 'three';
import { StaticInstances } from './StaticInstances.ts';

// Periodic octaves keep the height and roughness fields seamless at UV borders.
export function noiseField() {
  const data=new Uint8Array(256*256);
  const rng=()=>T.MathUtils.seededRandom();
  T.MathUtils.seededRandom(932);
  const smooth=(x:number)=>x*x*(3-2*x);
  const values=new Float32Array(data.length);
  for(let n=4;n<=128;n*=2) {
    const lattice=Float32Array.from({length:n*n},rng);
    const at=(x:number,y:number)=>lattice[x%n+(y%n)*n];
    for(let i=0;i<data.length;i++){
      const u=i%256*n/256,v=(i>>8)*n/256,x=Math.floor(u),y=Math.floor(v);
      const a=smooth(u-x),b=smooth(v-y);
      values[i]+=((at(x,y)*(1-a)+at(x+1,y)*a)*(1-b)+(at(x,y+1)*(1-a)+at(x+1,y+1)*a)*b)/Math.sqrt(n);
    }
  }
  for(let i=0;i<data.length;i++) data[i]=Math.min(255,values[i]*175);
  const tex=new T.DataTexture(data,256,256,T.RedFormat);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.repeat.set(16,3.47);
  tex.generateMipmaps=true;
  tex.minFilter=T.LinearMipmapLinearFilter;
  tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}

export function treeFactory(instances:StaticInstances) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const c=canvas.getContext('2d')!;
  const random=()=>T.MathUtils.seededRandom();
  for(let i=0;i<480;i++){
    const a=random()*6.28,r=Math.sqrt(random())*110;
    c.fillStyle=['#507736','#96ae52','#365e38','#749a40'][i%4];
    c.beginPath();
    c.ellipse(128+r*Math.cos(a),128+r*Math.sin(a),5+random()*9,3+random()*4,a+random(),0,6.284);
    c.fill();
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const leaf=new T.MeshStandardMaterial({map,alphaTest:0.45,side:T.DoubleSide,roughness:0.84});
  // Thin-leaf transmission approximation, weighted toward the sun-facing edges.
  leaf.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 sunlight=normalize(mat3(viewMatrix)*vec3(-38.,48.,12.));
      float through=pow(max(dot(-normalize(vViewPosition),sunlight),0.),3.);
      outgoingLight+=diffuseColor.rgb*vec3(1.4,1.15,0.48)*through*(1.-abs(dot(normal,sunlight)));
      #include <opaque_fragment>`);
  };
  const bark=new T.MeshStandardMaterial({color:'#58402f'});
  const twig=new T.CylinderGeometry(0.54,1,1,6);
  const card=new T.PlaneGeometry(1,1);
  const up=new T.Vector3(0,1,0);
  const part=new T.Object3D();
  function fork(base:T.Vector3,dir:T.Vector3,len:number,depth:number){
    const end=base.clone().addScaledVector(dir,len);
    part.position.lerpVectors(base,end,0.5);
    part.quaternion.setFromUnitVectors(up,dir);
    part.scale.set(len*0.064,len,len*0.064);
    instances.add(twig,bark,part);
    if(depth>0){
      for(let i=0;i<3;i++){
        const a=i*2.094+random()*1.8+base.x;
        const next=dir.clone().add(new T.Vector3(Math.cos(a),0.1,Math.sin(a))).normalize();
        fork(end,next,len*(0.61+random()*0.16),depth-1);
      }
    } else {
      part.position.copy(end);
      part.scale.setScalar(len*2.5);
      for(let j=0;j<3;j++){
        part.rotation.set(random()-0.5,j*1.047+base.z,random());
        instances.add(card,leaf,part);
      }
    }
  }
  return (x:number,z:number,h:number)=>fork(new T.Vector3(x,h*0.64,z),up,h*0.29,3);
}

export function dustCloud(scene:T.Scene) {
  const positions=new T.BufferAttribute(new Float32Array(900*3),3);
  for(let i=0;i<positions.count;i++)positions.setXYZ(i,Math.random()*40-20,Math.random()*12-2,Math.random()*40-20);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',positions);
  const points=new T.Points(geometry,new T.PointsMaterial({
    size:0.034,color:'#ffe9ba',transparent:true,opacity:0.33,depthWrite:false,blending:T.AdditiveBlending
  }));
  scene.add(points);
  return (dt:number,camera:T.Camera,enabled:boolean)=>{
    points.visible=enabled;
    if(!enabled||!dt)return;
    const shift=camera.position.clone().sub(points.position);
    points.position.copy(camera.position);
    for(let i=0;i<positions.count;i++){
      positions.setXYZ(i,T.MathUtils.euclideanModulo(positions.getX(i)+20+dt*0.32-shift.x,40)-20,
        T.MathUtils.euclideanModulo(positions.getY(i)+2+dt*0.12-shift.y,12)-2,
        T.MathUtils.euclideanModulo(positions.getZ(i)+20+Math.sin(i)*dt*0.13-shift.z,40)-20);
    }
    positions.needsUpdate=true;
  };
}
