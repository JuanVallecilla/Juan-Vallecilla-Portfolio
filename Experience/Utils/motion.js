// True when the visitor has asked their device for less motion
// (Reduce Motion on iOS/macOS, "Remove animations" on Android/Windows).
export default function prefersReducedMotion() {
  return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}
