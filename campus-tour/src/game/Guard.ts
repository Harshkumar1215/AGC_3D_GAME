import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// The guards operate the hinges from the protected side of each passage.
export function guard(scene:T.Scene,x:number,z:number,side:number){
  const group=new T.Group();
  const parts:T.BufferGeometry[]=[];
  function add(g:T.BufferGeometry,color:string,px:number,py:number,pz:number){
    const mesh=g.index?g.toNonIndexed():g;
    const c=new T.Color(color),colors=new Float32Array(mesh.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3)c.toArray(colors,i);
    mesh.setAttribute('color',new T.BufferAttribute(colors,3));
    parts.push(mesh.translate(px,py,pz));
  }
  const navy='#1b2e49',shirt='#799fc9',skin='#985c3e';
  add(new T.CylinderGeometry(.235,.18,.61,12),shirt,0,1.2,0);
  add(new T.CylinderGeometry(.19,.19,.09,12),navy,0,.95,0);
  add(new T.BoxGeometry(.085,.055,.025),'#dabc6f',0,.94,.185);
  add(new T.CapsuleGeometry(.135,.09,5,14),skin,0,1.65,0);
  add(new T.CylinderGeometry(.145,.15,.11,16),navy,0,1.8,0);
  add(new T.BoxGeometry(.26,.024,.19),navy,0,1.75,.105);
  add(new T.BoxGeometry(.046,.05,.018),'#e7cb82',0,1.8,.145);
  for(const s of [-1,1]){
    add(new T.SphereGeometry(.013,6,6),'#241a18',s*.053,1.675,.126);
    add(new T.BoxGeometry(.09,.095,.035),navy,s*.105,1.31,.193);
    add(new T.BoxGeometry(.11,.03,.11),navy,s*.163,1.51,0);
  }
  group.add(new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true})));
  function limb(s:number,arm:boolean){
    const joint=new T.Group();
    joint.position.set(s*(arm ? .242:.105),arm?1.43:.9,0);
    const tube=new T.Mesh(new T.CapsuleGeometry(arm ? .073:.092,arm ? .41:.65,4,8),
      new T.MeshStandardMaterial({color:arm?shirt:navy}));
    tube.position.y=arm?-.21:-.38;
    const end=new T.Mesh(arm?new T.SphereGeometry(.076,8,6):new T.BoxGeometry(.17,.12,.29),
      new T.MeshStandardMaterial({color:arm?skin:'#191c24'}));
    end.position.set(0,arm?-.5:-.83,arm?0:.055);
    joint.add(tube,end);group.add(joint);
    return joint;
  }
  const legs=[limb(-1,false),limb(1,false)],arms=[limb(-1,true),limb(1,true)];
  group.traverse(o=>o.castShadow=true);
  scene.add(group);
  const control=new T.Group();
  const panel=new T.Mesh(new T.BoxGeometry(.19,.3,.16),new T.MeshStandardMaterial({color:navy}));
  panel.position.y=1.57;
  const light=new T.Mesh(new T.BoxGeometry(.22,.055,.18),new T.MeshBasicMaterial({color:'#eb4638'}));
  light.position.y=1.64;
  const post=new T.Mesh(new T.BoxGeometry(.065,1.45,.06),new T.MeshStandardMaterial({color:'#41474c'}));
  post.position.y=.725;
  control.position.set(x-side*.27,0,z-1.35);
  control.add(panel,light,post);
  scene.add(control);
  let progress=0;
  return (dt:number,called:boolean,inside:boolean)=>{
    progress=T.MathUtils.clamp(progress+(called?dt:-dt)*1.45,0,1);
    const walk=Math.sin(progress*4*Math.PI)*.39;
    const reach=T.MathUtils.smoothstep(progress,.5,1);
    group.position.set(x-side*(.69+.63*(1-progress)),.17,z-2.5+progress*.91);
    light.material.color.set(reach>.9?'#53ee75':'#eb4638');
    group.rotation.y=side*((1-reach)*(inside?2.3:.62)+reach*1.13);
    legs[0].rotation.x=walk;legs[1].rotation.x=-walk;
    arms[0].rotation.x=-walk-reach*1.52;arms[1].rotation.x=walk-reach*.36;
    return progress>=.92;
  };
}

