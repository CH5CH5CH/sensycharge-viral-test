// 노트북 클릭커: 열기 → 스페이스바 누르기 → LINK_AT번째 앱 연결 링크 → 전원으로 끄고 닫기
// 동작·시간 값은 기준 시안(design/laptop-clicker.html) 그대로다.

import { APP_URL, COPY, LINK_AT } from './config.js';
import { createPressCounter } from './press-counter.js';
import { ensureAudio, playPress, playRelease } from './sound.js';
import { guardDoubleTapZoom } from './double-tap-guard.js';

const $ = (id) => document.getElementById(id);
const laptop = $('laptop');
const space = $('space');
const power = $('power');
const lidOuter = $('lidOuter');
const hint = $('hint');
const countEl = $('count');
const appLink = $('appLink');
const caption = $('caption');

/* ---------- 임시 문구·주소 채우기 (js/config.js) ---------- */
document.querySelectorAll('[data-copy]').forEach((el) => {
  const text = COPY[el.dataset.copy];
  if (text != null) el.textContent = text;
});
appLink.href = APP_URL;

/* ---------- 상태: closed → opening → on → shutting → closing → closed ---------- */
let state = 'closed';

/* ---------- 클릭 수 (js/press-counter.js) ---------- */
const counter = createPressCounter();
window.getPressCount = counter.get; // 브라우저 콘솔에서 확인용

// 횟수 → 화면 숫자
counter.onChange((count, reason) => {
  if (reason === 'reset') {
    laptop.classList.remove('has-pressed');
    countEl.textContent = '0';
    countEl.hidden = true;
    hint.hidden = false;
    return;
  }
  laptop.classList.add('has-pressed');
  hint.hidden = true;
  countEl.hidden = false;
  countEl.textContent = count;
  countEl.classList.remove('bump');
  void countEl.offsetWidth; // 애니메이션을 처음부터 다시 재생
  countEl.classList.add('bump');
});

// 횟수 → 앱 연결 링크
counter.onChange((count, reason) => {
  if (reason === 'reset') laptop.classList.remove('show-link');
  else if (count === LINK_AT) laptop.classList.add('show-link');
});

/* ---------- 열기 / 끄기 ---------- */
function open() {
  if (state !== 'closed') return;
  state = 'opening';
  laptop.classList.add('is-open');
  caption.style.opacity = 0;
  setTimeout(() => {
    laptop.classList.add('is-on');
    state = 'on';
  }, 650);
}

function shutDown() {
  if (state !== 'on') return;
  state = 'shutting';
  laptop.classList.add('is-shutting');
  setTimeout(() => {
    laptop.classList.remove('is-on');
    state = 'closing';
    laptop.classList.remove('is-open'); // 화면 꺼진 뒤 덮개 닫힘
    setTimeout(reset, 950);
  }, 520);
}

function reset() {
  laptop.classList.remove('is-shutting');
  counter.reset();
  caption.style.opacity = 1;
  state = 'closed';
}

lidOuter.addEventListener('click', open);

/* ---------- 키 누르기 ---------- */
function bindKey(el, onPress, rate, gain) {
  let down = false;
  const press = () => {
    if (state !== 'on' || down) return false;
    down = true;
    el.classList.add('is-down');
    ensureAudio();
    playPress(gain, rate);
    if (navigator.vibrate) navigator.vibrate(10);
    onPress();
    return true;
  };
  const release = () => {
    if (!down) return;
    down = false;
    el.classList.remove('is-down');
    playRelease(gain * 0.8, rate);
  };
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); press(); });
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  return { press, release };
}

// 스페이스바: 조금 낮고 묵직하게
const spaceKey = bindKey(space, () => counter.increment(), 0.84, 1.1);

bindKey(power, () => {}, 1.0, 0.9);
power.addEventListener('pointerup', () => shutDown());

// 모바일 두 번 탭 확대 막기 (js/double-tap-guard.js)
guardDoubleTapZoom([space, power]);

// PC: 실제 스페이스바 (꾹 누름 반복 입력 무시), 닫혀 있으면 Enter/스페이스로 열기
window.addEventListener('keydown', (e) => {
  if (e.key !== ' ' && e.key !== 'Enter') return;
  e.preventDefault();
  if (state === 'closed') { open(); return; }
  if (e.key === ' ' && !e.repeat) spaceKey.press();
});
window.addEventListener('keyup', (e) => { if (e.key === ' ') spaceKey.release(); });

window.addEventListener('contextmenu', (e) => e.preventDefault());
