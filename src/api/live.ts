// 시청 · 채널 화면(/live, /live/:channelId)과 시청자 채팅 패널(src/viewerchat)의 서버 연결 지점.
// 지금은 src/mock/live.ts · src/mock/viewerChat.ts의 값을 같은 참조 그대로 돌려준다 (동기 함수 — 화면 동작이 같도록).
// 실서버가 생기면 각 함수 몸통만 요청으로 바꾸면 된다. 쓰기 · 실시간 흉내는 화면 코드의 `[서버 연결]` 주석 자리에 있다.

import { CATEGORIES, LIVES } from '../mock/live';
import { CHANNELS } from '../mock/viewerChat';

export type { Platform, LiveStatus, Live } from '../mock/live';
export type { BadgeKind, Badge, ChatUser, Channel } from '../mock/viewerChat';

export const liveApi = {
  /** 라이브 카테고리 목록 ('전체' 포함). 실서버: GET /categories */
  categories: () => CATEGORIES,
  /** 전체 라이브 목록 (오프라인 채널 포함, 거르기 · 정렬은 화면에서). 실서버: GET /lives?platform=&category=&sort=&q= — 시청자 수는 폴링/소켓으로 갱신 */
  lives: () => LIVES,
  /** 채널 하나 (없으면 undefined → '채널을 찾을 수 없습니다'). 실서버: GET /channels/:channelId (404면 없음) */
  live: (id?: string) => LIVES.find((l) => l.id === id),
  /** 시청자 채팅 패널의 플랫폼 탭별 채널 정보 (스트리머 · 공지 · 시청자 수 · 후원 재화 · 시드 메시지). 실서버: 채팅 WebSocket 접속 + GET /chat/:channelId/meta, 시드는 GET /chat/:channelId/recent */
  chatChannels: () => CHANNELS,
};
