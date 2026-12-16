import * as THREE from "three/webgpu";

import { EventEmitter } from "events";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader, DRACO_GLTF_CONFIG } from "three/examples/jsm/loaders/DRACOLoader.js";

// How long to wait for the screen video before giving up on it and
// starting anyway. The room is usable without it, so it must never block.
const VIDEO_TIMEOUT_MS = 10000;

// Downloads stop at this share of an asset's progress until the asset is
// actually parsed (Draco decoding happens after the last byte arrives).
const DOWNLOAD_SHARE = 0.95;

export default class Resources extends EventEmitter {
  constructor(assets) {
    super();

    this.assets = assets;

    this.items = {};
    this.queue = this.assets.length;
    this.loaded = 0;

    // Per-asset progress, 0..1, weighted by asset.weight (default 1).
    this.progressByAsset = {};
    for (const asset of this.assets) {
      this.progressByAsset[asset.name] = 0;
    }
    this.progress = 0;

    this.setLoaders();
    this.startLoading();
  }

  setLoaders() {
    this.loaders = {};
    this.loaders.gltfLoader = new GLTFLoader();
    this.loaders.dracoLoader = new DRACOLoader();
    // The glTF-only build of the Draco decoder (smaller than the full one), as
    // shipped with three.js. The build puts it in /assets with a name that
    // changes with its content, so browsers can cache it for a year.
    this.loaders.dracoLoader.setDecoderPath(DRACO_GLTF_CONFIG);
    this.loaders.gltfLoader.setDRACOLoader(this.loaders.dracoLoader);
  }

  startLoading() {
    for (const asset of this.assets) {
      if (asset.type === "glbModel") {
        this.loadModel(asset);
      } else if (asset.type === "videoTexture") {
        this.loadVideo(asset);
      }
    }
  }

  loadModel(asset) {
    this.loaders.gltfLoader.load(
      asset.path,
      (file) => {
        this.singleAssetLoaded(asset, file);
      },
      (event) => {
        if (event.lengthComputable && event.total > 0) {
          this.setAssetProgress(asset, (event.loaded / event.total) * DOWNLOAD_SHARE);
        } else if (asset.size) {
          // No Content-Length (e.g. compressed response): use the size hint.
          this.setAssetProgress(asset, Math.min(event.loaded / asset.size, 1) * DOWNLOAD_SHARE);
        }
      },
      (error) => {
        console.error(error);
        this.emit("error", asset, error);
      }
    );
  }

  loadVideo(asset) {
    this.video = this.video || {};
    this.videoTexture = this.videoTexture || {};

    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.autoplay = true;
    video.loop = true;
    video.preload = "auto";
    video.crossOrigin = "anonymous";
    video.src = asset.path;
    this.video[asset.name] = video;

    const texture = new THREE.VideoTexture(video);
    // Smooth rather than blocky when the monitor is drawn larger or smaller
    // than the video itself.
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    texture.colorSpace = THREE.SRGBColorSpace;
    this.videoTexture[asset.name] = texture;

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timeout);
      video.removeEventListener("canplaythrough", finish);
      video.removeEventListener("loadeddata", finish);
      video.removeEventListener("error", finish);
      video.removeEventListener("progress", onProgress);
      this.singleAssetLoaded(asset, texture);
    };
    const onProgress = () => {
      if (video.duration > 0 && video.buffered.length > 0) {
        const buffered = video.buffered.end(video.buffered.length - 1) / video.duration;
        this.setAssetProgress(asset, Math.min(buffered, 1) * DOWNLOAD_SHARE);
      }
    };

    // The first frame is enough to show something on the screen mesh; the
    // rest keeps streaming while the visitor watches the intro.
    video.addEventListener("loadeddata", finish);
    video.addEventListener("canplaythrough", finish);
    video.addEventListener("error", finish);
    video.addEventListener("progress", onProgress);
    const timeout = setTimeout(finish, VIDEO_TIMEOUT_MS);

    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch((error) => {
        console.log(error);
      });
    }
  }

  setAssetProgress(asset, value) {
    // Never go backwards.
    if (value <= this.progressByAsset[asset.name]) return;
    this.progressByAsset[asset.name] = value;

    let total = 0;
    let weights = 0;
    for (const a of this.assets) {
      const weight = a.weight ?? 1;
      total += this.progressByAsset[a.name] * weight;
      weights += weight;
    }
    this.progress = weights > 0 ? total / weights : 1;
    this.emit("progress", this.progress);
  }

  singleAssetLoaded(asset, file) {
    this.items[asset.name] = file;
    this.loaded++;
    this.setAssetProgress(asset, 1);

    if (this.loaded === this.queue) {
      this.emit("ready");
    }
  }
}
