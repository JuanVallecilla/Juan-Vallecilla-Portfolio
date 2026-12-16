// The thin scrollbar handle the site had with ASScroll on computers. It shows
// while the page moves and while the mouse is at the right edge, and can be
// dragged. The browser's own scrollbar is hidden (.custom-scrollbar in
// style.css), as ASScroll hid it: on Windows it would take room from the page.

// The handle's smallest height, in pixels.
const MIN_HEIGHT = 40;

export default class Scrollbar {
  constructor() {
    document.documentElement.classList.add("custom-scrollbar");
    this.element = document.createElement("div");
    this.element.className = "scrollbar";
    this.element.setAttribute("aria-hidden", "true");
    this.handle = document.createElement("div");
    this.handle.className = "scrollbar-handle";
    this.element.append(this.handle);
    document.body.append(this.element);

    this.handle.addEventListener("pointerdown", (event) => this.drag(event));
    this.resize();
  }

  // Measure the page again: call after it changes height or the window resizes.
  resize() {
    this.viewport = window.innerHeight;
    this.maxScroll = Math.max(1, document.documentElement.scrollHeight - this.viewport);
    // The handle is to the window what the window is to the page.
    this.height = Math.max(MIN_HEIGHT, (this.viewport * this.viewport) / (this.maxScroll + this.viewport));
    this.handle.style.height = `${this.height}px`;
    this.place();
  }

  // Follow the scroll position, as ASScroll's handle did, and show the handle
  // while the page is still catching up with it (moving).
  update(moving) {
    this.place();
    this.element.classList.toggle("show", moving);
  }

  place() {
    const progress = Math.min(1, Math.max(0, window.scrollY / this.maxScroll));
    this.handle.style.transform = `translateY(${progress * (this.viewport - this.height)}px)`;
  }

  // Dragging the handle scrolls the page, as with the browser's scrollbar.
  drag(event) {
    if (event.button !== 0) return;
    event.preventDefault();
    const startY = event.clientY;
    const startScroll = window.scrollY;
    const pagePerPixel = this.maxScroll / (this.viewport - this.height);
    const move = (e) => window.scrollTo(0, startScroll + (e.clientY - startY) * pagePerPixel);
    const end = () => {
      this.element.classList.remove("active");
      this.handle.removeEventListener("pointermove", move);
      this.handle.removeEventListener("pointerup", end);
      this.handle.removeEventListener("pointercancel", end);
    };
    this.handle.setPointerCapture(event.pointerId);
    this.element.classList.add("active");
    this.handle.addEventListener("pointermove", move);
    this.handle.addEventListener("pointerup", end);
    this.handle.addEventListener("pointercancel", end);
  }
}
