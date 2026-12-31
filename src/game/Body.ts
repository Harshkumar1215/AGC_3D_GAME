import { finish } from './CharacterMaterials';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Cross sections from top to bottom, in metres. Vary the depth around each
// ring so the creases follow the fabric instead of forming parallel bands.
type Ring = [height:number,width:number,depth:number,centerZ:number,fold?:number];
function cloth(rows:Ring[], tint:string) {
  const points:number[]=[], colors:number[]=[], indices:number[]=[];
  const base=new THREE.Color(tint);
  const count=48;
  rows.forEach(([y,w,h,z,f=0],i)=>{
    for(let j=0;j<count;j++){
      const a=j*Math.PI*2/count;
      const r=1+f*Math.sin(3*a+i*1.8)+0.012*Math.cos(7*a+y*20);
      points.push(w*r*Math.sin(a),y+f*0.08*Math.sin(a*2+i),z-h*r*Math.cos(a));
      const light=(0.94+0.36*(r-1)+0.09*Math.cos(a*2))*(j===12||j===36?0.6:1);
      colors.push(base.r*light,base.g*light,base.b*light);
      const v=i*count+j,n=i*count+(j+1)%count;
      if(i) indices.push(v-count,n-count,v,n-count,n,v);
    }
  });
  const mesh=new THREE.BufferGeometry();
  mesh.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  mesh.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  mesh.setIndex(indices);
  mesh.computeVertexNormals();
  return mesh;
}

// Bake the trim, panels and stitches into one draw call per articulated part.
function assemble(parts:THREE.BufferGeometry[],kind: "knit" | "denim" | "leather" = "denim") {
  const surfaces=parts.map(part=>{
    const g=part.index?part.toNonIndexed():part;
    g.deleteAttribute('uv');
    return g;
  });
  const geometry=mergeGeometries(surfaces);
  const mesh=new THREE.Mesh(geometry,finish(geometry,kind));
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}

function panel(color:string,w:number,h:number,d:number,x:number,y:number,z:number,r=0.004,angle=0){
  const g=new RoundedBoxGeometry(w,h,d,2,r);
  g.rotateY(angle).translate(x,y,z);
  const rgb=new THREE.Color(color), data=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<data.length;i+=3) rgb.toArray(data,i);
  g.setAttribute('color',new THREE.BufferAttribute(data,3));
  return g;
}

function jacket(){
  const rows:Ring[]=[
    [0.49,0.082,0.065,0.119],[0.43,0.205,0.105,0.105],
    [0.37,0.237,0.13,0.096],[0.31,0.224,0.14,0.09],
    [0.23,0.201,0.135,0.083,0.025],[0.16,0.183,0.13,0.078,0.04],
    [0.11,0.177,0.126,0.073,0.055],[0.085,0.189,0.138,0.072,0.06],
    [0.06,0.18,0.126,0.069,0.055],[0.025,0.192,0.142,0.06,0.04],
    [0,0.184,0.131,0.06],[-0.045,0.182,0.132,0.06],[-0.05,0.15,0.11,0.06]
  ];
  const parts=[cloth(rows,'#444d58')];
  for(let i=1;i<rows.length;i++){
    const [y,,d,z]=rows[i], [py,,pd,pz]=rows[i-1];
    const dz=pz-pd-z+d;
    for(const [width,color,offset] of [[0.023,'#15191f',0.006],[0.005,'#8f918c',0.011]] as const){
      const g=panel(color,width,Math.hypot(py-y,dz)+0.003,0.005,0,0,0,0.001);
      g.rotateX(Math.atan2(dz,py-y)).translate(0,(y+py)/2,(z-d+pz-pd)/2-offset);
      parts.push(g);
    }
  }
  // Offset alternating teeth along the two zipper tapes.
  for(let i=0;i<91;i++){
    const y=-0.034+i*0.0055;
    const k=rows.findIndex(row=>row[0]<y);
    const [ay,,ad,az]=rows[k-1], [by,,bd,bz]=rows[k];
    const z=THREE.MathUtils.lerp(az-ad,bz-bd,(ay-y)/(ay-by));
    parts.push(panel('#74797e',0.006,0.0035,0.003,i%2?0.002:-0.002,y,z-0.014,0.0008));
    for(const side of [-1,1]){
      const stitch=new THREE.BoxGeometry(0.0013,0.0034,0.001);
      stitch.translate(side*0.009,y,z-0.009);
      stitch.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(stitch.attributes.position.count*3).fill(0.135),3));
      parts.push(stitch);
    }
  }
  parts.push(panel('#bcb7a9',0.014,0.041,0.007,0,0.304,-0.068),
    panel('#252933',0.006,0.018,0.002,0,0.299,-0.072,0.001));
  for(const side of [-1,1]){
    const cord=new THREE.CatmullRomCurve3([
      new THREE.Vector3(side*0.056,0.44,-0.004),new THREE.Vector3(side*0.07,0.36,-0.046),
      new THREE.Vector3(side*0.062,0.255,-0.065),new THREE.Vector3(side*0.077,0.19+side*0.017,-0.071)
    ]);
    const tube=new THREE.TubeGeometry(cord,16,0.0045,8,false);
    tube.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(tube.attributes.position.count*3).fill(0.25),3));
    parts.push(tube,panel('#b7ac93',0.01,0.023,0.01,side*0.077,0.18+side*0.017,-0.071));
  }
  return assemble(parts,'knit');
}

