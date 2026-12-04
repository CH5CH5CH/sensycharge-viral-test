// 켜고 끄는 설정(소리·이펙트)을 브라우저 저장소(localStorage)에 남긴다.
// - 키 이름 앞에 프로젝트 이름을 붙인다. GitHub Pages 주소(ch5ch5ch.github.io)를
//   다른 저장소의 페이지와 함께 써서 저장 공간이 공유되기 때문이다.
// - 저장소를 쓸 수 없는 환경(사생활 보호 모드, 저장 차단 등)에서는 조용히 넘어가고
//   기본값으로 동작한다.

const PREFIX = 'sensycharge-viral:';

/** 저장된 켜짐/꺼짐. 없거나 읽을 수 없으면 fallback */
export function loadFlag(name, fallback = true) {
  try {
    const v = localStorage.getItem(PREFIX + name);
    if (v === 'on') return true;
    if (v === 'off') return false;
  } catch (e) { /* 저장소 사용 불가: 기본값 */ }
  return fallback;
}

/** 켜짐/꺼짐 저장. 실패해도 오류를 내지 않는다 */
export function saveFlag(name, on) {
  try {
    localStorage.setItem(PREFIX + name, on ? 'on' : 'off');
  } catch (e) { /* 저장소 사용 불가: 이번 방문 동안만 유지 */ }
}
