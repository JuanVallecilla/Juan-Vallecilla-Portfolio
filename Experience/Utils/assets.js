// Imported rather than kept in public/: the build names each file after its
// content, so browsers can keep it cached until the file actually changes.
import roomModel from "../../media/room.glb?url";
import screenVideo from "../../media/screen.mp4?url";

// weight: share of the loading bar each asset takes up.
// size: byte-size hint, used only when the server sends no Content-Length.
export default [
  {
    name: "room",
    type: "glbModel",
    path: roomModel,
    weight: 3,
    size: 3286236,
  },
  {
    name: "screen",
    type: "videoTexture",
    path: screenVideo,
    weight: 1,
  },
];
