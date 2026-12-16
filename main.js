import "./style.css";
import Experience from "./Experience/Experience";
import Theme from "./Experience/Theme";

const canvas = document.querySelector(".experience-canvas");

// The 3D room draws with WebGPU where the browser has it and WebGL 2
// everywhere else, on the graphics card either way. Every browser with WebGPU
// also has WebGL 2, so the room needs WebGL 2 running on the graphics card.
// Without it (hardware acceleration turned off, a blocked graphics driver,
// some managed work laptops, Safari before version 15), or when the browser
// could only draw it in software, far too slowly for this scene, show the
// page over a still picture of the room instead of a loader stuck at 0%.
function canRunRoom() {
  try {
    const test = document.createElement("canvas");
    const options = { failIfMajorPerformanceCaveat: true };
    const gl = test.getContext("webgl2", options);
    if (!gl) return false;
    const loseContext = gl.getExtension("WEBGL_lose_context");
    if (loseContext) loseContext.loseContext();
    return true;
  } catch (error) {
    return false;
  }
}

function showStillPage() {
  document.body.classList.add("no-webgl");
  const preloader = document.querySelector(".preloader");
  if (preloader) {
    preloader.classList.add("hidden");
    preloader.setAttribute("aria-hidden", "true");
  }
  // The day/night switch still works for the sections and the picture.
  if (!(Experience.instance && Experience.instance.theme)) {
    new Theme();
  }
}

if (canRunRoom()) {
  try {
    const { renderer } = new Experience(canvas);
    // Starting WebGPU or WebGL 2 finishes later and can still fail, and the
    // graphics card can be lost later on (see Renderer.js).
    renderer.on("failed", (error) => {
      console.error(error);
      showStillPage();
    });
  } catch (error) {
    console.error(error);
    showStillPage();
  }
} else {
  showStillPage();
}
