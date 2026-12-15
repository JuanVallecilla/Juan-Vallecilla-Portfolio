import { EventEmitter } from "events";

// Day/night theme. The visitor's choice is remembered for their next visit;
// until they pick one, the page follows their device's light or dark setting.
const STORAGE_KEY = "theme";

export default class Theme extends EventEmitter {
  constructor() {
    super();

    this.toggleButton = document.querySelector(".toggle-button");
    this.toggleCircle = document.querySelector(".toggle-circle");
    this.deviceDark = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

    this.theme = readSavedTheme() || (this.deviceDark && this.deviceDark.matches ? "dark" : "light");
    this.apply();

    this.setEventListener();
  }

  apply() {
    const dark = this.theme === "dark";
    document.body.classList.toggle("dark-theme", dark);
    document.body.classList.toggle("light-theme", !dark);
    if (this.toggleCircle) this.toggleCircle.classList.toggle("slide", dark);
    if (this.toggleButton) this.toggleButton.setAttribute("aria-pressed", String(dark));
  }

  set(theme) {
    if (theme === this.theme) return;
    this.theme = theme;
    this.apply();
    this.emit("switch", this.theme);
  }

  setEventListener() {
    this.toggleButton.addEventListener("click", () => {
      const next = this.theme === "light" ? "dark" : "light";
      saveTheme(next);
      this.set(next);
    });

    // Follow the device setting as it changes (e.g. automatic dark mode at
    // sunset), as long as the visitor hasn't picked a theme here.
    if (this.deviceDark && this.deviceDark.addEventListener) {
      this.deviceDark.addEventListener("change", (event) => {
        if (!readSavedTheme()) this.set(event.matches ? "dark" : "light");
      });
    }
  }
}

function readSavedTheme() {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "dark" || value === "light" ? value : null;
  } catch (error) {
    // Storage blocked (some private modes): just don't remember.
    return null;
  }
}

function saveTheme(theme) {
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch (error) {
    // Storage blocked: the choice still applies for this visit.
  }
}
