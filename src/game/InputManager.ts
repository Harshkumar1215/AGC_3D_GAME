export class InputManager {
  private readonly keys = new Set<string>();
  private joystickX = 0;
  private joystickY = 0;
  private touchSprint = false;
  private jumpQueued = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private dragging = false;
  cameraDeltaX = 0;
  cameraDeltaY = 0;
  sensitivity = 1;

  constructor(canvas: HTMLCanvasElement) {
    window.addEventListener('keydown', (event) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
      this.keys.add(event.code);
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.code));
    window.addEventListener('blur', () => this.keys.clear());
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
    const sprint = document.querySelector<HTMLElement>('#mobile-sprint');
    sprint?.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.touchSprint = true;
      sprint.classList.add('active');
    });
    const stopSprint = () => {
      this.touchSprint = false;
      sprint?.classList.remove('active');
    };
    sprint?.addEventListener('pointerup', stopSprint);
    sprint?.addEventListener('pointercancel', stopSprint);
    sprint?.addEventListener('pointerleave', stopSprint);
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

  movement(): { x: number; y: number; sprint: boolean; jump: boolean } {
    let x = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    let y = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) - (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    x += this.joystickX;
    y += this.joystickY;
    const length = Math.hypot(x, y);
    if (length > 1) { x /= length; y /= length; }
    const jump = this.jumpQueued || this.keys.has('Space');
    this.jumpQueued = false;
    return { x, y, sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprint, jump };
  }

  isPausePressed(): boolean {
    return this.keys.has('Escape');
  }

  private bindJoystick(): void {
    const pad = document.querySelector<HTMLElement>('#joystick');
    const knob = document.querySelector<HTMLElement>('#joystick-knob');
    if (!pad || !knob) return;
    const move = (event: PointerEvent) => {
      const rect = pad.getBoundingClientRect();
      const radius = rect.width * 0.32;
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      const magnitude = Math.min(1, Math.hypot(dx, dy) / radius);
      const angle = Math.atan2(dy, dx);
      const x = Math.cos(angle) * magnitude;
      const y = Math.sin(angle) * magnitude;
      this.joystickX = x;
      this.joystickY = -y;
      knob.style.transform = `translate(${x * radius}px, ${y * radius}px)`;
    };
    pad.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      pad.setPointerCapture(event.pointerId);
      move(event);
    });
    pad.addEventListener('pointermove', (event) => {
      if (pad.hasPointerCapture(event.pointerId)) move(event);
    });
    const reset = () => {
      this.joystickX = 0;
      this.joystickY = 0;
      knob.style.transform = '';
    };
    pad.addEventListener('pointerup', reset);
    pad.addEventListener('pointercancel', reset);
  }

  private isTouchDevice(): boolean {
    return window.matchMedia('(pointer: coarse)').matches;
  }
}
