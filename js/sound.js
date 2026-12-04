/*
  청축(Cherry MX Blue) 녹음 재생
  출처: github.com/tplai/kbsim (src/assets/audio/mxblue, commit ba103f3), MIT License, Copyright (c) Thomas Lai
  라이선스 원문: sounds/LICENSE.txt

  소리 바꾸기
  - sounds/ 안의 mp3를 같은 이름의 다른 파일로 덮어쓰면 새로고침 후 바뀐다.
  - 누름 소리 개수를 늘리거나 줄이려면 PRESS_FILES 목록만 고친다.
*/

const PRESS_FILES = [
  'sounds/press-1.mp3',
  'sounds/press-2.mp3',
  'sounds/press-3.mp3',
  'sounds/press-4.mp3',
  'sounds/press-5.mp3',
];
const RELEASE_FILE = 'sounds/release.mp3';

// 실패한 항목은 빼고 성공한 것만 남긴다. 파일 하나가 없어도 나머지 소리는 난다.
function settle(promises, label) {
  return Promise.allSettled(promises).then((results) => {
    results
      .filter((r) => r.status === 'rejected')
      .forEach((r) => console.warn(`[sound] ${label} 실패:`, r.reason));
    return results.filter((r) => r.status === 'fulfilled').map((r) => r.value);
  });
}

// 파일은 페이지를 열 때 미리 받아 둔다.
// cache: 'reload' — 브라우저 캐시를 쓰지 않고 매번 새로 받는다(6개 합쳐 약 12KB).
// 파일을 바꿨을 때 수정 시각이 예전 그대로여도 새로고침하면 새 소리가 나도록 하기 위해서다.
function fetchBytes(url) {
  return fetch(url, { cache: 'reload' })
    .catch((err) => { throw new Error(`${url}: ${err.message}`); })
    .then((res) => {
      if (!res.ok) throw new Error(`${url} (${res.status})`);
      return res.arrayBuffer();
    });
}
const pressBytes = settle(PRESS_FILES.map(fetchBytes), '누름 소리 불러오기');
const releaseBytes = settle([fetchBytes(RELEASE_FILE)], '뗌 소리 불러오기');

let ctx = null;
let pressBufs = [];
let releaseBuf = null;
let decoding = null;

function decode(bytes) {
  return new Promise((resolve, reject) => ctx.decodeAudioData(bytes, resolve, reject));
}

// 모바일은 사용자가 화면을 만진 뒤에만 소리를 허용하므로, 첫 입력 때 소리 장치를 연다.
export function ensureAudio() {
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    ctx = new AudioCtx();
  }
  if (ctx.state === 'suspended') ctx.resume();
  if (!decoding) {
    decoding = Promise.all([
      pressBytes
        .then((list) => settle(list.map(decode), '누름 소리 해석'))
        .then((bufs) => { pressBufs = bufs; }),
      releaseBytes
        .then((list) => settle(list.map(decode), '뗌 소리 해석'))
        .then((bufs) => { releaseBuf = bufs[0] || null; }),
    ]);
  }
}

function play(buf, gain, rate) {
  if (!ctx || !buf) return;
  const src = ctx.createBufferSource();
  const g = ctx.createGain();
  src.buffer = buf;
  src.playbackRate.value = rate + (Math.random() - 0.5) * 0.05; // 매번 미세하게 다르게
  g.gain.value = gain;
  src.connect(g).connect(ctx.destination);
  src.start();
}

/** 누름 소리 5종 중 무작위 1개 */
export function playPress(gain, rate) {
  play(pressBufs[Math.floor(Math.random() * pressBufs.length)], gain, rate);
}

/** 뗌 소리 */
export function playRelease(gain, rate) {
  play(releaseBuf, gain, rate);
}

// 첫 터치·키 입력 전에 미리 열어 두기
['pointerdown', 'keydown'].forEach((ev) =>
  window.addEventListener(ev, ensureAudio, { once: true, capture: true }));
