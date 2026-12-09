// 라이브 방송(방송 관리 · 방송 설정 · 방송 분석) 서버 연결 지점.
// 지금은 src/mock/broadcast.ts 의 값을 그대로(같은 참조로) 돌려준다. 실서버가 생기면 몸통만 요청으로 바꾼다.
// 쓰기(저장 · 재발급 · 썸네일 업로드)와 실시간 송출 상태는 화면 코드에서 흉내 내며 `[서버 연결]` 주석으로 표시해 두었다.

import { SERVER_URL, CHANNEL_NAME, CATEGORIES, ENCODING, INITIAL_FORM, SESSIONS, buildSeries } from '../mock/broadcast';

export type { BroadcastForm, EndReason, Suspend, InfoChange, Donation, Session } from '../mock/broadcast';

export const broadcastApi = {
  /** 송출 프로그램에 넣을 RTMP 서버 주소. 실서버: GET /broadcast/ingest */
  ingestServer: () => SERVER_URL,
  /** 내 채널 이름. 실서버: GET /me/channel */
  channelName: () => CHANNEL_NAME,
  /** 방송 카테고리 목록. 실서버: GET /broadcast/categories */
  categories: () => CATEGORIES,
  /** 권장 인코딩 설정 표. 실서버: GET /broadcast/encoding-recommendation */
  encoding: () => ENCODING,
  /** 저장된 방송 정보 · 옵션(제목 · 카테고리 · 태그 · 썸네일 · 채팅 · 연령 · 비공개). 실서버: GET /broadcast/info */
  info: () => INITIAL_FORM,
  /** 방송 회차 목록(지표 · 후원 · 일시중단 · 정보 변경 포함, 최신순). 실서버: GET /analytics/sessions?from=&to=&sort= (+ GET /analytics/sessions/:id, GET /analytics/sessions/:id/donations) */
  sessions: () => SESSIONS,
  /** 회차의 시청자 추이(intervalMin 분 간격). 실서버: GET /analytics/sessions/:id/viewers?interval= */
  viewerSeries: buildSeries,
};
