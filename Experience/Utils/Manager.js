import * as THREE from "three/webgpu";

const roomScale = {
  x: 0.11,
  y: 0.11,
  z: 0.11,
};

// original scale was .08
const mobileResetRoomScale = {
  x: 0.065,
  y: 0.065,
  z: 0.065,
};

const originPosition = {
  x: 0,
  y: 0,
  z: 0,
};

// The colours below were picked when three.js used colours written in code
// as they are. It now reads them as sRGB, like CSS does, and converts them,
// which makes them darker and more saturated. Marking them as linear keeps
// them the way they were chosen.
const linearColor = (hex) => new THREE.Color().setHex(hex, THREE.LinearSRGBColorSpace);

// Decay 1: the falloff these lights were tuned with. three.js now defaults
// to 2, which makes them much brighter up close and dimmer across the room.
const lampLight = new THREE.PointLight(linearColor(0xff7b19), 0, 0, 1);
// lampLight.name = "lampLight";
lampLight.position.set(-4.45, 9.35, -7.5);

const lavaLight = new THREE.PointLight(linearColor(0x4eaee7), 0, 0, 1);
// lavaLight.name = "lavaLight";
lavaLight.position.set(8.6, 7.3, -2.5);

const circleGeometry = new THREE.CircleGeometry(5, 64);
const circleMaterialOne = new THREE.MeshStandardMaterial({ color: linearColor(0x9fd3c7) });
const circleMaterialTwo = new THREE.MeshStandardMaterial({ color: linearColor(0x385170) });
const circlematerialThree = new THREE.MeshStandardMaterial({ color: linearColor(0x142d4c) });

export {
  roomScale,
  mobileResetRoomScale,
  originPosition,
  linearColor,
  lampLight,
  lavaLight,
  circleGeometry,
  circleMaterialOne,
  circleMaterialTwo,
  circlematerialThree,
};
