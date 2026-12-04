// 클리커: 노트북·엔터 두 모드, 모드별 횟수, LINK_AT 이상이면 아래 연결 영역
// 동작·시간 값은 기준 시안(design/sensycharge-clicker.html) 그대로다. 규칙: docs/spec.md

import { APP_URL, COPY, LINK_AT, SOUNDS } from './config.js';
import { createPressCounter } from './press-counter.js';
import { playPress, playRelease, playPreview, setSoundEnabled, setSound } from './sound.js';
import { loadFlag, saveFlag } from './settings.js';
import { guardDoubleTapZoom } from './double-tap-guard.js';

const $ = (id) => document.getElementById(id);
const laptop = $('laptop');
const space = $('space');
const power = $('power');
const lidOuter = $('lidOuter');
const enterKey = $('enter');
const enterHits = [...enterKey.querySelectorAll('.hit')];
const cta = $('cta');
const caption = $('caption');
const view = {
  laptop: { obj: $('objLaptop'), hint: $('hintLaptop'), count: $('countLaptop') },
  enter: { obj: $('objEnter'), hint: $('hintEnter'), count: $('countEnter'), reset: $('resetEnter') },
};

/* ---------- 임시 문구·주소 채우기 (js/config.js) ---------- */
document.querySelectorAll('[data-copy]').forEach((el) => {
  const text = COPY[el.dataset.copy];
  if (text != null) el.textContent = text;
});
$('appLink').href = APP_URL;

/* ---------- 상태 ---------- */
let mode = 'laptop';
let laptopState = 'closed';   // closed → opening → on → shutting → closing → closed
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 횟수: 모드마다 따로 (js/press-counter.js) ---------- */
const counters = { laptop: createPressCounter(), enter: createPressCounter() };
window.getPressCount = (m) => counters[m || mode].get(); // 브라우저 콘솔에서 확인용

// 연결 영역: 지금 보고 있는 모드의 횟수 기준
function updateCta() {
  const on = counters[mode].get() >= LINK_AT;
  cta.classList.toggle('is-on', on);
  cta.setAttribute('aria-hidden', String(!on));
}

for (const m of ['laptop', 'enter']) {
  const v = view[m];
  counters[m].onChange((count, reason) => {
    v.count.textContent = count;
    v.count.hidden = count === 0;
    v.hint.hidden = count > 0;
    if (v.reset) v.reset.hidden = count === 0;
    if (m === 'laptop') laptop.classList.toggle('has-pressed', count > 0);
    if (reason === 'press') {
      // 숫자 튐: 이펙트가 켜져 있으면 크게(punch), 아니면 작게(bump)
      const cls = fxOn && !reduceMotion ? 'punch' : 'bump';
      v.count.classList.remove('bump', 'punch');
      void v.count.offsetWidth; // 애니메이션을 처음부터 다시 재생
      v.count.classList.add(cls);
    }
    if (m === mode) updateCta();
  });
}

/* ---------- 소리·이펙트 스위치 (우측 상단, 설정 저장) ---------- */
let soundOn = loadFlag('sound');
let fxOn = loadFlag('fx');
setSoundEnabled(soundOn);

function bindToggle(el, get, set) {
  el.setAttribute('aria-checked', String(get()));
  el.addEventListener('click', () => {
    set(!get());
    el.setAttribute('aria-checked', String(get()));
    el.blur(); // 이어서 누르는 Enter·Space가 클리커로 가게
  });
}
bindToggle($('sndToggle'), () => soundOn, (on) => { soundOn = on; setSoundEnabled(on); saveFlag('sound', on); });
bindToggle($('fxToggle'), () => fxOn, (on) => { fxOn = on; saveFlag('fx', on); });

/* ---------- 누를 때 이펙트: 키 아래 물결, 30에 가까울수록 크게 ---------- */
// 이번 누름이 30번째면 진동 패턴을 돌려준다(키 공통 진동 대신 씀)
function pulse(el, n) {
  if (!fxOn || reduceMotion) return null;
  const ring = n === LINK_AT ? 1.32 : 1.08 + Math.min(n / LINK_AT, 1) * 0.12; // 1번째 1.08 → 29번째 1.2, 30번째 1.32
  el.style.setProperty('--ring', ring.toFixed(2));
  el.classList.remove('fx-pulse');
  void el.getBoundingClientRect(); // 연타해도 매번 처음부터 다시 재생
  el.classList.add('fx-pulse');
  if (n !== LINK_AT) return null;
  const obj = el.closest('.obj');
  obj.classList.remove('boom');
  void obj.offsetWidth;
  obj.classList.add('boom');
  return [18, 40, 28];
}

