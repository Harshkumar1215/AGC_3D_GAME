import { finish } from './CharacterMaterials';
import { makeHand } from './Hand';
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
  const geometry=mergeGeometries(parts);
  return new THREE.Mesh(geometry,finish(geometry,'knit'));
}

function makeArm(left:boolean) {
  const arm = section(part=>{
    part('#222932',0,0,0.26,0.076,0.072,0.181);
    for(let i=0;i<5;i++) part(i%2?'#242b34':'#303842',0,0,0.114+i*0.012,0.055+i*0.003,0.053+i*0.003,0.024);
    if(left){
      part('#1b2025',0,0,0.061,0.05,0.046,0.027);
      part('#66727b',0,0.044,0.061,0.029,0.009,0.029);
      part('#101a21',0,0.05,0.061,0.025,0.005,0.025);
      for(let tick=0;tick<12;tick++){
        const phi=tick*Math.PI/6;
        part(tick%3?'#d5d9ce':'#ffe6ba',Math.sin(phi)*0.021,0.0535,0.061+Math.cos(phi)*0.021,0.0011,0.0007,0.0011);
      }
      part('#ee894e',0,0.056,0.061,0.0023,0.001,0.0023);
      part('#8fdfcc',0,0.055,0.055,0.0014,0.001,0.009);
      part('#fff1ce',0.006,0.055,0.061,0.007,0.001,0.0015);
    }
  });
  const {hand,wrist,pose}=makeHand();
  arm.add(hand);
  arm.scale.x=left?-1:1;
  return {arm,wrist,pose};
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
    const rim=new THREE.DirectionalLight('#daeaff',1.25);
    rim.position.set(2,2,-4);
    this.scene.add(key,rim,new THREE.HemisphereLight('#f1f6ff','#b59884',1.25),...this.arms.map(a=>a.arm));
  }

  render(renderer:THREE.WebGLRenderer, view:THREE.PerspectiveCamera, player:PlayerController, dt:number){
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
    this.arms.forEach(({arm,wrist,pose},i)=>{
      const side=i?1:-1;
      const swing=wave*side*this.pace;
      const reach=this.air*0.045;
      arm.position.set(side*((0.266+down*0.085)*width-swing*0.045)+this.sway.x,
        -0.241+0.005*Math.sin(this.time*2.4)+0.055*swing+0.042*this.pace+reach+this.sway.y,
        -0.494-0.066*swing-reach);
      arm.rotation.set(0.45+0.14*swing,side*0.56,side*(0.48+0.10*this.air-0.32*this.pace),'YXZ');
      wrist.rotation.set(0.19+0.12*swing,0.19+0.035*side,0);
      pose(this.pace,this.air,this.time+i);
    });
    // Separate depth keeps nearby walls from cutting through the hands.
    const clear=renderer.autoClear;
    renderer.autoClear=false;
    renderer.clearDepth();
    renderer.render(this.scene,this.camera);
    renderer.autoClear=clear;
  }
}
