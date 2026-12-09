// 라이브 채팅 패널 공용 타입
// 서버 데이터 모양인 뱃지 · 사용자 · 채널 타입은 목업과 함께 src/mock/viewerChat.ts로 옮기고 src/api/live.ts에서 받아 다시 내보낸다
// (viewerchat 안의 파일들은 예전처럼 './types'에서 가져오면 된다).

import type { Badge } from '../api/live';

export type { BadgeKind, Badge, ChatUser, Channel } from '../api/live';

/** 1 일반 / 2 팔로워 / 3 구독팬 / 9 매니저 */
export type Grade = 1 | 2 | 3 | 9;

export type BlindReason = '욕설/비속어' | '광고/의심' | '도배';

export type ChatLine =
  | { kind: 'msg'; id: string; uid: string; nick: string; color: string; badge: Badge[]; text: string; mine?: boolean; blind?: BlindReason }
  // join: 입장 알림 표시용으로 넣지만 지금 읽는 곳은 없다 (서버 메시지 모양이라 남김)
  | { kind: 'sys'; id: string; text: string; join?: boolean }
  | { kind: 'dono'; id: string; uid: string; nick: string; color: string; badge: Badge[]; amount: number; currency: string; text: string };

export type Poll = {
  mode: 'vote' | 'bet';
  question: string;
  options: { label: string; votes: number }[];
  myPick: number | null;
  closed: boolean;
};

export type ChannelState = {
  lines: ChatLine[];
  notice: string | null;
  viewers: number;
  poll: Poll | null;
};

export type Judgement = { verdict: 'pass' } | { verdict: 'blind'; reason: BlindReason };
