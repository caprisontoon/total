// 크리에이터 채팅(방송 관리 채팅 패널 · 채팅 팝업) 서버 연결 지점.
// 지금은 src/mock/creatorChat.ts 의 값을 그대로(같은 참조로) 돌려준다. 실서버가 생기면 몸통만 요청으로 바꾼다.
// 채팅 수신(가짜 피드) · 보내기 · 제재 · 정책 저장 · 창 간 동기화는 src/creatorchat/store.ts 에서 흉내 내며 `[서버 연결]` 주석으로 표시해 두었다.

import { ME, USERS, POOL, DEFAULT_POLICY, DEFAULT_VIEW, INITIAL_LOGS } from '../mock/creatorChat';
import type { ChatUser } from '../creatorchat/types';

export type { ChatUser, Policy, MyView, LogEntry } from '../creatorchat/types';

export const creatorChatApi = {
  /** 내 계정(크리에이터) 정보. 실서버: GET /me */
  me: () => ME,
  /** 채팅 참여자(시청자) 목록 — 멘션 자동완성 · 사용자 검색용. 실서버: GET /chat/users?q= */
  users: () => USERS,
  /** 사용자 한 명(사용자 카드). 내 계정(크리에이터)은 내 닉네임 · 색 · '크리에이터' 역할로, 모르는 uid는 uid를 닉네임으로 쓴 기본값을 돌려준다. 실서버: GET /chat/users/:uid */
  user: (uid: string): ChatUser => USERS.find((u) => u.uid === uid)
    ?? (uid === ME.uid ? { uid, nick: ME.nick, color: ME.color, role: 'creator', joinedAt: '—' } : { uid, nick: uid, color: '#64748b', role: 'viewer', joinedAt: '—' }),
  /** 가짜 채팅 · 후원 · 입장 · 구독 메시지 풀(슬롯 번호로 골라 피드를 만든다). 실서버: WebSocket /ws/chat/:channel 수신 메시지로 대체 */
  feedPool: () => POOL,
  /** 채널 채팅 정책(금칙어 · 공지 · 규칙 · 참여 자격 등) 기본값. 실서버: GET /chat/policy */
  policy: () => DEFAULT_POLICY,
  /** 내 화면 설정(글자 크기 · 간격 · 표시 옵션) 기본값. 실서버: GET /me/chat-view (또는 localStorage) */
  myView: () => DEFAULT_VIEW,
  /** 이번 방송의 운영 로그(몇 분 전 기준). 실서버: GET /chat/moderation-logs */
  moderationLogs: () => INITIAL_LOGS,
};
