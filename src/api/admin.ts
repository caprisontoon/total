// 관리자 페이지(/admin) 데이터 창구 — 화면은 목업(src/mock/admin.ts)을 직접 보지 않고 이 함수들로 받는다.
// 지금은 목업 값을 그대로(같은 참조로) 돌려준다. 실서버가 생기면 함수 몸통만 요청으로 바꾸면 된다.
// 쓰기(강제 종료·정지·조치·정책 변경·발송 등)는 화면에서 토스트로 흉내 내며 `[서버 연결]` 주석으로 표시해 두었다.
import {
  LIVES, CHANNELS, SESSIONS, REPORTS, CHAT_LOGS, BANNED_WORDS, CATEGORIES, TAGS, INFRA,
  GRID_INSTALLS, GRID_VERSIONS, GRID_ISSUES, POLICIES, STAT_DAILY, STAT_RANK, BANNERS,
  CREATOR_NOTICES, AUDIT, ESCALATION, anomalies,
  type LiveRow,
} from '../mock/admin';

export type {
  LiveStatus, ChannelStatus, EndReason,
  LiveRow, ChannelRow, SessionRow, ReportRow, ChatLogRow, AuditRow, Policy,
} from '../mock/admin';

export const adminApi = {
  /** 진행 중 방송 목록. 실서버: GET /admin/lives?status=&q=&anomaly=&sort= (+ 주기 갱신 또는 WebSocket) */
  lives: () => LIVES,
  /** 방송 이상 판정(사유 라벨). 실서버: GET /admin/lives 응답에 판정 결과가 함께 온다 */
  anomalies: (r: LiveRow) => anomalies(r),
  /** 채널 목록. 실서버: GET /admin/channels?field=&q=&status= */
  channels: () => CHANNELS,
  /** 종료된 방송 회차 목록(상세 포함). 실서버: GET /admin/sessions?from=&to=&ch=&endReason=, GET /admin/sessions/{id} */
  sessions: () => SESSIONS,
  /** 신고 목록. 실서버: GET /admin/reports?kind=&state=&sort= */
  reports: () => REPORTS,
  /** 신고 조치 단계. 실서버: GET /admin/policies/escalation */
  escalation: () => ESCALATION,
  /** 채팅 로그. 실서버: GET /admin/chat-logs?ch=&q=&includeDeleted= */
  chatLogs: () => CHAT_LOGS,
  /** 서비스 공통 금칙어. 실서버: GET /admin/banned-words */
  bannedWords: () => BANNED_WORDS,
  /** 카테고리 목록. 실서버: GET /admin/categories */
  categories: () => CATEGORIES,
  /** 태그 목록. 실서버: GET /admin/tags */
  tags: () => TAGS,
  /** 인프라 지표 · 알람. 실서버: GET /admin/infra/summary, GET /admin/infra/alerts */
  infra: () => INFRA,
  /** 그리드 설치 현황 · OS 분포. 실서버: GET /admin/grid/summary */
  gridInstalls: () => GRID_INSTALLS,
  /** 그리드 버전 분포. 실서버: GET /admin/grid/versions */
  gridVersions: () => GRID_VERSIONS,
  /** 그리드 폴백 상위 채널. 실서버: GET /admin/grid/issues */
  gridIssues: () => GRID_ISSUES,
  /** 운영 정책값. 실서버: GET /admin/policies */
  policies: () => POLICIES,
  /** 일별 통계. 실서버: GET /admin/stats/daily?unit=day|week|month&from=&to= */
  statDaily: () => STAT_DAILY,
  /** 채널 순위. 실서버: GET /admin/stats/channel-rank?by= */
  statRank: () => STAT_RANK,
  /** 서비스 배너. 실서버: GET /admin/banners */
  banners: () => BANNERS,
  /** 크리에이터 알림 발송 이력. 실서버: GET /admin/creator-notices */
  creatorNotices: () => CREATOR_NOTICES,
  /** 감사 로그. 실서버: GET /admin/audit-logs?action=&admin=&from=&to= */
  audit: () => AUDIT,
};
