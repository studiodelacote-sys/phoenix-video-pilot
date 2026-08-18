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
          scale: 1.2,
          focalPoint: { x: 52, y: 65 },
        },
      },
      cuts: [
        { at: 0, frame: "main" },
        { at: 1.85, frame: "detail" },
        { at: 3.75, frame: "main" },
      ],
    },
  },
});
