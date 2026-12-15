type SoundName = "message" | "notification";

const SOUND_URLS: Record<SoundName, string> = {
  message: "/sounds/new-message.mp3",
  notification: "/sounds/notification.wav",
};

const MIN_INTERVAL_MS = 700;

const audioCache = new Map<SoundName, HTMLAudioElement>();
const lastPlayed = new Map<SoundName, number>();

function getAudio(name: SoundName): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;

  let audio = audioCache.get(name);
  if (!audio) {
    audio = new Audio(SOUND_URLS[name]);
    audio.preload = "auto";
    audioCache.set(name, audio);
  }
  return audio;
}

function playSound(name: SoundName): void {
  const audio = getAudio(name);
  if (!audio) return;

  const now = Date.now();
  if (now - (lastPlayed.get(name) ?? 0) < MIN_INTERVAL_MS) return;
  lastPlayed.set(name, now);

  audio.currentTime = 0;
  void audio.play().catch(() => {
    // Browsers can block autoplay until the person interacts with the page.
  });
}

export function playNewMessageSound(): void {
  playSound("message");
}

export function playNotificationSound(): void {
  playSound("notification");
}