function sneaker(){
  const parts=[
    panel('#242a31',0.131,0.022,0.299,0,-0.079,-0.074,0.011),
    panel('#ded6c5',0.134,0.036,0.299,0,-0.059,-0.074,0.018),
    panel('#ede9df',0.128,0.098,0.29,0,-0.018,-0.074,0.046),
    panel('#b3afa7',0.121,0.083,0.134,0,-0.019,-0.159,0.04),
    panel('#344256',0.084,0.047,0.127,0,0.017,-0.103,0.019)
  ];
  for(const side of [-1,1]){
    parts.push(panel('#ebe6da',0.026,0.04,0.129,side*0.046,0.014,-0.1,0.012));
    for(let j=0;j<4;j++)
      parts.push(panel('#faf6eb',0.093,0.006,0.007,0,0.041+side*0.002,-0.084-j*0.021,0.003,side*0.23));
  }
  return assemble(parts,'leather');
}

function makeLeg(side:number){
  const thigh=assemble([cloth([
    [0.095,0.08,0.093,0.028],[0,0.101,0.117,0.012],
    [-0.088,0.098,0.111,0,0.04],[-0.18,0.091,0.104,0,0.03],
    [-0.273,0.082,0.088,-0.005,0.045],[-0.31,0.086,0.09,-0.008,0.05],
    [-0.34,0.079,0.083,-0.007,0.07],[-0.373,0.077,0.084,-0.008],
    [-0.415,0.064,0.064,0],[-0.43,0.01,0.01,0]
  ],'#506786')]);
  const shin=assemble([cloth([
    [0.045,0.06,0.06,0],[0,0.074,0.079,0],[-0.045,0.078,0.081,0.005,0.08],
    [-0.067,0.07,0.076,0.01,0.07],[-0.13,0.075,0.082,0.016],
    [-0.25,0.062,0.069,0.009],[-0.291,0.066,0.07,0,0.06],
    [-0.316,0.056,0.062,0,0.07],[-0.34,0.065,0.066,0,0.08],
    [-0.365,0.059,0.063,0],[-0.39,0.058,0.062,0]
  ],'#445e7c')]);
  const foot=sneaker();
  thigh.position.set(side*0.105,-0.05,0.01);
  shin.position.y=-0.375;
  foot.position.y=-0.375;
  foot.rotation.y=-side*0.105;
  thigh.add(shin);
  shin.add(foot);
  return {thigh,shin,foot};
}

export class Body {
  readonly group=new THREE.Group();
  private chest=jacket();
  private legs=[makeLeg(-1),makeLeg(1)];
  private stride=0;
  private air=0;
  private time=0;

  constructor(){
    const waist=assemble([cloth([
      [0.035,0.155,0.082,0.045],[0,0.18,0.115,0.032],
      [-0.065,0.192,0.12,0.022],[-0.12,0.154,0.096,0.025],
      [-0.155,0.055,0.056,0.023]
    ],'#283d54')]);
    this.group.add(this.chest,waist,...this.legs.map(l=>l.thigh));
  }

  animate(dt:number,phase:number,speed:number,airborne:boolean,forward:number,strafe:number){
    const blend=1-Math.exp(-dt*13);
    this.time+=dt;
    this.air+=(Number(airborne)-this.air)*blend;
    this.stride+=(Math.min(1,speed/7.3)*(1-this.air)-this.stride)*blend;
    this.chest.rotation.x=0.009*Math.sin(this.time*2.2)-0.035*this.stride;
    this.chest.rotation.z=Math.sin(phase)*0.026*this.stride;
    this.legs.forEach(({thigh,shin,foot},i)=>{
      const side=i?1:-1;
      const swing=side*Math.sin(phase)*this.stride;
      const lift=Math.max(0,side*Math.cos(phase))*this.stride;
      const bend=lift*1.06+this.air*(0.57+side*0.16);
      thigh.rotation.x=0.55*forward*swing+0.66*bend;
      thigh.rotation.z=side*0.028+0.065*strafe*swing;
      shin.rotation.x=-bend;
      // Keep the planted shoe near the pavement during the walking cycle.
      const extension=0.75*(1-Math.cos(0.55*forward*swing));
      thigh.position.y=-0.048-extension*(1-THREE.MathUtils.smoothstep(this.stride,0.52,0.95));
      foot.rotation.x=-thigh.rotation.x+bend-0.27*lift*lift-0.055*this.air;
    });
  }
}