/* ---------- 키 공통 ---------- */
function bindKey({ el, hits, canPress, counter }) {
  let down = false;
  const press = () => {
    if (!canPress() || down) return;
    down = true;
    el.classList.add('is-down');
    const pattern = counter ? pulse(el, counter.get() + 1) : null;
    playPress();
    if (navigator.vibrate) navigator.vibrate(pattern || 10);
    if (counter) counter.increment();
  };
  const release = () => {
    if (!down) return;
    down = false;
    el.classList.remove('is-down');
    playRelease();
  };
  hits.forEach((h) => h.addEventListener('pointerdown', (e) => { e.preventDefault(); press(); }));
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  return { press, release };
}

/* ---------- 노트북 ---------- */
function openLaptop() {
  if (laptopState !== 'closed') return;
  laptopState = 'opening';
  laptop.classList.add('is-open');
  caption.style.opacity = 0;
  setTimeout(() => {
    laptop.classList.add('is-on');
    laptopState = 'on';
  }, 650);
}

function shutDown() {
  if (laptopState !== 'on') return;
  laptopState = 'shutting';
  laptop.classList.add('is-shutting');
  setTimeout(() => {
    laptop.classList.remove('is-on');
    laptopState = 'closing';
    laptop.classList.remove('is-open'); // 화면 꺼진 뒤 덮개 닫힘
    setTimeout(() => {
      laptop.classList.remove('is-shutting');
      counters.laptop.reset();          // 노트북 횟수만 0 (엔터 횟수는 그대로)
      caption.style.opacity = 1;
      laptopState = 'closed';
    }, 950);
  }, 520);
}

lidOuter.addEventListener('click', openLaptop);

const laptopOn = () => mode === 'laptop' && laptopState === 'on';
// 모든 키가 같은 소리(고른 소리, 녹음 그대로)를 낸다
const spaceKey = bindKey({ el: space, hits: [space], canPress: laptopOn, counter: counters.laptop });
bindKey({ el: power, hits: [power], canPress: laptopOn, counter: null });
power.addEventListener('pointerup', () => { if (mode === 'laptop') shutDown(); });

/* ---------- 엔터 ---------- */
const enterK = bindKey({ el: enterKey, hits: enterHits, canPress: () => mode === 'enter', counter: counters.enter });
view.enter.reset.addEventListener('click', () => {
  counters.enter.reset(); // 엔터 횟수만 0 (노트북 횟수는 그대로)
  view.enter.reset.blur();
});

/* ---------- 모드 선택 (좌측 상단) ---------- */
const modeBtns = [...document.querySelectorAll('#mode button')];
function setMode(next) {
  if (next === mode) return;
  mode = next;
  modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.to === next)));
  view.laptop.obj.classList.toggle('is-hidden', next !== 'laptop');
  view.enter.obj.classList.toggle('is-hidden', next !== 'enter');
  updateCta();
}
modeBtns.forEach((b) => b.addEventListener('click', () => { setMode(b.dataset.to); b.blur(); }));

/* ---------- 소리 선택 (하단, js/config.js SOUNDS) ---------- */
const list = $('switchList');
SOUNDS.forEach((s, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.id = s.id;
  b.setAttribute('aria-pressed', String(i === 0));
  const dot = document.createElement('span');
  dot.className = 'dot';
  b.append(dot, s.label);
  b.addEventListener('click', () => {
    setSound(s);
    list.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    playPreview(); // 고르자마자 소리 미리 듣기
    b.blur();
  });
  list.appendChild(b);
});
if (SOUNDS[0]) setSound(SOUNDS[0]); // 기본 소리: 파일만 미리 받아 둔다

/* ---------- PC 키보드 ---------- */
window.addEventListener('keydown', (e) => {
  if (e.key !== ' ' && e.key !== 'Enter') return;
  // 조작 버튼에 초점이 있으면 그 버튼이 먼저 동작
  if (document.activeElement && document.activeElement.closest('#mode, .cta, .switches, .fx-row, .reset')) return;
  e.preventDefault();
  if (e.repeat) return; // 꾹 눌러 반복 입력은 1회
  if (mode === 'enter') { enterK.press(); return; }
  if (laptopState === 'closed') { openLaptop(); return; }
  if (e.key === ' ') spaceKey.press();
});
window.addEventListener('keyup', (e) => {
  if (e.key === ' ') spaceKey.release();
  if (e.key === ' ' || e.key === 'Enter') enterK.release();
});

window.addEventListener('contextmenu', (e) => e.preventDefault());

// 모바일 두 번 탭 확대 막기 (js/double-tap-guard.js)
guardDoubleTapZoom([space, power, ...enterHits]);
