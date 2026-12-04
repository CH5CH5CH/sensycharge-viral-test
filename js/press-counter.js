// 스페이스바를 누른 횟수만 센다. 화면·소리는 다루지 않는다.
// 횟수가 필요한 기능(앱 연결 링크, 이후 단계의 서비스 연결 창 등)은
// onChange로 알림을 받아 각자 처리한다. 키 코드를 고칠 필요가 없다.
//
// 사용 예:
//   const off = counter.onChange((count, reason) => {
//     if (reason === 'press' && count === 30) { ... }
//   });
//   off();  // 더 이상 알림이 필요 없을 때

export function createPressCounter() {
  let count = 0;
  const listeners = new Set();

  const emit = (reason) => {
    listeners.forEach((fn) => fn(count, reason));
  };

  return {
    /** 지금까지 누른 횟수 */
    get: () => count,

    /** 1 올리고 알림. reason = 'press' */
    increment() {
      count += 1;
      emit('press');
      return count;
    },

    /** 0으로 되돌리고 알림. reason = 'reset' (덮개를 닫을 때) */
    reset() {
      count = 0;
      emit('reset');
    },

    /** 횟수가 바뀔 때마다 fn(count, reason) 호출. 반환값을 부르면 구독 해제 */
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
