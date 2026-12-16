import * as THREE from "three/webgpu";
import { context, Fn, normalWorld, normalWorldGeometry, positionWorld, reference, renderOutput } from "three/tsl";
import { EventEmitter } from "events";
import Experience from "./Experience";

// Emits "failed" when the room can't be drawn after all (see fail below).
export default class Renderer extends EventEmitter {
  constructor() {
    super();
    this.experience = new Experience();
    this.sizes = this.experience.sizes;
    this.scene = this.experience.scene;
    this.canvas = this.experience.canvas;
    this.camera = this.experience.camera;
    this.failed = false;
    // Nothing is drawn while the loader covers the screen (see warmUp).
    this.warm = false;

    this.setRenderer();
  }
  setRenderer() {
    // Draws with WebGPU where the browser has it (Chrome and Edge, Safari 26,
    // Firefox on Windows and Mac) and with WebGL 2 everywhere else.
    this.renderer = new THREE.WebGPURenderer({
      canvas: this.canvas,
      antialias: true,
      // Opaque, like the WebGL renderer before it: the floor fills the view.
      alpha: false,
      // Browsers without WebGPU at all go straight to WebGL 2, without
      // trying WebGPU first and warning about it in the console.
      forceWebGL: !navigator.gpu,
    });

    this.renderer.toneMappingExposure = 1.75;
    this.toneMapping = THREE.CineonToneMapping;
    this.colorSpace = THREE.SRGBColorSpace;
    this.shadowLikeWebGL = null;
    this.setShaderContext();
    this.renderer.shadowMap.enabled = true;
    // Soft-edged: three.js folded its separate soft shadow type into this one.
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setSize(this.sizes.width, this.sizes.height);
    this.renderer.setPixelRatio(this.sizes.pixelRatio);

    // Picking WebGPU or WebGL 2 and starting it up takes a moment, and can
    // fail. Nothing is drawn until it is done.
    this.ready = this.renderer.init();
    this.ready.catch((error) => this.fail(error));
    // The browser can also lose the graphics card later (a driver update or
    // crash). three.js's WebGL renderer reconnected by itself; WebGPURenderer
    // can't, and the room would freeze.
    this.renderer.onDeviceLost = (info) => {
      this.fail(new Error(`Lost the graphics card (${info.api}): ${info.message}`));
    };
  }

  // Stops drawing for good and tells main.js, which shows the still picture
  // of the room instead.
  fail(error) {
    if (this.failed) return;
    this.failed = true;
    this.emit("failed", error);
  }

  // Two places where WebGPURenderer draws differently from three.js's WebGL
  // renderer, which the room was lit and tuned with. Both are put back here,
  // in TSL, as steps every material's shader runs.
  setShaderContext() {
    const { toneMapping, colorSpace, shadowLikeWebGL } = this;
    const hooks = {};

    // 1. Tone mapping. Out of the box, WebGPURenderer draws the scene into an
    // extra buffer and tone maps all of it in a second pass. The WebGL
    // renderer tone mapped each surface as it was drawn, and the see-through
    // hologram and lava lamp glass mix with what is behind them differently
    // the other way. Doing it per surface again keeps them as they were and
    // saves phones the extra pass.
    // Nothing left for the renderer to do at the end...
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    // ...because every material does it as the last step of its shader.
    hooks.getOutput = (color, builder) => {
      // Only for the screen: shadow maps keep their raw values.
      if (!builder.renderer.isOutputTarget) return color;
      // The glass opts out (toneMapped: false), as it did with WebGL.
      const output = renderOutput(color, builder.material.toneMapped ? toneMapping : THREE.NoToneMapping, colorSpace);
      output.premultipliedAlpha = builder.material.premultipliedAlpha;
      return output;
    };

    // 2. Shadows. Before looking a surface up in the sun's shadow map, both
    // renderers nudge it off the surface (shadow.normalBias) so that it
    // doesn't shadow itself. WebGL nudged along the normal as modelled;
    // WebGPURenderer nudges toward the side the camera sees, with normal maps
    // applied. The top of the wall shelf faces down in the model, so WebGL
    // left it in its own shadow while WebGPURenderer lights it. Nudge the
    // WebGL way so that it stays as it was.
    if (shadowLikeWebGL) {
      hooks.shadowPositionWorld = Fn((builder) => {
        // As modelled; materials drawn from the back turn it around.
        let modelled = normalWorldGeometry;
        if (builder.material.side === THREE.BackSide) modelled = modelled.negate();
        // The shadow adds normalWorld * normalBias itself: trade it for this.
        const normalBias = reference("normalBias", "float", shadowLikeWebGL);
        return positionWorld.add(modelled.sub(normalWorld).mul(normalBias));
      })();
    }

    this.renderer.contextNode = context(hooks);
  }

