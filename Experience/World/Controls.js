import * as THREE from "three";
import GSAP from "gsap";
import Experience from "../Experience";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { roomScale, originPosition, mobileResetRoomScale } from "../Utils/Manager";
import ASScroll from "@ashthornton/asscroll";
import prefersReducedMotion from "../Utils/motion";

// How much of the remaining distance the page covers each frame when
// scrolled by touch on a phone or tablet: lower glides more, higher follows
// the finger more tightly. (The mouse wheel uses ASScroll's default, 0.075.)
const TOUCH_SCROLL_EASE = 0.1;

export default class Controls {
  constructor() {
    this.experience = new Experience();
    this.scene = this.experience.scene;
    this.sizes = this.experience.sizes;
    this.resources = this.experience.resources;
    this.time = this.experience.time;
    this.camera = this.experience.camera;
    this.actualRoom = this.experience.world.room.actualRoom;
    this.roomChildren = this.experience.world.room.roomChildren;

    this.circleOne = this.experience.world.floor.circleOne;
    this.circleTwo = this.experience.world.floor.circleTwo;
    this.circleThree = this.experience.world.floor.circleThree;

    this.zoom = {
      zoomValue: this.camera.orthographicCamera.zoom,
    };

    // Reduced motion: no easing after the wheel or finger stops, and the room
    // moves only while the page scrolls instead of catching up afterwards.
    this.reduceMotion = prefersReducedMotion();

    GSAP.registerPlugin(ScrollTrigger);
    // Phones resize the window whenever the address bar slides in or out
    // while scrolling. Re-measuring every trigger for that made the room snap
    // at the end of each swipe, so only re-measure for real changes, such as
    // rotating the phone. (Only applies to touch-only devices.)
    ScrollTrigger.config({ ignoreMobileResize: true });

    document.querySelector(".page").style.overflow = "visible";

    // Smooth scrolling everywhere. Phones and tablets used to fall back to
    // plain native scrolling, which felt snappy next to the eased desktop
    // scroll.
    this.setSmoothScroll();
    this.setScrollTrigger();

    // A refresh (window resize, phone rotation) restores the zoom tween
    // without running its onUpdate, which left the camera at zoom 1 when it
    // happened past the Projects section. Re-apply the zoom afterwards.
    ScrollTrigger.addEventListener("refresh", () => this.applyZoom());
  }

  applyZoom() {
    this.camera.orthographicCamera.zoom = this.zoom.zoomValue;
    this.camera.orthographicCamera.updateProjectionMatrix();
  }

  setupASScroll() {
    // https://github.com/ashthornton/asscroll
    // Phones and tablets: touch is the only input. (Laptops with a touch
    // screen also have a mouse and keep the desktop setup.)
    const touchOnly = ScrollTrigger.isTouch === 1;
    const asscroll = new ASScroll({
      disableRaf: true,
      ...(this.reduceMotion ? { ease: 1 } : {}),
      // The browser still does the swiping, with its own momentum; ASScroll
      // eases the page after it, the way it eases the mouse wheel on desktop.
      ...(touchOnly ? { touchScrollType: "transform", touchEase: this.reduceMotion ? 1 : TOUCH_SCROLL_EASE } : {}),
    });

    if (touchOnly) {
      // ASScroll pins the page to the viewport at height 100%. Make it as tall
      // as the viewport gets, so sections aren't cut off at the bottom while
      // the phone's address bar is hidden. Browsers without lvh keep 100%.
      asscroll.containerElement.style.height = "100lvh";
    }

    GSAP.ticker.add(asscroll.update);

    ScrollTrigger.defaults({
      scroller: asscroll.containerElement,
    });

    ScrollTrigger.scrollerProxy(asscroll.containerElement, {
      scrollTop(value) {
        if (arguments.length) {
          asscroll.currentPos = value;
          // ASScroll only moves the page on its next animation frame. When
          // ScrollTrigger refreshes (e.g. after a window resize) it jumps the
          // scroller to 0, measures every trigger, then jumps back, all in the
          // same frame. Without moving the page right away it measures the
          // sections while they are still shifted by the old scroll offset,
          // so every trigger ends up in the wrong place and the room snaps to
          // the wrong size/position. Apply the transform immediately instead.
          asscroll.scrollElements.forEach((el) => {
            el.style.transform = `translate3d(0px, ${-value}px, 0px)`;
          });
          return;
        }
        return asscroll.currentPos;
      },
      getBoundingClientRect() {
        return {
          top: 0,
          left: 0,
          width: window.innerWidth,
          height: window.innerHeight,
        };
      },
      fixedMarkers: true,
    });

    asscroll.on("update", ScrollTrigger.update);
    ScrollTrigger.addEventListener("refresh", () => {
      asscroll.resize();
      // On touch screens the browser's own scroll position drives ASScroll.
      // A refresh (e.g. rotating the phone) puts ASScroll back where it was
      // without moving the browser's scroll, so line the two up again;
      // otherwise the page jumps on the next swipe.
      if (touchOnly) {
        window.scrollTo(0, asscroll.targetPos);
      }
    });

    requestAnimationFrame(() => {
      asscroll.enable({
        newScrollElements: document.querySelectorAll(".gsap-marker-start, .gsap-marker-end, [asscroll]"),
      });
    });
    return asscroll;
  }

