export class PhoenixVideoPlayer {
  constructor(video, config) {
    this.video = video;
    this.config = this.validate(config);
    this.activeFrame = null;
    this.videoCycleTime = 0;
    this.exerciseElapsedTime = 0;
    this.previousVideoCycleTime = 0;
    this.activeCameraEvent = null;
    this.cameraEventStates = [];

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

    const cameraEvents = (config.cameraEvents || [])
      .map((event) => ({ ...event, duration: event.duration ?? 0 }))
      .sort((a, b) => a.at - b.at);
    for (const event of cameraEvents) {
      if (!config.frames[event.frame]) throw new Error(`Cadrage inconnu dans les événements caméra : ${event.frame}.`);
      if (event.returnFrame && !config.frames[event.returnFrame]) {
        throw new Error(`Cadrage de retour inconnu : ${event.returnFrame}.`);
      }
      if (event.at < 0 || event.duration < 0) {
        throw new Error("Le moment et la durée d’un événement caméra doivent être positifs.");
      }
      if (event.alignAtVideoCycleTime != null && (event.alignAtVideoCycleTime < 0 || event.alignAtVideoCycleTime >= config.cycleDuration)) {
        throw new Error("L’alignement d’un événement caméra doit se situer à l’intérieur du cycle vidéo.");
      }
    }

    return { ...config, mainFrame, cameraEvents };
  }

  configureVideo() {
    this.video.src = this.config.src;
    this.video.loop = true;
    this.video.muted = true;
    this.video.playsInline = true;
    this.video.preload = "auto";
    this.applyFrame(this.config.mainFrame);
  }

  play() {
    return this.video.play();
  }

  pause() {
    this.video.pause();
  }

  resetExerciseCamera() {
    this.exerciseElapsedTime = 0;
    this.videoCycleTime = this.video.currentTime % this.config.cycleDuration;
    this.previousVideoCycleTime = this.videoCycleTime;
    this.activeCameraEvent = null;
    this.cameraEventStates = this.config.cameraEvents.map((event) => ({ event, status: "pending" }));
    this.applyFrame(this.config.mainFrame);
  }

  setExerciseElapsedTime(elapsedSeconds) {
    this.exerciseElapsedTime = elapsedSeconds;
    this.videoCycleTime = this.video.currentTime % this.config.cycleDuration;

    if (this.activeCameraEvent && elapsedSeconds >= this.activeCameraEvent.endsAt) {
      const returnFrame = this.activeCameraEvent.event.returnFrame;
      if (returnFrame) this.applyFrame(returnFrame);
      this.activeCameraEvent.state.status = "done";
      this.activeCameraEvent = null;
    }

    if (!this.activeCameraEvent) {
      const pending = this.cameraEventStates.find(({ event, status }) => status === "pending" && elapsedSeconds >= event.at);
      if (pending && this.hasReachedAlignment(pending.event.alignAtVideoCycleTime)) {
        pending.status = "active";
        this.applyFrame(pending.event.frame);
        this.activeCameraEvent = {
          event: pending.event,
          state: pending,
          endsAt: elapsedSeconds + pending.event.duration,
        };
      }
    }

    this.previousVideoCycleTime = this.videoCycleTime;
  }

  hasReachedAlignment(alignment) {
    if (alignment == null) return true;
    if (this.previousVideoCycleTime <= this.videoCycleTime) {
      return this.previousVideoCycleTime < alignment && alignment <= this.videoCycleTime;
    }
    return alignment > this.previousVideoCycleTime || alignment <= this.videoCycleTime;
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
