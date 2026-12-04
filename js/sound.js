/*
  클리커 소리 재생 — 팀이 직접 녹음한 소리 (sounds/LICENSE.txt)

  소리 구성
  - 소리 하나 = 폴더 하나: sounds/<id>/press-1~5.mp3(누름) + release.mp3(뗌)
  - 목록·화면 이름·순서는 js/config.js의 SOUNDS. 첫 번째가 기본 소리다.
  - 소리를 바꾸려면 같은 폴더에 같은 이름으로 덮어쓰고, 새 소리를 늘리려면 폴더를 만들고 SOUNDS에 한 줄 더한다.

  재생 방식: 소리 비교 페이지(design/recordings/sound-compare.html)와 같게
  - 녹음 그대로: 음량 1, 재생 속도 1.0. 키마다 속도·음량을 바꾸지 않는다(저소음은 녹음 자체가 절반 음량).
  - 연타가 기계적으로 들리지 않게 속도만 매번 ±0.02 안에서 아주 조금 다르게 한다(비교 페이지와 같음).

  아이폰 무음 모드
  - 첫 소리를 실제로 재생하는 순간에만 오디오 종류를 '재생'(playback)으로 지정한다.
    이 지정은 다른 앱의 음악을 멈출 수 있어서, 페이지를 열 때나 버튼만 눌렀을 때는 하지 않는다.
  - 같은 이유로 소리 장치(AudioContext)도 첫 소리 때 만든다. 파일 받기만 미리 해 둔다.
*/

const PRESS_FILES = ['press-1.mp3', 'press-2.mp3', 'press-3.mp3', 'press-4.mp3', 'press-5.mp3'];
const RELEASE_FILE = 'release.mp3';
const JITTER = 0.04;          // 재생 속도 1 ± 0.02
const PRESS_MAX_WAIT = 250;   // 누름: 해석이 이보다 늦으면 그 소리는 버림(늦게 나는 소리가 더 어색함)
const PREVIEW_MAX_WAIT = 3000; // 미리 듣기: 처음 고른 소리는 파일을 받는 중일 수 있어 더 기다림

// 실패한 항목은 빼고 성공한 것만 남긴다. 파일 하나가 없어도 나머지 소리는 난다.
function settle(promises, label) {
  return Promise.allSettled(promises).then((results) => {
    results
      .filter((r) => r.status === 'rejected')
      .forEach((r) => console.warn(`[sound] ${label} 실패:`, r.reason));
    return results.filter((r) => r.status === 'fulfilled').map((r) => r.value);
  });
}

// cache: 'reload' — 브라우저 캐시를 쓰지 않고 매번 새로 받는다.
// 파일을 바꿨을 때 수정 시각이 예전 그대로여도 새로고침하면 새 소리가 나도록 하기 위해서다.
function fetchBytes(url) {
  return fetch(url, { cache: 'reload' })
    .catch((err) => { throw new Error(`${url}: ${err.message}`); })
    .then((res) => {
      if (!res.ok) throw new Error(`${url} (${res.status})`);
      return res.arrayBuffer();
    });
}

/* ---------- 소리 묶음 (폴더 하나 = 누름 5개 + 뗌 1개). 고를 때 처음 한 번 받는다 ---------- */
const sets = new Map();

function getSet(dir) {
  if (!sets.has(dir)) {
    sets.set(dir, {
      bytes: Promise.all([
        settle(PRESS_FILES.map((f) => fetchBytes(dir + f)), `${dir} 누름 소리 불러오기`),
        settle([fetchBytes(dir + RELEASE_FILE)], `${dir} 뗌 소리 불러오기`),
      ]),
      bufs: null,      // 해석이 끝나면 { press: [...], release }
      decoding: null,
    });
  }
  return sets.get(dir);
}

/* ---------- 상태 ---------- */
let enabled = true;
let current = null;   // 지금 고른 소리 묶음 (main.js가 처음에 기본 소리로 정함)
let ctx = null;
let sessionSet = false;

function decodeSet(set) {
  if (!set.decoding) {
    const decode = (bytes) => new Promise((resolve, reject) => ctx.decodeAudioData(bytes, resolve, reject));
    set.decoding = set.bytes
      .then(([press, release]) => Promise.all([
        settle(press.map(decode), '누름 소리 해석'),
        settle(release.map(decode), '뗌 소리 해석'),
      ]))
      .then(([press, release]) => { set.bufs = { press, release: release[0] || null }; });
  }
  return set.decoding;
}

// 아이폰 무음 모드에서도 소리가 나게: 오디오 종류를 '재생'으로 (iOS 사파리 16.4 이상). 한 번만.
function usePlaybackSession() {
  if (sessionSet) return;
  sessionSet = true;
  try {
    if (navigator.audioSession && navigator.audioSession.type !== 'playback') {
      navigator.audioSession.type = 'playback';
    }
  } catch (e) { /* 지원하지 않는 브라우저: 건너뜀 */ }
}

function startAudio() {
  usePlaybackSession();
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    ctx = new AudioCtx();
  }
  if (ctx.state === 'suspended') ctx.resume();
}

// 일부 모바일 브라우저는 손을 뗄 때만 소리 장치를 깨워 준다. 이미 만들어진 장치만 다시 깨운다.
['pointerup', 'touchend', 'keyup'].forEach((ev) => window.addEventListener(ev, () => {
  if (ctx && ctx.state === 'suspended') ctx.resume();
}, { passive: true, capture: true }));

function play(pick, maxWait) {
  if (!enabled || !current) return;
  startAudio();
  if (!ctx) return;
  const set = current;
  const go = () => {
    const buf = pick(set.bufs);
    if (!buf) return;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = 1 + (Math.random() - 0.5) * JITTER; // 녹음 그대로, 아주 조금만 다르게
    src.connect(ctx.destination);
    src.start();
  };
  if (set.bufs) { go(); return; }
  // 아직 해석 전: 끝나는 대로 재생(늦으면 버림)
  const t = performance.now();
  decodeSet(set).then(() => { if (performance.now() - t < maxWait) go(); });
}

/* ---------- 바깥에서 쓰는 함수 ---------- */

/** 누름 소리 5종 중 무작위 1개 */
export function playPress() {
  play((b) => b.press[Math.floor(Math.random() * b.press.length)], PRESS_MAX_WAIT);
}

/** 뗌 소리 */
export function playRelease() {
  play((b) => b.release, PRESS_MAX_WAIT);
}

/** 소리를 고른 직후 미리 듣기 (누름 소리 1개) */
export function playPreview() {
  play((b) => b.press[Math.floor(Math.random() * b.press.length)], PREVIEW_MAX_WAIT);
}

/** 소리 켜고 끄기. 끄면 어떤 소리도 내지 않고 소리 장치도 만들지 않는다 */
export function setSoundEnabled(on) {
  enabled = on;
}

/** 소리 고르기 ({ dir }, js/config.js SOUNDS). 처음 고른 소리는 이때 파일을 받는다 */
export function setSound({ dir }) {
  current = getSet(dir);
  if (ctx) decodeSet(current);
}