  // Environment.js calls this for the sun, the one light that casts shadows.
  matchWebGLShadows(shadow) {
    this.shadowLikeWebGL = shadow;
    this.setShaderContext();
  }

  // Prepare every material's shader while the loader is still up, a few at a
  // time so the page doesn't freeze, then draw one frame behind the loader so
  // the textures are on the graphics card before the first frames people see.
  async warmUp() {
    try {
      await this.ready;
      await this.renderer.compileAsync(this.scene, this.camera.orthographicCamera);
      this.warm = true;
      this.renderer.render(this.scene, this.camera.orthographicCamera);
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    } catch (error) {
      this.fail(error);
    }
    // Also when the graphics card was lost in the meantime.
    if (this.failed) throw new Error("The room can't be drawn on this device.");
  }

  resize() {
    this.renderer.setSize(this.sizes.width, this.sizes.height);
    this.renderer.setPixelRatio(this.sizes.pixelRatio);
  }

  // On phones each section is as wide as the screen, and while one fills the
  // whole screen the room behind it can't be seen. Skipping those frames
  // saves battery and keeps the page scrolling smoothly.
  roomIsHidden() {
    if (!this.sections) {
      this.sections = [...document.querySelectorAll(".section")].map((element) => ({ element, lastTop: null }));
    }
    const width = document.documentElement.clientWidth;
    const height = window.innerHeight;
    let hidden = false;
    for (const section of this.sections) {
      const rect = section.element.getBoundingClientRect();
      // The page moves again after the room is drawn, so keep drawing until
      // an edge is further away than the page could travel by then: twice
      // its last step, plus a little for a scroll that is just starting.
      const step = section.lastTop === null ? height : Math.abs(rect.top - section.lastTop);
      section.lastTop = rect.top;
      const margin = 2 * step + 48;
      if (rect.left <= 0 && rect.right >= width - 1 && rect.top <= -margin && rect.bottom >= height + margin) {
        hidden = true;
      }
    }
    return hidden;
  }

  update() {
    // Still warming up behind the loader, or failed (see fail above).
    if (this.failed || !this.warm) {
      return;
    }
    if (this.roomIsHidden()) {
      return;
    }
    // this.renderer.setViewport(0, 0, this.sizes.width, this.sizes.height);
    this.renderer.render(this.scene, this.camera.orthographicCamera);

    //second Screen

    // this.renderer.setScissorTest(true);

    // this.renderer.setViewport(
    //   this.sizes.width - this.sizes.width / 3,
    //   this.sizes.height - this.sizes.height / 3,
    //   this.sizes.width / 3,
    //   this.sizes.height / 3
    // );

    // this.renderer.setScissor(
    //   this.sizes.width - this.sizes.width / 3,
    //   this.sizes.height - this.sizes.height / 3,
    //   this.sizes.width / 3,
    //   this.sizes.height / 3
    // );
    // this.renderer.render(this.scene, this.camera.perspectiveCamera);
    // this.renderer.setScissorTest(false);
  }
}
