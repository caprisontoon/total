// 크리에이터 채팅 목업 데이터 — 내 계정 · 매니저 · 시청자 풀 · 가짜 채팅 풀 · 채팅 정책 기본값 · 내 화면 기본값 · 초기 운영 로그.
// 원래 src/creatorchat/data.ts · store.ts 에 있던 서버 데이터만 떼어 왔다(값 · 순서 그대로).
// 화면 코드는 이 파일을 직접 쓰지 않고 src/api/creatorChat.ts(`creatorChatApi`)를 거친다.
// 선택지 · 길이 제한 · 명령어 목록 같은 화면 설정값은 src/creatorchat/data.ts 에 남아 있다.

import type { ChatUser, LogEntry, MyView, Policy } from '../creatorchat/types';

export const ME = { uid: 'creator', nick: 'YM상사', color: '#ef4444' } as const;
export const MOD_NICK = '매니저·지수';

// 시청자 풀 — 가입일 · 팔로우 경과 · 구독 개월을 들고 있어 사용자 카드와 참여 자격 게이트에 쓰인다
export const USERS: ChatUser[] = [
  { uid: 'u1', nick: '방울토마토', color: '#e2569b', role: 'sub', joinedAt: '2024-03-12', followedDays: 410, subMonths: 7 },
  { uid: 'u2', nick: '가을하늘', color: '#0bab8a', role: 'fan', joinedAt: '2023-11-02', followedDays: 690 },
  { uid: 'u3', nick: '밤샘러', color: '#7b4dff', role: 'follower', joinedAt: '2025-06-20', followedDays: 88 },
  { uid: 'u4', nick: '지나가던1인', color: '#5a6472', role: 'viewer', joinedAt: '2026-09-16' },
  { uid: 'u5', nick: '열혈나나팬', color: '#e23b52', role: 'sub', joinedAt: '2022-08-01', followedDays: 1500, subMonths: 24 },
  { uid: 'u6', nick: '민트초코', color: '#d98a00', role: 'follower', joinedAt: '2025-12-30', followedDays: 12 },
  { uid: 'u7', nick: '출근중', color: '#4655e6', role: 'viewer', joinedAt: '2025-02-14' },
  { uid: 'u8', nick: '코딩하는곰', color: '#0e9f6e', role: 'follower', joinedAt: '2024-09-09', followedDays: 200 },
  { uid: 'u9', nick: '새벽감성', color: '#c026d3', role: 'sub', joinedAt: '2024-01-05', followedDays: 600, subMonths: 3 },
  { uid: 'u10', nick: 'newbie_9921', color: '#94a3b8', role: 'viewer', joinedAt: '2026-09-22' },
  { uid: 'mod1', nick: MOD_NICK, color: '#059669', role: 'mod', joinedAt: '2023-01-10', followedDays: 900, subMonths: 20 },
];

// 결정적 피드 풀 — (uid, 텍스트, 종류). 슬롯 번호로 고르므로 창이 여럿이어도 같은 내용을 본다.
type PoolItem = { uid: string; text: string; kind?: 'dono' | 'join' | 'sub' | 'spam' | 'toxic'; amount?: number };
export const POOL: PoolItem[] = [
  { uid: 'u1', text: 'ㅋㅋㅋㅋ 오늘 텐션 미쳤다' },
  { uid: 'u2', text: '오늘도 화이팅!! 🔥' },
  { uid: 'u3', text: '목표까지 얼마 남았어요?' },
  { uid: 'u4', text: '방금 들어왔는데 뭐하는 중이에요?' },
  { uid: 'u5', text: '대박 ㄷㄷ 👏👏' },
  { uid: 'u6', text: 'ㅇㅈㅇㅈ' },
  { uid: 'u7', text: '소리 살짝 작은 것 같아요' },
  { uid: 'u8', text: '노래 신청 가능한가요 🎵' },
  { uid: 'u1', text: '엑셀 판 열어주세요!!' },
  { uid: 'u9', text: '처음 왔는데 재밌네요' },
  { uid: 'u10', text: '★무료★ 카톡 오픈채팅 들어오면 선물 드려요 open.kakao.com/xxx', kind: 'spam' },
  { uid: 'u5', text: '후원 도착!', kind: 'dono', amount: 10000 },
  { uid: 'u2', text: '화질 좋다 ㄷㄷ 1080p 미쳤네' },
  { uid: 'u3', text: '오늘 몇 시까지 하세요?' },
  { uid: 'u4', text: '아 진짜 시발 왜 안 되냐', kind: 'toxic' },
  { uid: 'u6', text: '1등 누구야 지금' },
  { uid: 'u8', text: '👏👏👏' },
  { uid: 'u7', text: '님 방송 처음 보는데 목소리 좋으시네요' },
  { uid: 'u10', text: 'ㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋ' },
  { uid: 'u9', text: '구독 3개월 됐어요 축하해주세요', kind: 'sub' },
  { uid: 'u1', text: '이번 주 일정 어떻게 되나요' },
  { uid: 'u2', text: '엑셀방송 오늘 판 몇 개 도는지 궁금', kind: 'dono', amount: 50000 },
  { uid: 'u3', text: '@YM상사 아까 말한 곡 제목이 뭐였죠' },
  { uid: 'u10', text: '입장', kind: 'join' },
  { uid: 'u6', text: '오늘 컨디션 좋아보여요' },
  { uid: 'u5', text: '역시 갓상사' },
  { uid: 'u4', text: '광고 좀 그만 나오게 해주세요' },
  { uid: 'u8', text: '방금 그거 클립 따주세요' },
];

export const DEFAULT_POLICY: Policy = {
  view: 'filtered',
  participation: 'all',
  followerMinMin: 0,
  accountAgeHours: 0,
  slowSec: 0,
  emoteOnly: false,
  bannedWords: ['시발', '광고', '먹튀'],
  replacement: '사랑해요♡',
  autoReview: 'basic',
  notice: { on: true, text: '오늘 방송은 11시까지! 신청곡은 채팅으로 남겨주세요. 도배 · 광고는 바로 정리합니다.' },
  rules: { on: false, text: '1. 서로 존중하기\n2. 광고 · 링크 금지\n3. 스포일러는 미리 말하고' },
  showKickMsg: true,
  leaderboard: true,
};

export const DEFAULT_VIEW: MyView = {
  fontPct: 100, spacing: 'normal', timestamps: false, hoverPause: true, showJoins: false, showModActivity: false, quickEmotes: true,
};

// 초기 운영 로그 3건 — 몇 분 전(agoMin)에 일어난 일인지만 들고 있다.
// store.ts 가 마운트 시각을 기준으로 id · at(ms)을 붙여 로그 목록을 만든다.
export const INITIAL_LOGS: (Omit<LogEntry, 'id' | 'at'> & { agoMin: number })[] = [
  { agoMin: 18, by: MOD_NICK, kind: '타임아웃', target: 'newbie_9921', detail: '5분 · 반복 도배' },
  { agoMin: 12, by: ME.nick, kind: '공지', target: '공지', detail: '켬 · "오늘 방송은 11시까지!…"' },
  { agoMin: 6, by: MOD_NICK, kind: '삭제', target: 'newbie_9921', detail: '"★무료★ 카톡 오픈채팅…"' },
];
