// 설정값과 임시값을 한곳에 모은 파일 (docs/spec.md 4장)
// 확정 문구·주소가 나오면 이 파일만 고친다.

// [임시] 연결 버튼 주소
export const APP_URL = '#';

// 몇 번째 누름에 연결 영역을 보여 줄지 (지금 보고 있는 모드의 횟수 기준)
// 바꾸면 COPY.ctaStatus 속 숫자도 함께 바꾼다.
export const LINK_AT = 30;

// [임시] 화면 문구. index.html에서 data-copy="키"가 붙은 요소에 들어간다.
// 줄바꿈(\n)은 화면에서도 줄바꿈된다(연결 제목).
export const COPY = {
  caption: '노트북을 눌러 열어 보세요',   // 노트북이 닫혀 있을 때 아래 안내
  hintLaptop: '스페이스바를 눌러 보세요', // 노트북 화면, 첫 누름 전
  hintEnter: '엔터를 눌러 보세요',        // 엔터 키 위, 첫 누름 전
  reset: '처음부터',                      // 엔터 횟수 0으로
  ctaStatus: '30번 털어냈어요.',          // 연결 영역 상태 문구
  ctaTitle: 'SensyCharge에서\n방전된 마음을 충전해 볼까요?', // 연결 영역 제목(두 줄)
  ctaButton: 'SensyCharge 바로가기',      // 연결 버튼
  soundLabel: '소리',                     // 우측 상단 스위치
  fxLabel: '이펙트',                      // 우측 상단 스위치
  soundsLabel: '소리 종류',               // 하단 소리 선택 라벨
};

// 하단 소리 선택. 팀이 직접 녹음한 클리커 소리 (sounds/LICENSE.txt)
// - 화면에 이 순서대로 나오고, 첫 번째가 기본 소리다.
// - dir 폴더에 press-1~5.mp3(누름), release.mp3(뗌). 모두 녹음 그대로(재생 속도 1.0, 음량 1) 재생한다.
// - 새 소리를 늘리려면 sounds/<id>/ 폴더를 만들고 여기에 한 줄 더한다.
export const SOUNDS = [
  { id: 'ttalkkak', label: '딸깍', dir: 'sounds/ttalkkak/' },  // 기본
  { id: 'ttogak', label: '또각', dir: 'sounds/ttogak/' },
  { id: 'tok', label: '톡', dir: 'sounds/tok/' },
  { id: 'dogak', label: '도각', dir: 'sounds/dogak/' },
  { id: 'silent', label: '저소음', dir: 'sounds/silent/' },     // 녹음 자체가 다른 소리의 절반 음량. 키우지 않는다
];
