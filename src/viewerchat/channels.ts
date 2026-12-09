// 채팅 패널 화면 도우미 — 신고 사유 · 등급 · 뱃지 이름 같은 화면 선택지와 금액 표시 함수.
// 채널 데이터(프로토타입 CHANNELS[] 이식본)는 서버 데이터라 src/mock/viewerChat.ts로 옮겼고, 화면은 liveApi.chatChannels()로 받는다.

import type { Channel } from './types';

// 신고 사유 · 등급 · 뱃지 이름은 화면 선택지라 여기에 둔다. 실서버에서는 내 등급을 GET /chat/:channelId/me로 받고 선택할 수 없다.
export const REPORT_REASONS = ['스팸/도배', '욕설/비하', '음란·부적절', '광고/홍보', '기타'] as const;

export const GRADES: { v: 1 | 2 | 3 | 9; l: string }[] = [
  { v: 1, l: '1 일반' },
  { v: 2, l: '2 팔로워' },
  { v: 3, l: '3 구독팬' },
  { v: 9, l: '9 매니저' },
];

export const BADGE_LABEL: Record<string, string> = {
  sup: '서포터', sub: '구독', fan: '팬클럽', mgr: '매니저', bj: '열혈',
};

export const findUser = (ch: Channel, uid: string) => ch.users.find((u) => u.uid === uid);

export const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

/** 후원 금액대 → --chat-don-a~d */
export function donoTier(amount: number): 1 | 2 | 3 | 4 {
  if (amount >= 50000) return 4;
  if (amount >= 10000) return 3;
  if (amount >= 5000) return 2;
  return 1;
}
