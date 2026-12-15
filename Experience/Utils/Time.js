import { EventEmitter } from "events";
import GSAP from "gsap";

export default class Time extends EventEmitter {
  constructor() {
    super();
    this.start = Date.now();
    this.current = this.start;
    this.elapsed = 0;
    this.delta = 16;

    // Each frame runs on GSAP's ticker, after GSAP has moved the page and the
    // scroll animations for that frame, so the room is drawn in step with
    // them. It also keeps the smooth scrolling even: GSAP reads the time at
    // the same point of every frame instead of after the room is drawn.
    GSAP.ticker.add(() => this.update());
  }

  update() {
    const currentTime = Date.now();
    this.delta = currentTime - this.current;
    this.current = currentTime;
    this.elapsed = this.current - this.start;

    this.emit("update");
  }
}
