"use client";

// The uploaded Solstone sound is shared by all foreground notifications.
let audio: HTMLAudioElement | null = null;
let unlocked = false;
let unlocking = false;
let lastPlayed = 0;
function getAudio() {
  if (typeof window === "undefined") return null;
  if (!audio) {
    audio = new Audio("/sounds/notification.mp3");
    audio.preload = "auto";
  }
  return audio;
}
export function unlockNotificationAudio(): void {
  const player = getAudio();
  if (!player || unlocked || unlocking) return;
  unlocking = true;
  player.muted = true;
  void player.play().then(() => {
    player.pause();
    player.currentTime = 0;
    unlocked = true;
  }).catch(() => {}).finally(() => {
    player.muted = false;
    unlocking = false;
  });
}
export function playNotificationTone(): boolean {
  const player = getAudio();
  if (!player || unlocking) return false;
  if (Date.now() - lastPlayed < 1500) return true;
  lastPlayed = Date.now();
  player.muted = false;
  player.currentTime = 0;
  void player.play().then(() => { unlocked = true; }).catch(() => { unlocked = false; });
  return true;
}
