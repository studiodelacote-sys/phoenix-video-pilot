export const MOVEMENTS = Object.freeze({
  squatChair: {
    id: "squatChair",
    name: "Squat vers chaise",
    video: {
      src: "assets/PixVerse_V6_Transition_1080P_PHXCoach_effectue.mp4",
      cycleDuration: 5.041667,
      mainFrame: "main",
      frames: {
        main: {
          scale: 1,
          focalPoint: { x: 50, y: 50 },
        },
        detail: {
          scale: 1.55,
          focalPoint: { x: 53, y: 106 },
        },
      },
      cameraEvents: [
        {
          at: 50,
          frame: "detail",
          alignAtVideoCycleTime: 1.85,
          duration: 1.9,
          returnFrame: "main",
        },
      ],
    },
  },
});
