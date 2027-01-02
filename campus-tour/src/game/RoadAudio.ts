export class RoadAudio {
  private readonly context = new AudioContext();
  private readonly master = this.context.createGain();
  private readonly bed = this.context.createGain();
  private horn?: AudioBuffer;
  private paused = false;
  private unlocked = false;

  constructor() {
    const ctx = this.context;
    this.master.connect(ctx.destination);
    this.bed.connect(this.master);
    this.bed.gain.value = 0;
    const slider = document.querySelector<HTMLInputElement>('#traffic-volume')!;
    const adjust = () => this.master.gain.setTargetAtTime(Number(slider.value),ctx.currentTime,0.03);
    slider.addEventListener('input',adjust);
    adjust();
    const load = async (name:string) => {
      const res = await fetch('../shared/audio/'+name+'.wav');
      if (!res.ok) throw new Error('Missing traffic sound: '+name);
      return ctx.decodeAudioData(await res.arrayBuffer());
    };
    load('horn').then(buffer => this.horn=buffer).catch(console.warn);
    load('road').then(buffer => {
      const loop=ctx.createBufferSource();
      loop.buffer=buffer;
      loop.loop=true;
      loop.connect(this.bed);
      loop.start();
    }).catch(console.warn);
    const unlock = () => {
      this.unlocked=true;
      this.sync();
    };
    window.addEventListener('pointerdown',unlock);
    window.addEventListener('keydown',unlock);
    document.addEventListener('visibilitychange',()=>this.sync());
  }

  private sync() {
    const ctx=this.context;
    if (this.paused || document.hidden || !this.unlocked) {
      void ctx.suspend();
    } else if (ctx.state!=='running') void ctx.resume();
  }

  pause(value:boolean) {
    this.paused=value;
    this.sync();
  }

  update(z:number, activity:number) {
    const distance=Math.max(0,Math.abs(z-29)-19);
    const level=(0.17+0.25*activity)/(1+(distance/24)**2);
    this.bed.gain.setTargetAtTime(level,this.context.currentTime,0.35);
  }

  honk(dx:number,dz:number,yaw:number,bus=false) {
    const ctx=this.context;
    if (!this.horn || ctx.state!=='running' || !this.unlocked || this.paused) return;
    const distance=Math.max(1,Math.hypot(dx,dz));
    const pan=ctx.createStereoPanner();
    pan.pan.value=Math.max(-1,Math.min(1,(dx*Math.cos(yaw)-dz*Math.sin(yaw))/distance));
    const gain=ctx.createGain();
    gain.gain.value=0.68/(1+distance/13);
    const src=ctx.createBufferSource();
    src.buffer=this.horn;
    src.playbackRate.value=bus?0.67:0.94+Math.random()*0.12;
    src.connect(gain).connect(pan).connect(this.master);
    src.start();
  }
}
