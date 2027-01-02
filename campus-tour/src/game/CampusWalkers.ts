import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Depth is measured into campus. Each walking lane is disjoint, including
// the narrower stretch where only three paving tiles clear the Law steps.
type Student = {
  x:number; depth:number; coat:string; scale:number;
  walk?:[from:number,to:number,speed:number]; // signed metres per second
  facing?:number; turban?:string; bun?:boolean; shawl?:boolean;
};
const students:Student[] = [
  {x:-6.32,depth:31,coat:'#38526c',scale:1.01,walk:[23,41,1.24]},
  {x:-3.84,depth:34.8,coat:'#82352e',scale:.94,bun:true,facing:3.48},
  {x:-4.19,depth:35.9,coat:'#25242c',scale:1.01,turban:'#c2442e',facing:.27},
  {x:-6.39,depth:55,coat:'#212638',scale:.97,walk:[43,62,-1.12]},
  {x:-5.32,depth:65.4,coat:'#cb832a',scale:.92,bun:true,shawl:true,walk:[64,76,1.03]},
  {x:-6.54,depth:74,coat:'#262c36',scale:1.03,walk:[65,86,-1.17]},
  {x:-4.51,depth:78.8,coat:'#435268',scale:1.02,facing:-2.79},
  {x:-5.46,depth:79.5,coat:'#212129',scale:.98,facing:1.62,turban:'#23212b'},
  {x:-4.62,depth:80.2,coat:'#764338',scale:.96,facing:-.4},
  {x:-5.38,depth:92,coat:'#23242e',scale:1.04,walk:[83,102,1.16],turban:'#b58227'},
  {x:-6.48,depth:91.3,coat:'#5e624f',scale:.97,walk:[88,101,1.1]},
  {x:-4.37,depth:99,coat:'#a33738',scale:.93,bun:true,walk:[87,101,-1.2]},
  {x:-6.42,depth:108,coat:'#263852',scale:1.02,walk:[104,122,-1.32]},
  {x:-4.67,depth:116,coat:'#33303b',scale:.98,facing:3.55},
  {x:-5.09,depth:117,coat:'#935b34',scale:.93,bun:true,facing:.37},
  {x:-4.94,depth:119,coat:'#20242c',scale:1.03,walk:[115,122,1.14],turban:'#712432'}
];

function joint(parent:T.Object3D,x:number,y:number,z=0) {
  const node=new T.Object3D();
  parent.add(node);
  node.position.set(x,y,z);
  return node;
}

// The skeleton only computes transforms. All the students share three draw
// calls, with per-instance colours for hair, skin, clothing and accessories.
class Batch {
  private parts:{node:T.Object3D;color:string}[]=[];
  private mesh!:T.InstancedMesh;

  part(parent:T.Object3D,color:string,x:number,y:number,z:number,w:number,h:number,d:number,tilt=0) {
    const node=joint(parent,x,y,z);
    node.scale.set(w,h,d);
    node.rotation.z=tilt;
    node.updateMatrix();
    node.matrixAutoUpdate=false;
    this.parts.push({node,color});
  }

  mount(scene:T.Scene,g:T.BufferGeometry,mat:T.Material) {
    const mesh=this.mesh=new T.InstancedMesh(g,mat,this.parts.length);
    mesh.name='Law College pedestrians';
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.boundingSphere=new T.Sphere(new T.Vector3(-5,1,-72.5),52);
    const tint=new T.Color();
    this.parts.forEach(({color},i)=>mesh.setColorAt(i,tint.set(color)));
    scene.add(mesh);
  }

  sync() {
    for(let i=0;i<this.parts.length;i++) this.mesh.setMatrixAt(i,this.parts[i].node.matrixWorld);
    this.mesh.instanceMatrix.needsUpdate=true;
  }
}

