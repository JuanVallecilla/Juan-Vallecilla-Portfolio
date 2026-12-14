import GSAP from "gsap";
import Experience from "./Experience";

// Drives the full-screen loader: shows real download progress from
// Resources, then fades out once the world is ready.
export default class LoadingScreen {
  constructor() {
    this.experience = new Experience();
    this.resources = this.experience.resources;

    this.element = document.querySelector(".preloader");
    this.bar = document.querySelector(".preloader-bar-fill");
    this.percent = document.querySelector(".preloader-percent");
    this.track = document.querySelector(".preloader-bar");
    this.label = document.querySelector(".preloader-label");

    // Displayed value eases toward the real value so the bar never jumps.
    this.display = { value: 0 };
    this.target = 0;

    this.resources.on("progress", (progress) => this.setProgress(progress));
    this.resources.on("error", () => this.showError());

    this.render();
  }

  setProgress(progress) {
    this.target = Math.max(this.target, progress);
    GSAP.to(this.display, {
      value: this.target,
      duration: 0.6,
      ease: "power2.out",
      overwrite: true,
      onUpdate: () => this.render(),
    });
  }

  render() {
    const pct = Math.round(this.display.value * 100);
    if (this.bar) this.bar.style.transform = `scaleX(${this.display.value})`;
    if (this.percent) this.percent.textContent = `${pct}%`;
    if (this.track) this.track.setAttribute("aria-valuenow", String(pct));
  }

  showError() {
    if (!this.element) return;
    this.element.classList.add("preloader-error");
    if (this.label) {
      this.label.textContent = "The room didn't load. Check your connection and try again.";
    }
    const retry = document.querySelector(".preloader-retry");
    if (retry) {
      retry.hidden = false;
      retry.addEventListener("click", () => window.location.reload(), { once: true });
    }
  }

  // Fill the bar, then fade the overlay away. Resolves when it's gone.
  hide() {
    return new Promise((resolve) => {
      if (!this.element) {
        resolve();
        return;
      }
      this.target = 1;
      const timeline = GSAP.timeline({
        onComplete: () => {
          this.element.classList.add("hidden");
          this.element.setAttribute("aria-hidden", "true");
          resolve();
        },
      });
      timeline
        .to(this.display, {
          value: 1,
          duration: 0.4,
          ease: "power2.out",
          overwrite: true,
          onUpdate: () => this.render(),
        })
        .to(".preloader-wrapper", { opacity: 0, y: -12, duration: 0.4, ease: "power2.in" }, "+=0.15")
        .to(this.element, { opacity: 0, duration: 0.6, ease: "power2.out" }, "-=0.1");
    });
  }
}
