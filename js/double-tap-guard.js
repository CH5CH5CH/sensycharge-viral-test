// 모바일 두 번 탭 확대 막기 (두 손가락 확대는 그대로 둠)
// - CSS: html, body { touch-action: manipulation } (안드로이드 크롬·최신 iOS)
// - 아래 코드: iOS 사파리가 CSS만으로 막지 못하는 경우 대응
//   1) 누를 수 있는 키(스페이스바·전원)는 touchend 기본 동작을 항상 막음.
//      키 동작은 pointerdown/pointerup으로 처리하므로 click이 사라져도 영향 없음
//   2) 그 밖의 빈 곳은 350ms 안에 두 번째로 탭하면 막음. 링크(a)·버튼(button)은 제외
// - 손가락 두 개 이상이 닿았던 동작(핀치 확대)은 건드리지 않음

const DOUBLE_TAP_MS = 350;
const EXEMPT = 'a, button';

export function guardDoubleTapZoom(keys) {
  const opts = { passive: false }; // preventDefault를 쓰려면 passive가 아니어야 함

  keys.forEach((el) => el.addEventListener('touchend', (e) => e.preventDefault(), opts));

  let lastTap = 0;
  let multiTouch = false;

  document.addEventListener('touchstart', (e) => {
    if (e.touches.length > 1) multiTouch = true;
  }, { passive: true });

  document.addEventListener('touchend', (e) => {
    if (multiTouch) {
      // 핀치 중 손가락을 떼는 동작은 두 번 탭으로 보지 않음
      if (e.touches.length === 0) { multiTouch = false; lastTap = 0; }
      return;
    }
    const now = e.timeStamp;
    const isDouble = now - lastTap < DOUBLE_TAP_MS;
    lastTap = now;
    if (!isDouble || e.defaultPrevented) return;
    if (e.target instanceof Element && e.target.closest(EXEMPT)) return;
    e.preventDefault();
  }, opts);
}