function makeStudent(profile:Student,id:number,ball:Batch,panel:Batch,sleeve:Batch) {
  const {x,coat,scale,walk,turban,bun,shawl}=profile;
  const skin=['#ab6948','#975337','#bd7e56','#83482e'][id%4];
  const jeans=['#344761','#27272f','#455775','#20212c','#26212a'][id%5];
  const bag=['#171b24','#633f2f','#293548'][id%3];
  const hair='#211916';
  const root=new T.Object3D();
  root.scale.setScalar(scale);
  const chest=joint(root,0,.91);
  panel.part(root,jeans,0,.886,0,.359,.207,.23);
  sleeve.part(chest,coat,0,.26,0,.419,.549,.291);
  ball.part(chest,coat,0,.49,0,.464,.186,.281);
  panel.part(chest,'#25252a',0,.26,.139,.013,.511,.021);
  ball.part(chest,coat,0,.55,-.056,.352,.18,.26);
  if(shawl){
    ball.part(chest,coat,0,.384,0,.607,.357,.391,-.36);
    for(const offset of [0,.04,.066])
      panel.part(chest,'#754332',0,.355+offset,.187,.432,.014,.01,-.36);
    panel.part(chest,'#67412a',.29,.017,-.02,.117,.27,.328);
    panel.part(chest,'#8b5e4b',.244,.313,.101,.029,.585,.024,.14);
  }else if(id%4!==3){
    panel.part(chest,bag,0,.227,-.183,.333,.462,.192);
    panel.part(chest,'#2d3240',0,.146,-.27,.29,.211,.084);
    panel.part(chest,'#aaaaa4',0,.303,-.281,.064,.043,.01);
    for(const side of [-1,1])
      panel.part(chest,bag,side*.158,.397,.098,.049,.359,.07,side*.18);
  }
  const head=joint(chest,0,.6,.023);
  sleeve.part(head,skin,0,.003,0,.124,.158,.121);
  ball.part(head,skin,0,.122,.008,.203,.27,.228);
  ball.part(head,hair,0,.172,-.022,.22,.217,.216);
  ball.part(head,hair,0,.222,.038,.222,.119,.194,.13);
  ball.part(head,skin,0,.105,.116,.035,.062,.037);
  panel.part(head,'#773e32',0,.067,.111,.063,.009,.008);
  for(const side of [-1,1]){
    ball.part(head,skin,side*.099,.115,0,.031,.059,.036);
    ball.part(head,hair,side*.045,.13,.111,.026,.012,.012);
    panel.part(head,hair,side*.045,.15,.11,.047,.009,.01,side*.1);
  }
  if(bun) ball.part(head,hair,0,.126,-.143,.145,.153,.13);
  if(turban){
    ball.part(head,hair,0,.039,.045,.169,.121,.165);
    for(const side of [-1,1])
      ball.part(head,turban,side*.014,.225,.003,.251,.181,.296,side*.46);
  }
  const limbs=[-1,1].map(side=>{
    const arm=joint(chest,side*.214,.465);
    arm.rotation.z=side*.092;
    const elbow=joint(arm,0,-.308);
    ball.part(arm,coat,0,0,0,.148,.156,.157);
    sleeve.part(arm,coat,0,-.15,0,.15,.312,.158);
    ball.part(elbow,coat,0,0,0,.129,.132,.14);
    sleeve.part(elbow,coat,0,-.123,0,.132,.259,.141);
    ball.part(elbow,skin,0,-.305,.013,.089,.159,.099);
    const thigh=joint(root,side*.094,.91);
    const knee=joint(thigh,0,-.413);
    const ankle=joint(knee,0,-.413);
    sleeve.part(thigh,jeans,0,-.196,0,.179,.438,.215);
    ball.part(knee,jeans,0,0,0,.153,.149,.169);
    sleeve.part(knee,jeans,0,-.197,0,.154,.429,.168);
    panel.part(ankle,bag,0,-.015,.055,.139,.112,.273);
    panel.part(ankle,'#bfb7a9',0,-.073,.055,.142,.034,.281);
    return {arm,elbow,thigh,knee,ankle};
  });

  let depth=profile.depth;
  let direction=walk && walk[2]>0 ? 1:-1;
  let phase=(id*.373)%1;
  let turn=0;
  let offset=0;
  let stride=walk?1:0;
  const smooth=T.MathUtils.smoothstep;
  return (dt:number,time:number,player:T.Vector3)=>{
    const dx=x-player.x, ahead=(-player.z-depth)*direction;
    const near=player.y<2.6 && Math.abs(ahead)<2 && Math.abs(dx)<.74;
    // Stay within the paving when stepping aside, even alongside the stairs.
    const limit=depth<63 ? .45 : .25;
    const step=near?(dx<0?-1:1)*Math.min(limit,.74-Math.abs(dx)):0;
    offset=T.MathUtils.damp(offset,step,8,dt);
    if(walk){
      if(turn>0) turn=Math.max(0,turn-dt);
      const yieldWay=near && ahead>=0 && Math.abs(dx+offset)<.58;
      const speed=turn>0?0:Math.abs(walk[2])*(yieldWay?smooth(ahead,.75,1.95):1);
      depth+=dt*direction*speed;
      if(depth<walk[0] || depth>walk[1]){
        depth=T.MathUtils.clamp(depth,walk[0],walk[1]);
        direction*=-1;
        turn=1.15;
      }
      root.rotation.y=Math.PI*((direction>0?1:0)-direction*smooth(turn,0,1.15));
      phase=(phase+dt*speed/(1.2*scale))%1;
      stride=T.MathUtils.damp(stride,speed/Math.abs(walk[2]),9,dt);
    }else root.rotation.y=profile.facing??0;
    const here=depth>=63 ? T.MathUtils.clamp(x+offset,-6.9,-4.3)
      : walk ? T.MathUtils.clamp(x+offset,-6.9,-5.85) : T.MathUtils.clamp(x+offset,-4.3,-3.55);
    root.position.set(here,.17,-depth);
    const swing=Math.cos(phase*Math.PI*2)*stride;
    const hip=.899-.046*swing*swing;
    chest.position.y=hip+.004*Math.sin(time*2.45+id);
    chest.rotation.y=swing*.12;
    head.rotation.y=.19*Math.sin(time*1.27+id)-swing*.09;
    head.rotation.x=.057*Math.cos(time*1.85+id*2);
    for(let i=0;i<2;i++){
      const {arm,elbow,thigh,knee,ankle}=limbs[i];
      const side=i===0?1:-1;
      const beat=(phase+i*.5)%1;
      const lift=beat>.5?Math.sin((beat-.5)*Math.PI*2)*stride:0;
      // Solve each knee from its shoe target. The planted shoe travels back
      // at the walking speed, while the other arcs forward over the tiles.
      const forward=.3*stride*(beat<.5?1-4*beat:2*smooth(beat,.5,1)-1);
      const drop=hip-.09-.123*lift;
      const bend=Math.acos(Math.min(1,Math.hypot(forward,drop)/.826));
      thigh.position.y=hip;
      thigh.rotation.x=-Math.atan2(forward,drop)-bend;
      knee.rotation.x=2*bend;
      ankle.rotation.x=-thigh.rotation.x-2*bend+.18*lift;
      arm.rotation.x=.094+side*.326*swing;
      elbow.rotation.x=walk?-.32:-.55-.38*Math.sin(time*1.54+id+side);
    }
    root.updateMatrixWorld();
  };
}

export class CampusWalkers {
  private readonly batches=[new Batch(),new Batch(),new Batch()];
  private readonly poses:ReturnType<typeof makeStudent>[];
  private time=0;

  constructor(scene:T.Scene) {
    const [ball,panel,sleeve]=this.batches;
    this.poses=students.map((s,i)=>makeStudent(s,i,ball,panel,sleeve));
    const fabric=new T.MeshStandardMaterial({roughness:.92});
    ball.mount(scene,new T.SphereGeometry(.5,9,7),fabric);
    panel.mount(scene,new RoundedBoxGeometry(1,1,1,1,.15),fabric);
    sleeve.mount(scene,new T.CylinderGeometry(.5,.422,1,10),fabric);
    this.update(0,new T.Vector3());
  }

  update(dt:number,player:T.Vector3) {
    if(Math.abs(player.z+73)>180 || Math.abs(player.x+5)>140) return;
    this.time+=dt;
    for(const pose of this.poses) pose(dt,this.time,player);
    for(const batch of this.batches) batch.sync();
  }
}
