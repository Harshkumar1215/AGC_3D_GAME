import { gatePiers, pierDepth, pierRear, cabinFront, cabinDepth, cabinWidth, mapSvg, gateX, cabinLeft, lawFenceX, fenceRuns, thirdGallery, lawWall, buildings, lawns, roads, paths, parking, pentagons } from './campus.ts';
import * as THREE from 'three';

type QualityPreset = 'low' | 'medium' | 'high' | 'ultra';

type UICallbacks = {
  onPauseChange: (paused: boolean) => void;
  onQualityChange: (preset: QualityPreset) => void;
  onSensitivityChange: (sensitivity: number) => void;
  onCameraReset: () => void;
};

export class GameUI {
  private readonly callbacks: UICallbacks;
  private readonly minimap: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D;
  private paused = false;
  private settingsReturnToPause = false;
  private readonly atlas = document.createElement('dialog');
  private readonly marker = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  private lastMapUpdate = 0;

  constructor(callbacks: UICallbacks) {
    this.callbacks = callbacks;
    const map = document.querySelector<HTMLCanvasElement>('#minimap');
    const context = map?.getContext('2d');
    if (!map || !context) throw new Error('Unable to initialize the minimap.');
    this.minimap = map;
    this.context = context;
    this.atlas.id = 'campus-map';
    this.atlas.setAttribute('aria-label', 'AGC campus map');
    this.atlas.innerHTML = mapSvg() + '<button aria-label="Close map">&times;</button>';
    this.marker.setAttribute('r','5');
    this.marker.setAttribute('fill','#00eaff');
    this.marker.setAttribute('stroke','#fff');
    this.marker.setAttribute('stroke-width','1.5');
    this.atlas.querySelector('svg')!.append(this.marker);
    document.querySelector('#game-root')!.append(this.atlas);
    const toggleMap = () => {
      if (this.atlas.open) return this.atlas.close();
      if (this.paused) return;
      this.callbacks.onPauseChange(true);
      this.atlas.showModal();
    };
    this.atlas.addEventListener('close', () => this.callbacks.onPauseChange(false));
    this.atlas.querySelector('button')!.addEventListener('click', toggleMap);
    document.querySelector('#campus-button')!.addEventListener('click', toggleMap);
    window.addEventListener('keydown', event => {
      if (event.code === 'KeyM' && !event.repeat) toggleMap();
      if (this.atlas.open && event.code === 'Escape') event.stopImmediatePropagation();
    }, true);
    this.bindButtons();
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    document.querySelector('#pause-overlay')?.classList.toggle('hidden', !paused);
    this.callbacks.onPauseChange(paused);
  }

  update(position: THREE.Vector3, destination: THREE.Vector3, yaw: number, speed: number, sprinting: boolean, flying: boolean, now: number): void {
    this.marker.setAttribute('cx', String(-position.x));
    this.marker.setAttribute('cy', String(-position.z));
    const status = document.querySelector<HTMLElement>('#movement-status');
    const meter = document.querySelector<HTMLElement>('#sprint-meter');
    const distance = document.querySelector<HTMLElement>('#destination-distance');
    if (status) status.textContent = flying ? 'FLY' : speed < 0.35 ? 'IDLE' : sprinting ? 'SPRINT' : 'WALK';
    if (meter) meter.style.width = `${Math.min(100, speed / 8.3 * 100)}%`;
    if (distance) {
      const title = document.querySelector('#objective-title');
      if (title) title.textContent = position.z < -10 ? 'Explore campus ? M for map' : 'Reach AGC Main Entrance';
      const metres = Math.hypot(position.x - destination.x, position.z - destination.z);
      distance.textContent = position.z < -10 ? Math.round(metres) + ' m to gate' : metres <= 2 ? 'REACHED' : `${Math.round(metres)} m`;
    }
    if (now - this.lastMapUpdate > 90) {
      this.lastMapUpdate = now;
      this.drawMinimap(position, destination, yaw);
    }
  }

