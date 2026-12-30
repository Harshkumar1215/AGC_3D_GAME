export class InputManager {
  private readonly keys = new Set<string>();
  private joystickX = 0;
  private joystickY = 0;
  private autoRun = false;
  private readonly flightTouches = new Map<number, number>();
  private jumpQueued = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private dragging = false;
  cameraDeltaX = 0;
  cameraDeltaY = 0;
  sensitivity = 1;

  constructor(canvas: HTMLCanvasElement) {
    const sprint = document.querySelector<HTMLElement>('#mobile-sprint');
    const toggleSprint = () => {
      this.autoRun = !this.autoRun;
      if (sprint) sprint.textContent = this.autoRun ? 'STOP' : 'RUN';
      sprint?.classList.toggle('active', this.autoRun);
      sprint?.setAttribute('aria-pressed', String(this.autoRun));
    };
    // A second finger may not generate a click while the joystick is held.
    sprint?.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      event.preventDefault();
      toggleSprint();
    });
    sprint?.addEventListener('click', event => {
      if (event.detail === 0) toggleSprint();
    });
    window.addEventListener('keydown', (event) => {
      if (!event.repeat && (event.code === 'ShiftLeft' || event.code === 'ShiftRight')) toggleSprint();
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
      this.keys.add(event.code);
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.flightTouches.clear();
    });
    for (const direction of [1, -1]) {
      const button = document.getElementById(direction > 0 ? 'fly-up' : 'fly-down');
      if (!button) continue;
      button.addEventListener('pointerdown', event => {
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        this.flightTouches.set(event.pointerId, direction);
      });
      button.addEventListener('lostpointercapture', event => this.flightTouches.delete(event.pointerId));
    }
    canvas.addEventListener('click', () => {
      if (!this.isTouchDevice() && document.pointerLockElement !== canvas) void canvas.requestPointerLock();
    });
    document.addEventListener('mousemove', (event) => {
      if (document.pointerLockElement === canvas) {
        this.cameraDeltaX += event.movementX * this.sensitivity;
        this.cameraDeltaY += event.movementY * this.sensitivity;
      }
      else if (this.dragging) {
        this.cameraDeltaX += (event.clientX - this.lastPointerX) * this.sensitivity;
        this.cameraDeltaY += (event.clientY - this.lastPointerY) * this.sensitivity;
        this.lastPointerX = event.clientX;
        this.lastPointerY = event.clientY;
      }
    });
    canvas.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'touch') {
        this.dragging = true;
        this.lastPointerX = event.clientX;
        this.lastPointerY = event.clientY;
        canvas.setPointerCapture(event.pointerId);
        return;
      }
      this.dragging = true;
      this.lastPointerX = event.clientX;
      this.lastPointerY = event.clientY;
    });
    canvas.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'touch' || !canvas.hasPointerCapture(event.pointerId)) return;
      this.cameraDeltaX += (event.clientX - this.lastPointerX) * this.sensitivity;
      this.cameraDeltaY += (event.clientY - this.lastPointerY) * this.sensitivity;
      this.lastPointerX = event.clientX;
      this.lastPointerY = event.clientY;
    });
    window.addEventListener('pointerup', () => { this.dragging = false; });
    window.addEventListener('pointercancel', () => { this.dragging = false; });
    window.addEventListener('keydown', (event) => {
      if (event.code === 'Escape' && document.pointerLockElement === canvas) document.exitPointerLock();
    });
    this.bindJoystick();
    document.querySelector('#mobile-jump')?.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.jumpQueued = true;
    });
  }

  readCamera(yaw: number): number {
    const delta = this.cameraDeltaX;
    this.cameraDeltaX = 0;
    return yaw - delta * 0.0025;
  }

  readCameraVerticalDelta(): number {
    const delta = this.cameraDeltaY;
    this.cameraDeltaY = 0;
    return delta;
  }

  movement(): { x: number; y: number; lift: number; sprint: boolean; jump: boolean } {
    let x = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    let y = Number(this.keys.has('KeyW')) - Number(this.keys.has('KeyS'));
    let lift = Number(this.keys.has('ArrowUp')) - Number(this.keys.has('ArrowDown'));
    for (const direction of this.flightTouches.values()) lift += direction;
    x += this.joystickX;
    y += this.joystickY;
    // Manual steering overrides forward motion until the stick or keys are released.
    if (this.autoRun && x === 0 && y === 0) y = 1;
    const length = Math.hypot(x, y);
    if (length > 1) { x /= length; y /= length; }
    const jump = this.jumpQueued || this.keys.has('Space');
    this.jumpQueued = false;
    return { x, y, lift: Math.sign(lift), sprint: this.autoRun, jump };
  }

  isPausePressed(): boolean {
    return this.keys.has('Escape');
  }

  private bindJoystick(): void {
    const pad = document.querySelector<HTMLElement>('#joystick');
    const knob = document.querySelector<HTMLElement>('#joystick-knob');
    if (!pad || !knob) return;
    let active: number | null = null;
    let cx = 0, cy = 0, radius = 1;
    const move = (event: PointerEvent) => {
      if (event.pointerId !== active) return;
      const dx = event.clientX - cx, dy = event.clientY - cy;
      const distance = Math.hypot(dx, dy);
      const scale = 1 / Math.max(radius, distance);
      const x = dx * scale, y = dy * scale;
      // Filter tiny thumb movements without losing proportional walking speed.
      const magnitude = Math.min(1, distance/radius);
      const gain = magnitude <= 0.06 ? 0 : (magnitude-0.06)/(0.94*magnitude);
      this.joystickX = x * gain;
      this.joystickY = -y * gain;
      knob.style.transform = 'translate3d(' + x*radius + 'px,' + y*radius + 'px,0)';
    };
    pad.addEventListener('pointerdown', event => {
      if (active !== null) return;
      event.preventDefault();
      const rect = pad.getBoundingClientRect();
      cx = rect.left + rect.width/2;
      cy = rect.top + rect.height/2;
      radius = Math.max(1, (rect.width - knob.offsetWidth)/2);
      active = event.pointerId;
      pad.setPointerCapture(active);
      pad.classList.add('held');
      move(event);
    });
    const reset = () => {
      active = null;
      this.joystickX = this.joystickY = 0;
      pad.classList.remove('held');
      knob.style.transform = '';
    };
    const release = (event: PointerEvent) => {
      if (active === event.pointerId) reset();
    };
    pad.addEventListener('pointermove', move);
    pad.addEventListener('pointerup', release);
    pad.addEventListener('pointercancel', release);
    pad.addEventListener('lostpointercapture', release);
    window.addEventListener('blur', reset);
    window.addEventListener('resize', reset);
    document.addEventListener('visibilitychange', reset);
  }

  private isTouchDevice(): boolean {
    return window.matchMedia('(pointer: coarse)').matches;
  }
}
