/**
 * 서버 연결 지점 — 한곳에 모은 목록
 *
 * 이 저장소는 실제 서버 없이 목업 데이터로 화면을 보여주는 프로토타입이다.
 * 화면 코드는 목업 데이터를 직접 가져오지 않고, 반드시 이 폴더(src/api)의 함수를 거친다.
 * 실서버가 생기면 각 함수의 몸통만 fetch 호출로 바꾸면 된다 (자세한 방법: docs/개발자-안내.md).
 *
 * - 읽기(목록·상세 불러오기): 아래 *Api 객체의 함수. 지금은 src/mock/* 의 값을 그대로 돌려준다.
 * - 쓰기(저장·삭제·발송)와 실시간(채팅·후원·시청자 수): 화면 코드 안에서 흉내 내고 있다.
 *   그 자리에는 모두 `[서버 연결]` 주석을 달아 두었다 → `grep -rn "\[서버 연결\]" src public` 로 전부 찾을 수 있다.
 */

export { adminApi } from './admin'; // 관리자 페이지 (/admin)
export { liveApi } from './live'; // 시청 · 채널 화면과 시청자 채팅 (/live, /live/:channelId)
export { broadcastApi } from './broadcast'; // 라이브 방송 > 방송 관리 · 방송 설정 · 방송 분석
export { creatorChatApi } from './creatorChat'; // 크리에이터 채팅 패널 · 채팅 팝업
export { studioApi } from './studio'; // 전체 화면 위젯(/) · 통합 알림창(/dashboard)
export { creatorApi } from './creator'; // 크리에이터(후원) 페이지 (/creator)
export { desktopApi } from './desktop'; // 방송용 · 시청용 데스크톱 목업 (/desktop/*)
