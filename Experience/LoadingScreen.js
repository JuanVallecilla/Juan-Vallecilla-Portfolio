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

  // Fill the bar, then hand off to the scene. With a target (the 3D cube's
  // spot on screen), the spinner cube stops spinning, settles into the same
  // pose and glides onto the 3D cube, and the overlay cross-fades into it.
  // onReveal runs as the cross-fade starts so the 3D cube can appear.
  hide({ getTarget, onReveal } = {}) {
    return new Promise((resolve) => {
      if (!this.element) {
        if (onReveal) onReveal();
        resolve();
        return;
      }
      this.target = 1;
      const holder = this.element.querySelector(".spinner-holder");
      const spinner = this.element.querySelector(".spinner");
      const details = [".preloader-title", ".preloader-bar", ".preloader-meta"];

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
        .to(details, { opacity: 0, y: 8, duration: 0.35, ease: "power2.in" }, "+=0.1");

      const target = getTarget ? getTarget() : null;
      if (target && holder && spinner) {
        timeline.addLabel("settle", "<");
        timeline.call(
          () => {
            // Freeze the spin where it is, then ease into the scene's pose.
            const current = getComputedStyle(spinner).transform;
            spinner.style.animation = "none";
            spinner.style.transform = current;
            void spinner.offsetWidth;
            spinner.style.transition = "transform 0.7s cubic-bezier(0.45, 0, 0.2, 1)";
            spinner.style.transform = SETTLED_POSE;
          },
          null,
          "settle"
        );

        const rect = holder.getBoundingClientRect();
        const dx = target.x - (rect.left + rect.width / 2);
        const dy = target.y - (rect.top + rect.height / 2);
        const scale = target.height / (SPINNER_EDGE * SETTLED_HEIGHT_FACTOR);

        timeline
          .to(holder, { x: dx, y: dy, scale, duration: 0.8, ease: "power2.inOut" }, "settle+=0.1")
          .call(() => onReveal && onReveal())
          .to(this.element, { opacity: 0, duration: 0.35, ease: "power1.out" });
      } else {
        timeline
          .call(() => onReveal && onReveal())
          .to(this.element, { opacity: 0, duration: 0.6, ease: "power2.out" });
      }
    });
  }
}

// Spinner cube edge in px (see .spinner in style.css).
const SPINNER_EDGE = 44.8;
// Matches the room camera: looking down 30 degrees at a cube turned 45.
const SETTLED_POSE = "rotateX(-30deg) rotateY(45deg)";
// On-screen height of a cube in that pose, as a multiple of its edge:
// sin(30) * sqrt(2) for the top face plus cos(30) for the front edge.
const SETTLED_HEIGHT_FACTOR = Math.sin(Math.PI / 6) * Math.SQRT2 + Math.cos(Math.PI / 6);
