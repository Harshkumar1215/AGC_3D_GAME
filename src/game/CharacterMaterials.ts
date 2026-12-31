import * as THREE from 'three';

type Finish = 'skin' | 'denim' | 'knit' | 'leather';
const cache = new Map<Finish, THREE.MeshStandardMaterial>();

function texture(bytes:Uint8Array,size:number) {
  const map=new THREE.DataTexture(bytes,size,size);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.anisotropy=4;
  map.needsUpdate=true;
  return map;
}

// Project the rest pose once. The UVs move with the bones, including at the knuckles.
export function finish(geo:THREE.BufferGeometry,kind:Finish) {
  const pos=geo.getAttribute('position');
  const uv=new Float32Array(pos.count*2);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    if(kind==='skin'){
      uv[2*i]=(x+160)/320;
      uv[2*i+1]=(132-z)/320;
    }else{
      uv[2*i]=(x+z*0.32)*5;
      uv[2*i+1]=(kind==='leather'?z-y*0.4:y-z*0.67)*5;
    }
  }
  geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  const cached=cache.get(kind);
  if(cached)return cached;

  const skin=kind==='skin',size=skin?512:256;
  const albedo=new Uint8Array(size*size*4),relief=new Uint8Array(albedo.length);
  let seed=731;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const byte=(v:number)=>Math.max(0,Math.min(255,v));
  const bell=(d:number)=>Math.exp(-d*d);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const p=4*(j*size+i),grain=random()-0.5;
    let brightness,roughness,height,red=0,blue=0;
    if(skin){
      const x=i*320/size-160,d=j*320/size-132;
      const mottling=Math.sin(x*0.37+Math.sin(d*0.43))*Math.sin(d*0.26+x*0.13);
      const vein=bell((x-6-0.19*d-3*Math.sin(d*0.085))/1.6)*bell((d-27)/58)
        +bell((x+18+0.32*d+2*Math.sin(d*0.14))/1.2)*bell((d-17)/49);
      const warm=bell((d-86)/11)+bell((d-126)/8);
      const pore=random()<0.055?1:0;
      const crease=bell((d+7+0.004*x*x)/0.8)+0.6*bell((d+11+0.004*x*x)/0.7);
      brightness=222+grain*31+mottling*9-22*pore-32*crease-13*warm;
      red=19*warm-36*vein;
      blue=11*vein-6*warm;
      height=132+grain*56-64*pore-67*crease+25*vein;
      roughness=158+grain*48+15*mottling;
    }else{
      const twill=Math.sin((i+j*0.75)*Math.PI/2);
      const yarn=Math.cos(i*Math.PI/2)*Math.sin(j*Math.PI/2);
      const weave=kind==='denim'?twill:kind==='knit'?yarn:0;
      const fade=Math.sin(j*Math.PI/16+Math.sin(i*Math.PI/32))*Math.cos(i*Math.PI/64);
      brightness=204+grain*65+weave*36+fade*11;
      roughness=(kind==='leather'?155:218)+grain*48;
      height=128+grain*57+weave*75;
    }
    albedo[p]=byte(brightness+red);
    albedo[p+1]=byte(brightness);
    albedo[p+2]=byte(brightness+blue);
    albedo[p+3]=255;
    relief[p]=byte(height);
    relief[p+1]=byte(roughness);
    relief[p+3]=255;
  }
  const detail=texture(relief,size);
  const mat=new THREE.MeshStandardMaterial({
    vertexColors:true,map:texture(albedo,size),roughnessMap:detail,
    bumpMap:detail,bumpScale:skin?0.00026:0.00048,roughness:1
  });
  cache.set(kind,mat);
  return mat;
}
