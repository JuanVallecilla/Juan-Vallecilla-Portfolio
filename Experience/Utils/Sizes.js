import { EventEmitter } from "events";

export default class Sizes extends EventEmitter {
  constructor() {
    super();
    // The canvas wrapper is as tall as the viewport gets (100lvh in
    // style.css: the phone's address bar hidden). Phones show and hide the
    // address bar while scrolling, which changes window.innerHeight; sizing
    // the scene to the tallest viewport instead means the room doesn't jump
    // in size every time the bar moves. On desktop both heights are equal.
    this.viewport = document.querySelector(".experience");
    this.measure();
    this.frustrum = 5;
    if (this.width < 968) {
      this.device = "mobile";
    } else {
      this.device = "desktop";
    }

    window.addEventListener("resize", () => {
      const previous = { width: this.width, height: this.height, pixelRatio: this.pixelRatio };
      this.measure();
      // Nothing the scene depends on changed (on a phone: only the address
      // bar moved, and the canvas already covers that space).
      if (this.width === previous.width && this.height === previous.height && this.pixelRatio === previous.pixelRatio) {
        return;
      }
      this.emit("resize");

      if (this.width < 968 && this.device !== "mobile") {
        this.device = "mobile";
        this.emit("switchdevice", this.device);
      } else if (this.width >= 968 && this.device !== "desktop") {
        this.device = "desktop";
        this.emit("switchdevice", this.device);
      }
    });
  }

  measure() {
    this.width = window.innerWidth;
    this.height = Math.max(window.innerHeight, this.viewport ? this.viewport.clientHeight : 0);
    this.aspect = this.width / this.height;
    this.pixelRatio = Math.min(window.devicePixelRatio, 2);
  }
}