  setSmoothScroll() {
    this.asscroll = this.setupASScroll();
  }

  // How long the scroll animations take to catch up with the page (seconds).
  scrub(seconds) {
    return this.reduceMotion ? true : seconds;
  }

  setScrollTrigger() {
    this.scroll = GSAP.matchMedia();
    this.scroll.add(
      {
        isDesktop: `(min-width: 969px)`,
        isMobile: `(max-width: 968px)`,
      },
      (context) => {
        let { isDesktop, isMobile } = context.conditions;

        if (isDesktop) {
          // console.log("Desktop Trigger");
          this.actualRoom.scale.set(roomScale.x, roomScale.y, roomScale.z);
          this.actualRoom.position.set(originPosition.x, originPosition.y, originPosition.z);
          this.camera.orthographicCamera.position.set(0, 5.65, 8.2);
          this.circleTwo.position.x = 1.8;

          //First Section ------------------------------------------
          this.firstMoveTimeline = new GSAP.timeline({
            scrollTrigger: {
              trigger: ".first-move",
              // markers: true,
              start: "top top",
              end: "bottom bottom",
              scrub: this.scrub(0.8),
              invalidateOnRefresh: true,
            },
          }).fromTo(
            this.actualRoom.position,
            { x: 0, y: 0, z: 0 },
            {
              x: () => {
                return this.sizes.width * 0.00125;
              },
            }
          );

          //Second Section ------------------------------------------
          this.secondMoveTimeline = new GSAP.timeline({
            scrollTrigger: {
              trigger: ".second-move",
              // markers: true,
              start: "top top",
              end: "bottom bottom",
              scrub: this.scrub(0.8),
              invalidateOnRefresh: true,
            },
          })
            .to(
              this.zoom,
              {
                zoomValue: 2.5,
                onUpdate: () => this.applyZoom(),
              },
              "second"
            )
            .to(
              this.actualRoom.position,
              {
                x: 0,
              },
              "second"
            );
          //Third Section ------------------------------------------
          this.thirdMoveTimeline = new GSAP.timeline({
            scrollTrigger: {
              trigger: ".third-move",
              // markers: true,
              start: "top top",
              end: "bottom bottom",
              scrub: this.scrub(0.8),
              invalidateOnRefresh: true,
            },
          })
            .to(
              this.camera.orthographicCamera.rotation,
              {
                x: -0.3,
                y: 0,
                z: 0,
              },

              "third"
            )
            .to(
              this.camera.orthographicCamera.position,
              {
                x: -0.85,
                y: 0.5,
                z: 2,
              },
              "third"
            );
        } else if (isMobile) {
          // console.log("Mobile Trigger");

          this.actualRoom.scale.set(mobileResetRoomScale.x, mobileResetRoomScale.y, mobileResetRoomScale.z);
          this.actualRoom.position.set(originPosition.x, originPosition.y, originPosition.z);
          this.camera.orthographicCamera.position.set(0, 5.65, 8.2);

          //First Section ------------------------------------------
          this.MobilefirstMoveTimeline = new GSAP.timeline({
            scrollTrigger: {
              trigger: ".first-move",
              // markers: true,
              start: "top top",
              end: "bottom bottom",
              scrub: this.scrub(0.8),
              // invalidateOnRefresh: true,
            },
            // remove this if I dont want first animation when scrolling
          }).to(this.actualRoom.scale, {
            x: 0.08,
            y: 0.08,
            z: 0.08,
          });
          //Second Section ------------------------------------------
          this.MobilesecondMoveTimeline = new GSAP.timeline({
            scrollTrigger: {
              trigger: ".second-move",
              // markers: true,
              start: "top top",
              end: "bottom bottom",
              scrub: this.scrub(0.8),
              invalidateOnRefresh: true,
            },
          })
            .to(
              this.zoom,
              {
                zoomValue: 2, // 2.5
                onUpdate: () => this.applyZoom(),
              },
              "second"
            )
            .to(
              this.actualRoom.position,
              {
                x: 0.7, // .5
              },
              "second"
            );

          //Third Section ------------------------------------------
          this.MobilethirdMoveTimeline = new GSAP.timeline({
            scrollTrigger: {
              trigger: ".third-move",
              // markers: true,
              start: "top top",
              end: "bottom bottom",
              scrub: this.scrub(0.8),
              invalidateOnRefresh: true,
            },
          })
            .to(
              this.camera.orthographicCamera.rotation,
              {
                x: -0.3,
                y: 0,
                z: 0,
              },

              "third"
            )
            .to(
              this.camera.orthographicCamera.position,
              {
                x: 0.7, // .5
                y: 0.5, // .5
                z: 2, // 0
              },
              "third"
            );
        }
        //  Progress Bar animation ----------------------------------------
        this.sections = document.querySelectorAll(".section");
        this.sections.forEach((section) => {
          this.progressWrapper = section.querySelector(".progress-wrapper");
          this.progressBar = section.querySelector(".progress-bar");
          if (section.classList.contains("right")) {
            GSAP.to(section, {
              borderTopLeftRadius: 650,
              scrollTrigger: {
                trigger: section,
                start: "top bottom",
                end: "top top",
                // markers: true,
                scrub: this.scrub(0.6),
              },
            });
            GSAP.to(section, {
              borderBottomLeftRadius: 650,
              scrollTrigger: {
                trigger: section,
                start: "bottom bottom",
                end: "bottom top",
                // markers: true,
                scrub: this.scrub(0.6),
              },
            });
          } else {
            GSAP.to(section, {
              borderTopRightRadius: 650,
              scrollTrigger: {
                trigger: section,
                start: "top bottom",
                end: "top top",
                // markers: true,
                scrub: this.scrub(0.6),
              },
            });
            GSAP.to(section, {
              borderBottomRightRadius: 650,
              scrollTrigger: {
                trigger: section,
                start: "bottom bottom",
                end: "bottom top",
                // markers: true,
                scrub: this.scrub(0.6),
              },
            });
          }
          GSAP.from(this.progressBar, {
            scaleY: 0,
            scrollTrigger: {
              trigger: section,
              start: "top top",
              end: "bottom bottom",
              scrub: this.scrub(0.5),
              pin: this.progressWrapper,
              pinSpacing: false,
            },
          });
        });

        // Floor Animation ----------------------------------------
        this.firstCircle = new GSAP.timeline({
          scrollTrigger: {
            trigger: ".first-move",
            // markers: true,
            start: "top top",
            end: "bottom bottom",
            scrub: this.scrub(0.8),
            invalidateOnRefresh: true,
          },
        }).to(this.circleOne.scale, {
          x: 3,
          y: 3,
          z: 3,
        });
        //Second Section ------------------------------------------
        this.secondCircle = new GSAP.timeline({
          scrollTrigger: {
            trigger: ".second-move",
            // markers: true,
            start: "top top",
            end: "bottom bottom",
            scrub: this.scrub(0.8),
            invalidateOnRefresh: true,
          },
        }).to(this.circleTwo.scale, {
          x: 3,
          y: 3,
          z: 3,
        });

        //Third Section ------------------------------------------
        this.thirdCircle = new GSAP.timeline({
          scrollTrigger: {
            trigger: ".third-move",
            // markers: true,
            start: "top top",
            end: "bottom bottom",
            scrub: this.scrub(0.8),
            invalidateOnRefresh: true,
          },
        }).to(this.circleThree.scale, {
          x: 3,
          y: 3,
          z: 3,
        });

        // Console Animation --------------------------------------
        this.secondPartTimeline = new GSAP.timeline({
          scrollTrigger: {
            trigger: ".third-move",
            // markers: true,
            start: "center center",
          },
        });

        // Reduced motion: appear at once. (Not 0, which GSAP would apply
        // straight away instead of when the Contact section is reached.)
        const popIn = this.reduceMotion ? 0.01 : 1;

        this.console = GSAP.to(this.roomChildren.Console.scale, {
          x: 1,
          y: 1,
          z: 1,
          ease: "back.out(2)",
          duration: popIn,
        });

        this.hologram = GSAP.to(this.roomChildren.Hologram.scale, {
          x: 1,
          y: 1,
          z: 1,
          duration: popIn,
        });

        this.plane = GSAP.to(this.roomChildren.Plane005.scale, {
          x: 1,
          y: 1,
          z: 1,
          ease: "back.out(2)",
          duration: popIn,
        });

        this.secondPartTimeline.add(this.console, " -= 0.2");
        this.secondPartTimeline.add(this.hologram, " -= 0.1");
        this.secondPartTimeline.add(this.plane, "-= 0.3");
      }
    );
  }

  resize() {}

  update() {}
}
