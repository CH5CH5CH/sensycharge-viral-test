// 설정값과 임시값을 한곳에 모은 파일 (docs/spec.md 4장)
// 확정 문구·주소가 나오면 이 파일만 고친다.

// [임시] 앱 연결 링크 주소
export const APP_URL = '#';

// [임시] 화면 문구 3개. index.html에서 data-copy="키"가 붙은 요소에 들어간다.
export const COPY = {
  caption: '노트북을 눌러 열어 보세요',   // 닫혀 있을 때 화면 아래 안내
  hint: '스페이스바를 눌러 보세요',       // 켜진 화면, 첫 누름 전 안내
  appLink: '충전하러 가기 →',             // 앱 연결 링크 버튼
};

// 몇 번째 누름에 앱 연결 링크를 보여 줄지
export const LINK_AT = 30;
