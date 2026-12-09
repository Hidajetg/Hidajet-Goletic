"use client";

// A single soft 432 Hz sine tone for all in-app notifications.
let audio: HTMLAudioElement | null = null;
let unlocked = false;
let unlocking: Promise<void> | null = null;
let lastPlayed = 0;
let playback: Promise<boolean> | null = null;
function toneUrl(): string {
  const rate = 24000, samples = Math.round(rate * 0.65);
  const bytes = new Uint8Array(44 + samples * 2);
  const v = new DataView(bytes.buffer);
  const ascii = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) bytes[offset+i] = value.charCodeAt(i);
  };
  ascii(0,"RIFF"); v.setUint32(4,bytes.length-8,true); ascii(8,"WAVE");
  ascii(12,"fmt "); v.setUint32(16,16,true); v.setUint16(20,1,true);
  v.setUint16(22,1,true); v.setUint32(24,rate,true); v.setUint32(28,rate*2,true);
  v.setUint16(32,2,true); v.setUint16(34,16,true);
  ascii(36,"data"); v.setUint32(40,samples*2,true);
  for (let i=0;i<samples;i++) {
    const t=i/rate;
    const envelope=Math.min(1,t/0.055)*Math.max(0,Math.min(1,(0.65-t)/0.28));
    v.setInt16(44+i*2,Math.round(32767*0.24*envelope*Math.sin(2*Math.PI*432*t)),true);
  }
  let binary="";
  for (let i=0;i<bytes.length;i++) binary+=String.fromCharCode(bytes[i]);
  return "data:audio/wav;base64,"+btoa(binary);
}
function getAudio() {
  if (typeof window === "undefined") return null;
  if (!audio) {
    audio = new Audio(toneUrl());
    audio.preload = "auto";
  }
  return audio;
}
export function unlockNotificationAudio(): void {
  const player=getAudio();
  if (!player || unlocked || unlocking || playback) return;
  player.muted=true;
  unlocking=player.play().then(()=>{
    player.pause(); player.currentTime=0; unlocked=true;
  }).catch(()=>{}).finally(()=>{player.muted=false;unlocking=null;});
}
export async function playNotificationToneAsync(): Promise<boolean> {
  const player=getAudio();
  if (!player) return false;
  if (unlocking) await unlocking;
  if (playback) return playback;
  if (Date.now()-lastPlayed<1500) return true;
  player.muted=false; player.currentTime=0;
  playback=player.play().then(()=>{
    unlocked=true;lastPlayed=Date.now();return true;
  }).catch(()=>{unlocked=false;return false;}).finally(()=>{playback=null;});
  return playback;
}
export function playNotificationTone(): boolean {
  if (typeof window === "undefined") return false;
  void playNotificationToneAsync();
  return true;
}
