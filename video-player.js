export class PhoenixVideoPlayer {
  constructor(video, config) {
    this.video = video;
    this.config = this.validate(config);
    this.activeFrame = null;
    this.animationFrame = null;

    this.tick = this.tick.bind(this);
    this.updateFrame = this.updateFrame.bind(this);
    this.startSync = this.startSync.bind(this);
    this.stopSync = this.stopSync.bind(this);

    this.configureVideo();
  }

  validate(config) {
    if (!config?.src || !config?.cycleDuration || !config?.frames) {
      throw new Error("Configuration vidéo PHOENIX incomplète.");
    }

    const mainFrame = config.mainFrame || "main";
    if (!config.frames[mainFrame]) {
      throw new Error(`Le cadrage principal « ${mainFrame} » est introuvable.`);
    }

    const cuts = [...(config.cuts || [])].sort((a, b) => a.at - b.at);
    for (const cut of cuts) {
      if (!config.frames[cut.frame]) throw new Error(`Cadrage inconnu dans les cuts : ${cut.frame}.`);
      if (cut.at < 0 || cut.at >= config.cycleDuration) {
        throw new Error("Un cut doit se situer à l’intérieur du cycle, jamais sur son raccord.");
      }
    }
    if (cuts.length && cuts.at(-1).frame !== mainFrame) {
      throw new Error("Le dernier cut du cycle doit restaurer le cadrage principal.");
    }

    return { ...config, mainFrame, cuts };
  }

  configureVideo() {
    this.video.src = this.config.src;
    this.video.loop = true;
    this.video.muted = true;
    this.video.playsInline = true;
    this.video.preload = "auto";
    this.applyFrame(this.config.mainFrame);

    this.video.addEventListener("play", this.startSync);
    this.video.addEventListener("pause", this.stopSync);
    this.video.addEventListener("ended", this.stopSync);
    this.video.addEventListener("seeking", this.updateFrame);
    this.video.addEventListener("timeupdate", this.updateFrame);
  }

  play() {
    return this.video.play();
  }

  pause() {
    this.video.pause();
  }

  get paused() {
    return this.video.paused;
  }

  startSync() {
    cancelAnimationFrame(this.animationFrame);
    this.tick();
  }

  stopSync() {
    cancelAnimationFrame(this.animationFrame);
    this.animationFrame = null;
  }

  tick() {
    this.updateFrame();
    if (!this.video.paused) this.animationFrame = requestAnimationFrame(this.tick);
  }

  updateFrame() {
    const cycleTime = this.video.currentTime % this.config.cycleDuration;
    let nextFrame = this.config.mainFrame;

    for (const cut of this.config.cuts) {
      if (cut.at > cycleTime) break;
      nextFrame = cut.frame;
    }

    this.applyFrame(nextFrame);
  }

  applyFrame(frameId) {
    if (frameId === this.activeFrame) return;
    const frame = this.config.frames[frameId];
    const focalPoint = frame.focalPoint || { x: 50, y: 50 };

    this.video.style.setProperty("--frame-scale", frame.scale ?? 1);
    this.video.style.setProperty("--frame-origin-x", `${focalPoint.x}%`);
    this.video.style.setProperty("--frame-origin-y", `${focalPoint.y}%`);
    this.video.dataset.frame = frameId;
    this.activeFrame = frameId;
  }
}