  private bindButtons(): void {
    document.querySelector('#pause-button')?.addEventListener('click', () => this.setPaused(!this.paused));
    document.querySelector('#resume-button')?.addEventListener('click', () => this.setPaused(false));
    const openSettings = () => {
      this.settingsReturnToPause = this.paused;
      if (!this.paused) this.setPaused(true);
      document.querySelector('#pause-overlay')?.classList.add('hidden');
      document.querySelector('#settings-overlay')?.classList.remove('hidden');
    };
    document.querySelector('#settings-button')?.addEventListener('click', openSettings);
    document.querySelector('#pause-settings-button')?.addEventListener('click', openSettings);
    document.querySelector('#close-settings-button')?.addEventListener('click', () => {
      document.querySelector('#settings-overlay')?.classList.add('hidden');
      if (this.settingsReturnToPause) {
        this.paused = true;
        document.querySelector('#pause-overlay')?.classList.remove('hidden');
      } else {
        this.setPaused(false);
      }
    });
    document.querySelector<HTMLSelectElement>('#quality-select')?.addEventListener('change', (event) => {
      const value = (event.currentTarget as HTMLSelectElement).value as QualityPreset;
      this.callbacks.onQualityChange(value);
    });
    const sensitivity = document.querySelector<HTMLInputElement>('#sensitivity');
    sensitivity?.addEventListener('input', () => {
      const value = Number(sensitivity.value);
      const label = document.querySelector<HTMLElement>('#sensitivity-value');
      if (label) label.textContent = `${value.toFixed(1)}×`;
      this.callbacks.onSensitivityChange(value);
    });
    document.querySelector('#camera-button')?.addEventListener('click', () => this.callbacks.onCameraReset());
    document.querySelector('#mobile-camera-button')?.addEventListener('click', () => this.callbacks.onCameraReset());
    const button = document.querySelector<HTMLButtonElement>('#fullscreen-button')!;
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (mode: 'landscape') => Promise<void>;
    };
    const hint = () => {
      const toast = document.querySelector<HTMLElement>('#toast')!;
      toast.textContent = innerHeight > innerWidth
        ? 'Rotate your phone sideways for landscape play'
        : 'For fullscreen, add the game to your home screen';
      toast.style.opacity = '1';
      window.setTimeout(() => toast.style.opacity = '0', 3500);
    };
    button.addEventListener('click', async () => {
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
          return;
        }
        await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
        if (matchMedia('(pointer: coarse)').matches) {
          if (orientation?.lock) await orientation.lock('landscape');
          else if (innerHeight > innerWidth) hint();
        }
      } catch {
        if (!document.fullscreenElement || innerHeight > innerWidth) hint();
      }
    });
    document.addEventListener('fullscreenchange', () => {
      const full = Boolean(document.fullscreenElement);
      if (!full) orientation?.unlock?.();
      button.textContent = full ? '\u2199' : '\u26f6';
      button.title = full ? 'Exit fullscreen' : 'Fullscreen';
      button.setAttribute('aria-label', button.title);
    });
  }

  private drawMinimap(position: THREE.Vector3, destination: THREE.Vector3, yaw: number): void {
    const c = this.context;
    const w = this.minimap.width;
    const h = this.minimap.height;
    c.clearRect(0, 0, w, h);
    c.save();
    c.beginPath();
    c.arc(w / 2, h / 2, w * 0.47, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = '#17221e';
    c.fillRect(0, 0, w, h);
    const px = (x: number) => w / 2 + (x-position.x) * 1.28;
    const py = (z: number) => h / 2 + (z - position.z) * 1.28;
    for (const [,x,d,width,depth] of lawns) {
      c.fillStyle = '#426844';
      c.fillRect(px(x-width/2),py(-d-depth/2),width*1.28,depth*1.28);
    }
    c.fillStyle = '#78786e';
    for (const [x,d,width,depth] of [...roads,parking])
      c.fillRect(px(x-width/2),py(-d-depth/2),width*1.28,depth*1.28);
    c.fillStyle='#d5b883';
    for (const [x,d] of pentagons) {
      c.beginPath();
      c.arc(px(x),py(-d),10,0,Math.PI*2);
      c.fill();
    }
    for (const [x,d,width,depth] of paths)
      c.fillRect(px(x-width/2),py(-d-depth/2),width*1.28,depth*1.28);
    c.fillStyle = '#b48a68';
    for (const [,x,d,width,depth] of buildings)
      c.fillRect(px(x-width/2),py(-d-depth/2),width*1.28,depth*1.28);
    const [gx,gd,gw,gl] = thirdGallery;
    c.fillRect(px(gx-gw/2),py(-gd-gl/2),gw*1.28,gl*1.28);
    const [wx,wd,ww,wl] = lawWall;
    c.fillStyle = '#f4be78';
    c.fillRect(px(wx-ww/2),py(-wd-wl/2),2,wl*1.28);
    c.fillStyle = '#5c5b52';
    c.fillRect(0, py(8), w, 7);
    c.fillStyle = '#373d3b';
    c.fillRect(0, py(10), w, 60);
    c.fillStyle = '#b7ae8c';
    c.fillRect(0, py(7.7), w, 2);
    c.fillRect(0, py(50), w, 2);
    c.fillStyle = '#b9b29a';
    c.fillRect(0, py(29), w * 0.42, 2);
    c.fillRect(w * 0.58, py(29), w * 0.42, 2);
    c.fillStyle = '#53714f';
    const width = cabinWidth*1.28;
    c.fillRect(px(cabinLeft), py(-7.05), width, 4.1*1.28);
    c.fillStyle = '#bb9c78';
    c.fillRect(px(cabinLeft),py(-cabinFront-cabinDepth),width,cabinDepth*1.28);
    for (const pier of gatePiers) c.fillRect(px(pier.x-pier.width/2), py(-pierRear), pier.width*1.28, pierDepth*1.28);
    c.fillStyle = '#88ac79';
    for(const [a,b] of fenceRuns) c.fillRect(px(lawFenceX)-0.5,py(-b),1,(b-a)*1.28);
    c.fillStyle = '#c9c4b5';
    c.fillRect(px(26), py(-8), px(44) - px(26), 8);
    c.fillStyle = '#e3d8b7';
    for (let x = 10; x < w; x += 23) c.fillRect(x, py(11), 9, 1);
    c.fillStyle = '#d1d1c5';
    c.font = '10px sans-serif';
    c.fillText('AGC', px(gateX-1.5), py(-6.3));
    c.fillText('CAMPUS', px(-8), py(-1));
    c.fillText('ROAD', px(-2), py(24));
    c.fillStyle = '#e8b872';
    c.beginPath();
    c.arc(px(destination.x), py(destination.z), 5, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#3b3024';
    c.lineWidth = 1.5;
    c.stroke();
    const playerX = px(position.x);
    const playerY = py(position.z);
    c.translate(playerX, playerY);
    c.rotate(-yaw);
    c.fillStyle = '#f2eee4';
    c.beginPath();
    c.moveTo(0, -8);
    c.lineTo(5.2, 5);
    c.lineTo(0, 2.6);
    c.lineTo(-5.2, 5);
    c.closePath();
    c.fill();
    c.restore();
    c.strokeStyle = 'rgba(255,255,255,.55)';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(w / 2, h / 2, w * 0.47, 0, Math.PI * 2);
    c.stroke();
  }
}
