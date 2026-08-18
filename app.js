import { MOVEMENTS } from "./movements.js";
import { PhoenixVideoPlayer } from "./video-player.js";

const STATES = Object.freeze({
  PREVIEW: "preview",
  COUNTDOWN: "countdown",
  EXERCISE: "exercise",
  EXERCISE_END: "exerciseEnd",
  NEXT_EXERCISE: "nextExercise",
});

const PREVIEW_DURATION_MS = 5000;
const COUNTDOWN_FROM = 5;
const EXERCISE_DURATION_MS = 100_000;

const session = [
  { name: "Mobilité", status: "done" },
  { name: "Échauffement", status: "done" },
  { name: "Activation", status: "done" },
  { name: "Préparation", status: "done" },
  { name: "Squat vers chaise", status: "current" },
  { name: "Exercice 6", status: "future" },
  { name: "Exercice 7", status: "future" },
  { name: "Exercice 8", status: "future" },
  { name: "Exercice 9", status: "future" },
  { name: "Exercice 10", status: "future" },
  { name: "Retour au calme", status: "future" },
];

class PhoenixSession {
  constructor(root, videoPlayer, elements) {
    this.root = root;
    this.videoPlayer = videoPlayer;
    this.elements = elements;
    this.state = STATES.PREVIEW;
    this.transitionTimer = null;
    this.countdownTimer = null;
    this.exerciseFrame = null;
    this.remainingMs = EXERCISE_DURATION_MS;
    this.lastTickAt = null;
    this.paused = false;
  }

  start() {
    this.setState(STATES.PREVIEW);
    const playback = this.videoPlayer.play();
    if (playback) playback.catch(() => document.addEventListener("pointerdown", () => this.videoPlayer.play(), { once: true }));
    this.transitionTimer = window.setTimeout(() => this.startCountdown(), PREVIEW_DURATION_MS);
  }

  startCountdown() {
    this.setState(STATES.COUNTDOWN);
    let value = COUNTDOWN_FROM;
    this.elements.countdown.textContent = value;
    this.countdownTimer = window.setInterval(() => {
      value -= 1;
      if (value === 0) {
        window.clearInterval(this.countdownTimer);
        this.startExercise();
        return;
      }
      this.elements.countdown.textContent = value;
    }, 1000);
  }

  startExercise() {
    this.setState(STATES.EXERCISE);
    this.remainingMs = EXERCISE_DURATION_MS;
    this.lastTickAt = performance.now();
    this.videoPlayer.resetExerciseCamera();
    this.updateTimerDisplay();
    this.exerciseFrame = requestAnimationFrame((now) => this.tick(now));
  }

  tick(now) {
    if (this.state !== STATES.EXERCISE || this.paused) return;
    this.remainingMs = Math.max(0, this.remainingMs - (now - this.lastTickAt));
    this.lastTickAt = now;
    this.videoPlayer.setExerciseElapsedTime((EXERCISE_DURATION_MS - this.remainingMs) / 1000);
    this.updateTimerDisplay();
    if (this.remainingMs > 0) this.exerciseFrame = requestAnimationFrame((time) => this.tick(time));
  }

  updateTimerDisplay() {
    const totalSeconds = Math.ceil(this.remainingMs / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    this.elements.time.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    this.elements.progress.style.width = `${(this.remainingMs / EXERCISE_DURATION_MS) * 100}%`;
  }

  togglePause() {
    if (this.state !== STATES.EXERCISE) return;
    this.paused = !this.paused;
    this.elements.pauseButton.classList.toggle("is-paused", this.paused);
    this.elements.pauseButton.setAttribute("aria-label", this.paused ? "Reprendre" : "Pause");
    if (this.paused) {
      cancelAnimationFrame(this.exerciseFrame);
      this.videoPlayer.pause();
    } else {
      this.videoPlayer.play();
      this.lastTickAt = performance.now();
      this.exerciseFrame = requestAnimationFrame((now) => this.tick(now));
    }
  }

  setState(nextState) {
    if (!Object.values(STATES).includes(nextState)) return;
    this.state = nextState;
    this.root.dataset.state = nextState;
  }
}

function renderProgress(items) {
  const container = document.querySelector(".segments");
  container.replaceChildren(...items.map((item) => {
    const segment = document.createElement("span");
    segment.className = `segment ${item.status}`;
    segment.title = item.name;
    segment.setAttribute("aria-label", `${item.name} — ${item.status}`);
    return segment;
  }));
}

const app = document.querySelector(".app");
const video = document.querySelector(".scene");
const pauseButton = document.querySelector('[data-action="pause"]');
const currentMovement = MOVEMENTS.squatChair;
document.querySelector("h1").textContent = currentMovement.name;
video.setAttribute("aria-label", `Démonstration : ${currentMovement.name}`);
const videoPlayer = new PhoenixVideoPlayer(video, currentMovement.video);
const phoenixSession = new PhoenixSession(app, videoPlayer, {
  countdown: document.querySelector("[data-countdown]"),
  time: document.querySelector("[data-time-remaining]"),
  progress: document.querySelector("[data-time-progress]"),
  pauseButton,
});
renderProgress(session);
phoenixSession.start();

pauseButton.addEventListener("click", () => phoenixSession.togglePause());

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("service-worker.js"));
}

// Point d'extension V0.2 : un coach audio indépendant pourra se synchroniser
// sur les transitions de PhoenixSession sans modifier la piste vidéo.
