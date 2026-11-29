// Browser microphone helpers.
// Each clip is a standalone recording (recorder restarted per clip), so every
// upload is a complete file the speech API can read. A loudness meter lets us
// skip silent clips without uploading them.

export type Clip = { blob: Blob; seconds: number; peak: number };

export function pickMime(): string {
  const options = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  for (const m of options) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) return m;
  }
  return '';
}

export async function openMic(): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('This browser cannot use the microphone. Open the app in Chrome.');
  }
  return navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
}

export function closeMic(stream: MediaStream | null) {
  stream?.getTracks().forEach((t) => t.stop());
}

/** Peak RMS (0..1) meter on a stream. Call read() to get the peak since the last reset. */
export function meter(stream: MediaStream) {
  const AC: typeof AudioContext =
    window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AC();
  // Some phones create the context "suspended"; a silent meter would skip every clip.
  ctx.resume().catch(() => {});
  const src = ctx.createMediaStreamSource(stream);
  const an = ctx.createAnalyser();
  an.fftSize = 2048;
  src.connect(an);
  const buf = new Float32Array(an.fftSize);
  let peak = 0;
  let level = 0;
  const timer = window.setInterval(() => {
    an.getFloatTimeDomainData(buf);
    let sum = 0;
    for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
    level = Math.sqrt(sum / buf.length);
    if (level > peak) peak = level;
  }, 100);
  return {
    level: () => level,
    takePeak: () => {
      const p = peak;
      peak = 0;
      return p;
    },
    close: () => {
      window.clearInterval(timer);
      ctx.close().catch(() => {});
    },
  };
}

/**
 * Records one clip from an open stream. Resolves when stop() is called or maxSec passes.
 */
export function recordClip(stream: MediaStream, maxSec: number) {
  const mime = pickMime();
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  const chunks: Blob[] = [];
  const started = performance.now();
  let timer = 0;
  const done = new Promise<{ blob: Blob; seconds: number }>((resolve, reject) => {
    rec.ondataavailable = (e) => {
      if (e.data && e.data.size) chunks.push(e.data);
    };
    rec.onstop = () => {
      window.clearTimeout(timer);
      resolve({
        blob: new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' }),
        seconds: Math.min(maxSec, (performance.now() - started) / 1000),
      });
    };
    rec.onerror = () => reject(new Error('Recording failed'));
  });
  rec.start();
  timer = window.setTimeout(() => {
    if (rec.state !== 'inactive') rec.stop();
  }, maxSec * 1000);
  return {
    done,
    stop: () => {
      if (rec.state !== 'inactive') rec.stop();
    },
  };
}

export const SILENCE_PEAK = 0.015;

/**
 * Turn-taking for conversation: records until the speaker has talked and then gone
 * quiet for `quietSec`, or until `maxSec`. If nobody speaks within `waitSec`, stops early.
 * Returns heardSpeech=false when nothing loud enough was said.
 */
export function recordTurn(
  stream: MediaStream,
  level: () => number,
  opts = { maxSec: 15, quietSec: 1.4, waitSec: 8 },
) {
  const clip = recordClip(stream, opts.maxSec);
  const t0 = performance.now();
  let spoke = false;
  let lastLoud = t0;
  const timer = window.setInterval(() => {
    const now = performance.now();
    if (level() > SILENCE_PEAK * 1.5) {
      spoke = true;
      lastLoud = now;
    }
    if (spoke && now - lastLoud > opts.quietSec * 1000) clip.stop();
    if (!spoke && now - t0 > opts.waitSec * 1000) clip.stop();
  }, 100);
  return {
    stop: clip.stop,
    done: clip.done.then((r) => {
      window.clearInterval(timer);
      return { ...r, heardSpeech: spoke };
    }),
  };
}
