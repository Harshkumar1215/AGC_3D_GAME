import * as THREE from 'three';
import { Body } from './Body';
import RAPIER from '@dimforge/rapier3d-compat';

type MovementInput = { x: number; y: number; lift: number; sprint: boolean; jump: boolean };

export class PlayerController {
  private readonly model = new Body();
  readonly group = this.model.group;
  private readonly world: RAPIER.World;
  private readonly body: RAPIER.RigidBody;
  private readonly scene: THREE.Scene;
  private walkCycle = 0;
  get stride() { return this.walkCycle; }
  get airborne() { return this.flying || !this.grounded; }

  flying = false;
  private grounded = false;

  private readonly velocity = new THREE.Vector3();
  lastSpeed = 0;

  constructor(world: RAPIER.World, scene: THREE.Scene) {
    this.world = world;
    this.scene = scene;
    const bodyDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(2, 1.05, 37)
      .setLinearDamping(1.7)
      .setAngularDamping(1)
      .lockRotations();
    this.body = world.createRigidBody(bodyDesc);
    world.createCollider(RAPIER.ColliderDesc.capsule(0.55, 0.34).setFriction(0.1), this.body);

    scene.add(this.group);
  }

  update(dt: number, input: MovementInput, cameraYaw: number): void {
    const forward = new THREE.Vector3(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
    const right = new THREE.Vector3(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw));
    const direction = right.multiplyScalar(input.x).addScaledVector(forward, input.y);
    if (direction.lengthSq() > 1) direction.normalize();
    const running = input.sprint && direction.lengthSq() > 0;
    const speed = running ? 8.3 : 4.3;
    const currentVelocity = this.body.linvel();
    const response = Math.min(1, dt * 12);
    this.velocity.set(currentVelocity.x, currentVelocity.y, currentVelocity.z);
    this.velocity.x += (direction.x * speed - this.velocity.x) * response;
    this.velocity.z += (direction.z * speed - this.velocity.z) * response;
    const nearFloor = !!this.world.castRay(
      new RAPIER.Ray(this.body.translation(), {x:0,y:-1,z:0}), 0.98, true,
      undefined, undefined, undefined, this.body
    );
    this.grounded = nearFloor && Math.abs(currentVelocity.y) < 0.55;
    const flying = input.lift > 0 || (this.flying && !(input.lift < 0 && nearFloor));
    if (flying !== this.flying) {
      this.flying = flying;
      this.body.setGravityScale(flying ? 0 : 1, true);
    }
    if (flying) this.velocity.y = input.lift * 6;
    else if (input.jump && this.grounded) this.velocity.y = 5.4;
    this.body.setLinvel({ x: this.velocity.x, y: this.velocity.y, z: this.velocity.z }, true);
    this.lastSpeed = Math.hypot(this.velocity.x, this.velocity.z);

    if (!this.airborne && this.lastSpeed > 0.5) this.walkCycle += dt * (running ? 13 : 8);
    this.model.animate(dt,this.walkCycle,this.lastSpeed,this.airborne,input.y,input.x);
  }

  position(): THREE.Vector3 {
    const p = this.body.translation();
    return new THREE.Vector3(p.x, p.y, p.z);
  }

  remove(): void {
    this.scene.remove(this.group);
  }
}
