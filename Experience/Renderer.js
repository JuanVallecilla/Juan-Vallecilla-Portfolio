import * as THREE from "three";
import Experience from "./Experience";

export default class Renderer {
  constructor() {
    this.experience = new Experience();
    this.sizes = this.experience.sizes;
    this.scene = this.experience.scene;
    this.canvas = this.experience.canvas;
    this.camera = this.experience.camera;

    this.setRenderer();
  }
  setRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
    });

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.CineonToneMapping;
    this.renderer.toneMappingExposure = 1.75;
    this.renderer.shadowMap.enabled = true;
    // Soft-edged: three.js folded its separate soft shadow type into this one.
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setSize(this.sizes.width, this.sizes.height);
    this.renderer.setPixelRatio(this.sizes.pixelRatio);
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
