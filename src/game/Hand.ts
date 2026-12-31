import { finish } from './CharacterMaterials';
import * as THREE from 'three';

// Local dimensions in millimetres. The back of the hand faces +Y.
export function makeHand() {
  const wrist = new THREE.Bone();
  const forearm = new THREE.Bone();
  forearm.add(wrist);
  const bones = [forearm,wrist];
  const positions:number[]=[], colors:number[]=[], joints:number[]=[], weights:number[]=[], faces:number[]=[];
  const skin=new THREE.Color('#c18768');
  const nail=new THREE.Color('#dc9e87');
  const sides=32;
  function vertex(x:number,y:number,z:number,base:number,mix:number,tone:number,isNail=false){
    positions.push(x,y,z);
    const c=isNail?nail:skin;
    const warmth=isNail?0:Math.max(0,Math.min(1,(-z-82)/55));
    colors.push(c.r*tone,c.g*tone*(1-0.12*warmth),c.b*tone*(1-0.08*warmth));
    joints.push(base,base+1,0,0);
    weights.push(1-mix,mix,0,0);
  }
  function join(count:number,closed=true){
    const start=positions.length/3-count;
    for(let j=0;j<(closed?count:count-1);j++){
      const a=start+j,b=start+(j+1)%count;
      faces.push(a-count,a,b,b,b-count,a-count);
    }
  }
  // Cross-sections through wrist, metacarpals and the knuckle arch.
  const palm=[
    [-124,43,37,0],[-94,45,36,0],[-50,40,31,0],[-20,36,25,0],[0,35,24,0],
    [12,37,24,-1],[28,42,25,-2],[45,47,24,-2],[65,49,21,-1],
    [79,49,19,0],[86,48,18,1],[92,46,15,1],[96,42,10,0],[98,1,1,0]
  ];
  const roots=[-34,-11,12,33];
  for(const [k,[d,w,h,cy]] of palm.entries()){
    for(let j=0;j<sides;j++){
      const theta=2*Math.PI*j/sides;
      const x=w*Math.cos(theta),v=Math.sin(theta);
      const arch=2.35*Math.cos((x+11)*Math.PI/11.5)*Math.max(0,v)*THREE.MathUtils.smoothstep(d,15,80);
      const taper=d>65?Math.pow(x/49,2)*(x>0?11:4)*(d-65)/33:0;
      const y=cy+h*Math.sign(v)*Math.pow(Math.abs(v),0.83)+arch;
      const tendon = Math.cos((x+11)*Math.PI/11.5)*Math.max(0,v)*Math.sin(Math.PI*THREE.MathUtils.clamp(d/96,0,1));
      vertex(x,y+tendon*1.2,-d+taper,0,THREE.MathUtils.smoothstep(d,-24,22),
        0.86+0.14*v+arch*0.048+tendon*0.06);
    }
    if(k)join(sides);
  }
  const digits:THREE.Bone[][]=[];
  for(let i=0;i<5;i++){
    const thumb=i===4;
    const x=thumb?-28:roots[i],y=thumb?-6:2;
    const depth=[86,89,86,79,29][i];
    const [a,b,c]=[[39,24,19],[43,27,20],[40,25,19],[32,19,16],[32,29,23]][i];
    const radius=[11.4,11.7,10.8,9.4,15][i];
    const first=bones.length;
    const chain=[new THREE.Bone(),new THREE.Bone(),new THREE.Bone()];
    digits.push(chain);
    wrist.add(chain[0]);
    chain[0].position.set(x,y,-depth);
    chain[0].add(chain[1]);
    chain[1].position.z=-a;
    chain[1].add(chain[2]);
    chain[2].position.z=-b;
    bones.push(...chain);
    const end=a+b+c;
    // Blend the skin across each hinge so flexion never separates the segments.
    const rings=[
      [-14,0.8],[-6,1.1],[0,1.09],[6,1],[a*0.52,0.92],
      [a-6,0.93],[a-3,0.99],[a,1],[a+2,0.96],[a+5,0.9],
      [a+b-5,0.8],[a+b-2,0.85],[a+b,0.86],[a+b+3,0.8],
      [end-10,0.78],[end-6,0.76],[end-3,0.63],[end-1,0.4],[end,0.02]
    ];
    for(const [k,[d,r]] of rings.entries()){
      const distal=d>a+b/2;
      const mix=THREE.MathUtils.smoothstep(d,distal?a+b-6:a-7,distal?a+b+6:a+7);
      for(let j=0;j<sides;j++){
        const theta=2*Math.PI*j/sides;
        const v=Math.sin(theta);
        const width=radius*r;
        const crease=(k===6||k===8||k===11)?0.16:0;
        vertex(x+width*Math.cos(theta),y+width*v*0.94,-depth-d,
          first+Number(distal),mix,(0.80+0.20*v-crease)*(k<3?0.91:1));
      }
      if(k)join(sides);
    }
    // Curved nail plate with rounded cuticle and a thin lighter free edge.
    const rows=[[13,0.28],[12,0.49],[10,0.57],[6,0.56],[4,0.51],[3,0.38]];
    for(const [k,[offset,w]] of rows.entries()){
      for(let j=0;j<=8;j++){
        const u=(4-j)/4;
        vertex(x+radius*w*u,y+radius*(0.785-0.18*u*u-0.018*Math.max(0,7-offset)),
          -depth-end+offset,first+1,1,k===5?1.19:k===0?0.76:0.96,true);
      }
      if(k)join(9,false);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(joints,4));
  geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  const hand=new THREE.SkinnedMesh(geo,finish(geo,'skin'));
  hand.add(forearm);
  hand.bind(new THREE.Skeleton(bones));
  hand.scale.setScalar(0.001);
  hand.frustumCulled=false;

  function pose(grip:number,air:number,time:number){
    digits.forEach(([base,middle,tip],i)=>{
      if(i===4){
        base.rotation.set(-0.22-0.31*grip,0.73+0.18*air-0.18*grip,0.76,'YXZ');
        middle.rotation.set(-0.08-0.34*grip,-0.39,0);
        tip.rotation.set(-0.18-0.38*grip,-0.23,0);
        return;
      }
      const curl=(0.36+i*0.058)*(1-air)+grip*0.72+0.026*Math.sin(time*2+i*0.7);
      base.rotation.set(-curl*0.76,(1.35-i)*(0.067+0.088*air-0.057*grip),0,'YXZ');
      middle.rotation.x=-curl*1.13;
      tip.rotation.x=-curl*0.62;
    });
  }
  return {hand,wrist,pose};
}
