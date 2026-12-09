/**
 * 방송용·시청용 데스크톱 화면 서버 연결 지점.
 * 지금은 src/mock/desktop.ts 의 값을 그대로(같은 참조로) 돌려준다. 실서버가 생기면 함수 몸통만 요청으로 바꾼다.
 * 화면 동작이 바뀌지 않도록 모두 동기 함수로 둔다.
 */
import {
  BROADCAST_SCENES, BROADCAST_PLATFORMS, BROADCAST_EVENTS, BROADCAST_RANK, BROADCAST_CREWS, BROADCAST_STREAM_KEY,
  WATCH_LIVES, WATCH_CHAT, WATCH_RANK, WATCH_MY_RANK, WATCH_ME,
} from '../mock/desktop';

export type { Live } from '../mock/desktop';

export const desktopApi = {
  // ---- 방송용 ----
  /** 장면 목록. 실서버: 방송 프로그램이 로컬에 저장(장면 컬렉션) — 서버 동기화면 GET /desktop/scene-collections/current */
  scenes: () => BROADCAST_SCENES,
  /** 멀티 송출 대상과 켜짐 상태. 실서버: GET /broadcast/targets */
  platforms: () => BROADCAST_PLATFORMS,
  /** 실시간 후원 이벤트 (처음 목록). 실서버: GET /donations/recent + 웹소켓 구독 */
  events: () => BROADCAST_EVENTS,
  /** 엑셀방송 후원 순위. 실서버: GET /excel/ranking?period=broadcast */
  excelRank: () => BROADCAST_RANK,
  /** 크루 후원 현황. 실서버: GET /crews/ranking */
  crews: () => BROADCAST_CREWS,
  /** 스트림 키. 실서버: GET /broadcast/stream-key */
  streamKey: () => BROADCAST_STREAM_KEY,
  // ---- 시청용 ----
  /** 라이브 목록. 실서버: GET /lives?platform=&category=&sort= */
  lives: () => WATCH_LIVES,
  /** 라이브룸 채팅 (처음 목록). 실서버: GET /lives/{id}/chat + 웹소켓 구독 */
  chat: () => WATCH_CHAT,
  /** 라이브룸 엑셀방송 랭킹. 실서버: GET /lives/{id}/ranking?period= */
  rank: () => WATCH_RANK,
  /** 라이브룸 랭킹의 내 순위. 실서버: GET /lives/{id}/ranking/me */
  myRank: () => WATCH_MY_RANK,
  /** 로그인한 시청자 정보·캐시. 실서버: GET /me */
  me: () => WATCH_ME,
};
