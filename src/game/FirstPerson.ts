import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { PlayerController } from './PlayerController';

// Bake the rounded parts of each rigid section into one vertex-coloured mesh.
function section(draw: (part: (color:string, x:number,y:number,z:number,
  width:number,height:number,depth:number, tilt?:number, roll?:number) => void) => void) {
  const parts: THREE.BufferGeometry[] = [];
  draw((color,x,y,z,w,h,d,tilt=0,roll=0) => {
    const geo = new THREE.SphereGeometry(1,16,12);
    geo.scale(w,h,d).rotateX(tilt).rotateZ(roll).translate(x,y,z);
    const rgb = new THREE.Color(color);
    const colors = new Float32Array(geo.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3) rgb.toArray(colors,i);
    geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
    parts.push(geo);
  });
  return new THREE.Mesh(mergeGeometries(parts),new THREE.MeshStandardMaterial({vertexColors:true, roughness:0.75}));
}

function makeArm(left:boolean) {
  const skin='#b77a55', knuckle='#bb7b55', shade='#9e6043';
  const arm = section(part=>{
    part(skin,0,0,0.075,0.045,0.039,0.137);
    part('#222932',0,0,0.26,0.076,0.072,0.181);
    for(let i=0;i<5;i++) part(i%2?'#242b34':'#303842',0,0,0.114+i*0.012,0.055+i*0.003,0.053+i*0.003,0.024);
    if(left){
      part('#1b2025',0,0,0.061,0.05,0.046,0.027);
      part('#66727b',0,0.044,0.061,0.029,0.009,0.029);
      part('#101a21',0,0.05,0.061,0.025,0.005,0.025);
      part('#8fdfcc',0,0.055,0.055,0.0014,0.001,0.009);
      part('#fff1ce',0.006,0.055,0.061,0.007,0.001,0.0015);
    }
  });
  const palm = section(part=>{
    part(skin,0,0,-0.04,0.052,0.035,0.073);
    part(skin,0,-0.002,-0.078,0.057,0.031,0.042);
    part(skin,-0.036,-0.012,-0.052,0.026,0.028,0.045,0.12,-0.45);
    part(knuckle,-0.054,-0.019,-0.078,0.017,0.018,0.035,-0.22);
    part('#d29170',-0.062,-0.009,-0.094,0.009,0.005,0.013,-0.2,0.55);
  });
  arm.add(palm);
  const fingers=section(part=>{
    for(let i=0;i<4;i++){
      const x=(i-1.5)*0.026, len=[0.035,0.039,0.036,0.029][i];
      part(knuckle,x,0,0,0.014,0.016,0.022);
      part(skin,x,-0.006,-len*0.64,0.0138,0.014,len,-0.32);
      part(shade,x,-0.024,-len*1.48,0.0128,0.024,0.013,0.26);
      part(skin,x,-0.042,-len*1.24,0.012,0.012,0.021,0.25);
    }
  });
  fingers.position.set(0,0.011,-0.089);
  palm.add(fingers);
  arm.scale.x=left?-1:1;
  return {arm,palm,fingers};
}

export class FirstPerson {
  private scene=new THREE.Scene();
  private camera=new THREE.PerspectiveCamera(65,1,0.015,2);
  private arms=[makeArm(true),makeArm(false)];
  private time=0;
  private pace=0;
  private air=0;
  private sway=new THREE.Vector2();
  private lastView=new THREE.Vector2();
  private active=false;

  constructor(){
    const key=new THREE.DirectionalLight('#fff1db',2.25);
    key.position.set(-3,5,2);
    this.scene.add(key,new THREE.HemisphereLight('#f1f6ff','#b59884',1.55),...this.arms.map(a=>a.arm));
  }

  render(renderer:THREE.WebGLRenderer, view:THREE.PerspectiveCamera, player:PlayerController, dt:number, enabled:boolean){
    if(!enabled){this.active=false;return;}
    if(this.camera.aspect!==view.aspect){
      this.camera.aspect=view.aspect;
      this.camera.updateProjectionMatrix();
    }
    const yaw=view.rotation.y, pitch=view.rotation.x;
    const blend=1-Math.exp(-dt*12);
    if(!this.active){
      this.sway.set(0,0);
      this.lastView.set(yaw,pitch);
      this.active=true;
    }
    this.time+=dt;
    this.sway.x+= (THREE.MathUtils.clamp((yaw-this.lastView.x)*0.45,-0.035,0.035)-this.sway.x)*blend;
    this.sway.y+= (THREE.MathUtils.clamp((this.lastView.y-pitch)*0.35,-0.025,0.025)-this.sway.y)*blend;
    this.lastView.set(yaw,pitch);
    this.air+=(Number(player.airborne)-this.air)*blend;
    this.pace+=(Math.min(1,player.lastSpeed/7.3)*(1-this.air)-this.pace)*blend;
    const width=Math.min(1,view.aspect/1.42);
    const down=THREE.MathUtils.smoothstep(-pitch,0.55,1.52);
    const wave=Math.sin(player.stride);
    this.arms.forEach(({arm,palm,fingers},i)=>{
      const side=i?1:-1;
      const swing=wave*side*this.pace;
      const reach=this.air*0.045;
      arm.position.set(side*((0.285+down*0.075)*width-swing*0.045)+this.sway.x,
        -0.29+0.005*Math.sin(this.time*2.4)+0.055*swing+0.042*this.pace+reach+this.sway.y,
        -0.51-0.066*swing-reach);
      arm.rotation.set(0.52+0.14*swing,side*0.41,side*(-0.5+0.16*this.air),'YXZ');
      palm.rotation.x=-0.34+0.12*swing;
      fingers.rotation.x=-0.23-0.64*this.pace+0.44*this.air;
    });
    // Separate depth keeps nearby walls from cutting through the hands.
    const clear=renderer.autoClear;
    renderer.autoClear=false;
    renderer.clearDepth();
    renderer.render(this.scene,this.camera);
    renderer.autoClear=clear;
  }
}
