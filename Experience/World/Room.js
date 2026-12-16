import * as THREE from "three/webgpu";
import Experience from "../Experience";
import GSAP from "gsap";
import { roomScale, lampLight, lavaLight, linearColor } from "../Utils/Manager";

export default class Room {
  constructor() {
    this.experience = new Experience();
    this.scene = this.experience.scene;
    this.resources = this.experience.resources;
    this.time = this.experience.time;
    this.room = this.resources.items.room;
    this.actualRoom = this.room.scene;
    this.theme = this.experience.theme;
    this.roomChildren = {};

    this.lerp = {
      current: 0,
      target: 0,
      ease: 0.1,
    };

    this.setModel();
    this.setAnimation();
    this.onMouseMovement();
  }

  setModel() {
    this.actualRoom.children.forEach((mesh) => {
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      if (mesh instanceof THREE.Group) {
        mesh.children.forEach((groupChild) => {
          groupChild.castShadow = true;
          groupChild.receiveShadow = true;
        });
      }

      if (mesh.name === "Hologram") {
        // See-through without "transmission" (see useCheapGlass below).
        mesh.material = new THREE.MeshStandardMaterial({
          color: linearColor(0x4eaee7),
          metalness: 0.575,
          roughness: 0.8,
          transparent: true,
          opacity: 0.75,
        });
        mesh.scale.set(0, 0, 0);
      }

      // console.log(mesh);
      if (mesh.name === "wideScreen") {
        mesh.children[0].material = new THREE.MeshBasicMaterial({
          map: this.resources.items.screen,
        });
      }

      // ----------------------------SEETING mesh SCALE TO 0 TO SEE CUBE
      mesh.scale.set(0, 0, 0);
      if (mesh.name === "Roomcube") {
        // mesh.scale.set(1, 1, 1);
        mesh.position.set(0, -2.5, 0);
      }

      this.roomChildren[mesh.name] = mesh;
    });

    this.useCheapGlass();

    this.scene.add(this.actualRoom);
    this.actualRoom.attach(lampLight);
    this.actualRoom.attach(lavaLight);
    this.actualRoom.scale.set(roomScale.x, roomScale.y, roomScale.z);
  }

  // Glass from Blender arrives with "transmission", which makes three.js
  // draw the whole room a second time, every frame, just to show what is
  // behind the glass. Tinting what is already drawn behind it with the
  // glass's colour looks the same and costs nothing extra.
  useCheapGlass() {
    this.actualRoom.traverse((child) => {
      if (child.isMesh && child.material.transmission > 0) {
        child.material = new THREE.MeshBasicMaterial({
          color: child.material.color,
          blending: THREE.MultiplyBlending,
          // three.js only multiplies with premultiplied alpha. The glass is
          // fully opaque, so this changes nothing else.
          premultipliedAlpha: true,
          transparent: true,
          depthWrite: false,
          toneMapped: false,
        });
      }
    });

    // The lava inside the lava lamp is drawn after its glass so that it
    // keeps glowing instead of being tinted along with the wall behind it.
    const lava = this.roomChildren.Bloops001;
    if (lava) {
      lava.traverse((child) => {
        if (child.isMesh) {
          child.material.transparent = true;
          child.renderOrder = 1;
        }
      });
    }
  }

  setAnimation() {
    this.mixer = new THREE.AnimationMixer(this.actualRoom);

    this.lamp = this.mixer.clipAction(this.room.animations[0]);
    this.terrain = this.mixer.clipAction(this.room.animations[1]);
    this.spaceShip = this.mixer.clipAction(this.room.animations[2]);

    this.lamp.play();
    this.terrain.play();
    this.spaceShip.play();
  }

  onMouseMovement() {
    window.addEventListener("mousemove", (e) => {
      this.rotation = ((e.clientX - window.innerWidth / 2) * 2) / window.innerWidth;
      this.lerp.target = this.rotation * 0.1;
    });
  }

  lightsOn(theme) {
    if (theme === "dark") {
      lampLight.intensity = 0.8;
      lavaLight.intensity = 0.5;
    } else {
      lampLight.intensity = 0;
      lavaLight.intensity = 0;
    }
  }

  resize() {}

  update() {
    this.lerp.current = GSAP.utils.interpolate(this.lerp.current, this.lerp.target, this.lerp.ease);

    this.actualRoom.rotation.y = this.lerp.current;

    this.mixer.update(this.time.delta * 0.0008);
    // this.mixerPlane.update(this.time.delta * 0.005);
  }
}
