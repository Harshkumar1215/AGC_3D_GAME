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
  private lastMapUpdate = 0;

  constructor(callbacks: UICallbacks) {
    this.callbacks = callbacks;
    const map = document.querySelector<HTMLCanvasElement>('#minimap');
    const context = map?.getContext('2d');
    if (!map || !context) throw new Error('Unable to initialize the minimap.');
    this.minimap = map;
    this.context = context;
    this.bindButtons();
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    document.querySelector('#pause-overlay')?.classList.toggle('hidden', !paused);
    this.callbacks.onPauseChange(paused);
  }

  update(position: THREE.Vector3, destination: THREE.Vector3, yaw: number, speed: number, sprinting: boolean, now: number): void {
    const status = document.querySelector<HTMLElement>('#movement-status');
    const meter = document.querySelector<HTMLElement>('#sprint-meter');
    const distance = document.querySelector<HTMLElement>('#destination-distance');
    if (status) status.textContent = speed < 0.35 ? 'IDLE' : sprinting ? 'SPRINT' : 'WALK';
    if (meter) meter.style.width = `${Math.min(100, speed / 8.3 * 100)}%`;
    if (distance) {
      const metres = Math.hypot(position.x - destination.x, position.z - destination.z);
      distance.textContent = metres <= 2 ? 'REACHED' : `${Math.round(metres)} m`;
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
    document.querySelector('#fullscreen-button')?.addEventListener('click', () => {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen();
    });
    document.addEventListener('fullscreenchange', () => {
      const button = document.querySelector<HTMLElement>('#fullscreen-button');
      if (button) {
        button.textContent = document.fullscreenElement ? '↙' : '⛶';
        button.title = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen';
      }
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
    const px = (x: number) => w / 2 + x * 1.28;
    const py = (z: number) => h / 2 + (z - 20) * 1.28;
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
    c.fillRect(px(-28), py(0), px(28) - px(-28), 4);
    c.fillStyle = '#bb9c78';
    c.fillRect(px(-24), py(-8), px(24) - px(-24), 6);
    c.fillStyle = '#c9c4b5';
    c.fillRect(px(-30), py(2), px(-5.3) - px(-30), 1.2);
    c.fillRect(px(5.3), py(2), px(30) - px(5.3), 1.2);
    c.fillStyle = '#e3d8b7';
    for (let x = 10; x < w; x += 23) c.fillRect(x, py(11), 9, 1);
    c.fillStyle = '#d1d1c5';
    c.font = '10px sans-serif';
    c.fillText('AGC', px(-1.5), py(-6.3));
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
    c.rotate(yaw);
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
