import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

export class CameraEffects {
  private readonly target = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    depthTexture: new THREE.DepthTexture(1, 1),
  });
  private readonly previous = new THREE.Matrix4();
  private readonly current = new THREE.Matrix4();
  private ready = false;
  private readonly uniforms = {
    frameColor: { value: this.target.texture },
    frameDepth: { value: this.target.depthTexture },
    resolution: { value: new THREE.Vector2() },
    reprojection: { value: new THREE.Matrix4() },
    enhanced: { value: false },
    projectionInverse: {value:new THREE.Matrix4()},
    sunDirection: {value:new THREE.Vector3()},
    shutter: { value: 0 },
  };

  private readonly quad = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: this.uniforms,
    depthWrite: false,
    depthTest: false,
    vertexShader: `
      varying vec2 screenUV;
      void main() {
        screenUV = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
    fragmentShader: `
      varying vec2 screenUV;
      uniform sampler2D frameColor, frameDepth;
      uniform mat4 reprojection;
      uniform vec2 resolution;
      uniform float shutter;
      uniform bool enhanced;
      uniform mat4 projectionInverse;
      uniform vec3 sunDirection;
      vec3 viewPoint(vec2 uv,float d) {
        vec4 p=projectionInverse*vec4(uv*2.-1.,d*2.-1.,1.);
        return p.xyz/p.w;
      }

      void main() {
        vec3 color = texture2D(frameColor, screenUV).rgb;
        float depth = texture2D(frameDepth, screenUV).r;
        vec4 last = reprojection * vec4(vec3(screenUV, depth)*2.-1., 1.);
        vec2 motion = (last.xy / max(last.w, 0.001) * 0.5 + 0.5 - screenUV) * shutter;
        float pixels = length(motion * resolution);
        if (pixels > 0.6 && last.w > 0.) {
          motion *= min(1., 0.016 * resolution.y / pixels);
          float total = 1.;
          for (int i = -4; i <= 4; i++) {
            if (i == 0) continue;
            vec2 tap = screenUV + motion * (float(i) / 8.);
            float d = texture2D(frameDepth, tap).r;
            // Reject samples across silhouettes using relative inverse depth.
            float w = 1. - smoothstep(0.04, 0.22, abs(d-depth)/max(1.-depth, 0.0005));
            color += w * texture2D(frameColor, tap).rgb;
            total += w;
          }
          color /= total;
        }
        if (enhanced) {
          vec3 p=viewPoint(screenUV,depth);
          vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
          float ao=0.;
          vec3 glow=vec3(0.);
          float radius=clamp(0.3*resolution.y/max(-p.z,0.1),3.,25.);
          vec2 axis=vec2(1.,0.);
          for(int i=0;i<12;i++){
            axis=mat2(-0.73737,0.67549,-0.67549,-0.73737)*axis;
            float scale=(float(i)+1.)/12.;
            vec2 tap=screenUV+axis*scale*radius/resolution;
            vec3 delta=viewPoint(tap,texture2D(frameDepth,tap).r)-p;
            float len=length(delta);
            ao+=max(0.,dot(normal,delta)/max(0.001,len)-0.055)*(1.-smoothstep(0.05,1.05,len));
            vec3 bright=texture2D(frameColor,screenUV+axis*scale*13./resolution).rgb;
            glow+=min(max(bright-1.55,vec3(0.)),vec3(6.))*(1.-scale*0.65);
          }
          if(depth<0.99998) color*=1.-min(0.45,ao*0.12);
          color+=glow*0.028;
          // Integrate sky visibility along the projected sunlight direction.
          vec3 ray=normalize(p);
          float alignment=max(0.,dot(ray,sunDirection));
          vec2 travel=sunDirection.xy+ray.xy*sunDirection.z/max(0.2,-ray.z);
          travel.x*=resolution.y/resolution.x;
          float light=0.;
          for(int i=1;i<=12;i++){
            vec2 uv=screenUV+travel*(float(i)*0.025);
            if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))break;
            light+=smoothstep(0.9997,1.,texture2D(frameDepth,uv).r);
          }
          color+=vec3(1.,0.84,0.58)*(light/12.)*(0.024+0.19*pow(alignment,5.))
            *(1.-exp(-length(p)*0.045));
        }
        gl_FragColor = vec4(color, 1.);
        #include <tonemapping_fragment>
        vec3 c = gl_FragColor.rgb;
        float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(luma), c, 1.085);
        c *= mix(vec3(0.94, 1.01, 1.09), vec3(1.05, 1.01, 0.94),
                 smoothstep(0.04, 0.78, luma));
        gl_FragColor.rgb = clamp(c + 0.13*c*(1.-c)*(2.*c-1.), 0., 1.);
        #include <colorspace_fragment>
      }`,
  }));

  resize(renderer: THREE.WebGLRenderer, multisample: boolean) {
    this.uniforms.enhanced.value = multisample;
    const size = renderer.getDrawingBufferSize(this.uniforms.resolution.value);
    const samples = multisample ? 2 : 0;
    if (this.target.samples !== samples) {
      this.target.dispose();
      this.target.samples = samples;
    }
    this.target.setSize(size.x, size.y);
    this.ready = false;
  }

  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, dt: number) {
    renderer.setRenderTarget(this.target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    this.uniforms.projectionInverse.value.copy(camera.projectionMatrixInverse);
    this.uniforms.sunDirection.value.set(-47,24,12).transformDirection(camera.matrixWorldInverse);
    this.current.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.uniforms.reprojection.value.copy(this.current).invert().premultiply(this.previous);
    this.uniforms.shutter.value = this.ready && dt > 0 ? Math.min(1, 1 / (100 * dt)) : 0;
    this.previous.copy(this.current);
    this.ready = true;
    this.quad.render(renderer);
  }
}
