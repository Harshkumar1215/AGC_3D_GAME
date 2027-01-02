import { CampusWalkers } from './CampusWalkers';
import { CampusBuses } from './CampusBuses';
import { lawGateX } from './campus';
import { FirstPerson } from './FirstPerson';
import { RoadAudio } from './RoadAudio';
import { dustCloud } from './Nature';
import { Traffic } from './Traffic';
import { CameraEffects } from './CameraEffects';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { buildEnvironment } from './environment';
import { InputManager } from './InputManager';
import { PlayerController } from './PlayerController';
import { GameUI } from './UI';

type QualityPreset = 'low' | 'medium' | 'high' | 'ultra';

const CAMERA_FOV = 65;
const PLAYER_MODEL_GROUND_OFFSET = 0.86;

export class Game {
  private readonly root: HTMLElement;
  private readonly scene = new THREE.Scene();
  private readonly dust = dustCloud(this.scene);
  private readonly camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 400);
  private readonly entranceDestination = new THREE.Vector3(lawGateX, 0.9, -8.4);
  private readonly effects = new CameraEffects();
  private renderer!: THREE.WebGLRenderer;
  private world!: RAPIER.World;
  private readonly sound = new RoadAudio();
  private traffic!: Traffic;
  private buses!: CampusBuses;
  private walkers!: CampusWalkers;
  private busGateReady=false;
  private updateGates!: ReturnType<typeof buildEnvironment>;
  private player!: PlayerController;
  private input!: InputManager;
  private ui!: GameUI;
  private paused = false;
  private previousEscape = false;
  private cameraYaw = -0.13;
  private readonly hands = new FirstPerson();
  private pitch = -0.035;
  private lastTime = 0;
  private quality: QualityPreset = matchMedia('(pointer: coarse)').matches ? 'medium' : 'high';
  private currentSprint = false;

  constructor(root: HTMLElement) {
    this.root = root;
  }

  async start(): Promise<void> {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(this.root.clientWidth, this.root.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.domElement.setAttribute('aria-label', '3D game view. Click to capture mouse.');
    this.root.appendChild(this.renderer.domElement);

    this.scene.background = new THREE.Color('#90badc');
    this.scene.fog = new THREE.FogExp2('#a9b5b7', 0.005);
    const ambient = new THREE.HemisphereLight('#e7efff', '#777568', 1.55);
    this.scene.add(ambient);
    const sun = new THREE.DirectionalLight('#ffe5bc', 3.15);
    sun.position.set(-47, 24, 24);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -46;
    sun.shadow.camera.right = 46;
    sun.shadow.camera.top = 34;
    sun.shadow.camera.bottom = -34;
    sun.shadow.camera.far = 130;
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.radius = 1.15;
    sun.shadow.bias = -0.00015;
    sun.shadow.normalBias = 0.018;
    this.scene.add(sun);
    sun.target.position.set(0, 0, 12);
    this.scene.add(sun.target);

    const sky = new HDRLoader().loadAsync('../shared/textures/sky.hdr').then(texture => {
      texture.mapping = THREE.EquirectangularReflectionMapping;
      this.scene.background = this.scene.environment = texture;
      this.scene.backgroundIntensity = 0.84;
      this.scene.environmentIntensity = 0.47;
      ambient.intensity = 0.21;
    }).catch(error => console.warn('Using fallback daylight', error));
    await Promise.all([RAPIER.init(), sky]);
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    this.updateGates = buildEnvironment(this.scene, this.world);
    this.buses = new CampusBuses(this.scene,this.world);
    this.traffic = new Traffic(this.scene, this.world);
    this.walkers = new CampusWalkers(this.scene);
    this.player = new PlayerController(this.world, this.scene);
    // Populate the physics query structures before the first ground check.
    this.world.step();
    this.updateCamera();
    this.input = new InputManager(this.renderer.domElement);
    this.ui = new GameUI({
      onPauseChange: (paused) => { this.paused = paused; this.sound.pause(paused); if (paused && document.pointerLockElement) document.exitPointerLock(); },
      onQualityChange: (preset) => this.applyQuality(preset),
      onSensitivityChange: (sensitivity) => { this.input.sensitivity = sensitivity; },
      onCameraReset: () => {
        this.pitch = -0.035;
        this.cameraYaw = this.player.group.rotation.y;
      },
    });
    document.querySelector<HTMLSelectElement>('#quality-select')!.value = this.quality;
    this.applyQuality(this.quality);
    new ResizeObserver(this.resize).observe(this.root);

    window.addEventListener('resize', this.resize);
    this.renderer.setAnimationLoop(this.frame);
  }

  private readonly resize = (): void => {
    const width = Math.max(1, this.root.clientWidth);
    const height = Math.max(1, this.root.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    const ratio: Record<QualityPreset, number> = { low: 1, medium: 1.25, high: 1.6, ultra: 1.9 };
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, ratio[this.quality]));
    this.renderer.setSize(width, height);
    this.effects.resize(this.renderer, this.quality === 'high' || this.quality === 'ultra');
  };

  private readonly frame = (time: number): void => {
    const dt = this.lastTime ? Math.min((time - this.lastTime) / 1000, 0.05) : 1 / 60;
    this.lastTime = time;
    if (this.input.isPausePressed() && !this.previousEscape) this.ui.setPaused(!this.paused);
    this.previousEscape = this.input.isPausePressed();
    if (!this.paused) {
      this.cameraYaw = this.input.readCamera(this.cameraYaw);
      const vertical = this.input.readCameraVerticalDelta();
      this.pitch = THREE.MathUtils.clamp(this.pitch - vertical * 0.003, -1.54, 1.35);
      const movement = this.input.movement();
      this.currentSprint = movement.sprint && (movement.x !== 0 || movement.y !== 0);
      this.player.update(dt, movement, this.cameraYaw);
      const position = this.player.position();
      this.walkers.update(dt,position);
      const called=this.buses.update(dt,position,this.cameraYaw,this.sound,this.traffic.crossingClear,this.busGateReady);
      this.busGateReady=this.updateGates(dt,position,called);
      this.traffic.update(dt,position,this.sound,this.cameraYaw,this.buses.reserveRoad);
      this.world.timestep = dt;
      this.world.step();
    }
    this.updateCamera();
    const sun = this.scene.children.find(o => o instanceof THREE.DirectionalLight);
    if (sun instanceof THREE.DirectionalLight) {
      const x = Math.round(this.camera.position.x / 10)*10;
      const z = Math.round(this.camera.position.z / 10)*10;
      sun.target.position.set(x,0,z);
      sun.position.set(x-47,24,z+12);
    }
    this.ui.update(
      this.player.position(),
      this.entranceDestination,
      this.cameraYaw,
      this.player.lastSpeed,
      !this.paused && this.currentSprint,
      this.player.flying,
      time,
    );
    this.dust(this.paused ? 0 : dt,this.camera,this.quality !== 'low');
    this.effects.render(this.renderer, this.scene, this.camera, this.paused || this.quality === 'low' ? 0 : dt);
    this.hands.render(this.renderer, this.camera, this.player, this.paused ? 0 : dt);
  };

  private updateCamera(): void {
    const playerPosition = this.player.position();
    const groundY = playerPosition.y - PLAYER_MODEL_GROUND_OFFSET;
    this.player.group.position.copy(playerPosition);
    this.player.group.rotation.y = this.cameraYaw;
    // Lean over the chest when looking down, staying inside the capsule.
    const lean = 0.23 * THREE.MathUtils.smoothstep(-this.pitch,0.45,1.5);
    this.camera.position.set(playerPosition.x-lean*Math.sin(this.cameraYaw), groundY + 1.72,
      playerPosition.z-lean*Math.cos(this.cameraYaw));
    this.camera.rotation.set(this.pitch, this.cameraYaw, 0, 'YXZ');
  }

  private applyQuality(preset: QualityPreset): void {
    this.quality = preset;
    const mirror=this.scene.getObjectByName('Road reflections');
    if(mirror) mirror.visible=preset==='ultra';
    if (!this.renderer) return;
    const settings: Record<QualityPreset, { ratio: number; shadows: boolean; shadowSize: number; exposure: number }> = {
      low: { ratio: 1, shadows: false, shadowSize: 512, exposure: 1.08 },
      medium: { ratio: 1.25, shadows: true, shadowSize: 1024, exposure: 1.1 },
      high: { ratio: 1.6, shadows: true, shadowSize: 2048, exposure: 1.12 },
      ultra: { ratio: 1.9, shadows: true, shadowSize: 3072, exposure: 1.15 },
    };
    const selected = settings[preset];
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, selected.ratio));
    this.renderer.shadowMap.enabled = selected.shadows;
    this.renderer.toneMappingExposure = selected.exposure;
    const sun = this.scene.children.find((object): object is THREE.DirectionalLight => (object as THREE.DirectionalLight).isDirectionalLight);
    if (sun && selected.shadowSize!==sun.shadow.mapSize.x) {
      sun.shadow.map?.dispose();
      sun.shadow.map=null;
      sun.shadow.mapSize.set(selected.shadowSize,selected.shadowSize);
    }
    this.resize();
  }
}
