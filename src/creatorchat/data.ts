// 크리에이터 채팅의 화면 설정값 — 역할 라벨 · 색, 선택지, 길이 제한, 슬래시 명령어, 자동 검토 카테고리, 안내 문구.
// 서버에서 받아 올 데이터(내 계정 · 시청자 · 가짜 채팅 풀 · 정책 기본값 · 내 화면 기본값)는 src/mock/creatorChat.ts 로 옮겼고
// 화면은 src/api/creatorChat.ts(`creatorChatApi`)로 받아 온다. 여기 남은 값은 서버가 생겨도 화면에 두는 것들이다
// (단, 선택지 · 길이 제한은 정책이 확정되면 서버 정책 API의 허용값으로 바뀔 수 있다).

import type { Role } from './types';

export const ROLE_LABEL: Record<Role, string> = { viewer: '일반', follower: '팔로워', sub: '구독', fan: '팬클럽', mod: '매니저', creator: '크리에이터' };
export const ROLE_TONE: Record<Role, string> = {
  viewer: 'bg-slate-100 dark:bg-slate-800 text-slate-500',
  follower: 'bg-sky-50 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300',
  sub: 'bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300',
  fan: 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
  mod: 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300',
  creator: 'bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-300',
};

export const QUICK_EMOTES = ['😀', '😂', '🔥', '👏', '❤️', '😮', '🎉', '👍', '😭', '🙏'];
export const REACTIONS = ['❤️', '😂', '🎉', '😮', '👏'];

export const TIMEOUT_OPTIONS: { label: string; sec: number }[] = [
  { label: '10초', sec: 10 }, { label: '1분', sec: 60 }, { label: '5분', sec: 300 }, { label: '10분', sec: 600 }, { label: '30분', sec: 1800 }, { label: '24시간', sec: 86400 },
];
export const SLOW_OPTIONS = [0, 1, 5, 15, 30, 45, 60, 120];
export const FOLLOWER_MIN_OPTIONS: { label: string; min: number }[] = [
  { label: '즉시', min: 0 }, { label: '6분', min: 6 }, { label: '1시간', min: 60 }, { label: '3시간', min: 180 }, { label: '5시간', min: 300 }, { label: '1일', min: 1440 },
];
export const ACCOUNT_AGE_OPTIONS: { label: string; hours: number }[] = [
  { label: '끔', hours: 0 }, { label: '1시간', hours: 1 }, { label: '12시간', hours: 12 }, { label: '1일', hours: 24 }, { label: '1주일', hours: 168 }, { label: '6개월', hours: 4380 },
];

export const NOTICE_MAX = 300;
export const RULES_MAX = 1000;
export const BANNED_MAX = 200;
export const REPLACEMENT_MAX = 5;

// 슬래시 명령어 — GUI와 완전 이중 경로 (Kick §4). 플랫폼 고유(kpp · og · raid · clip)는 뺐다.
type Command = { name: string; args: string; desc: string };
export const COMMANDS: Command[] = [
  { name: 'ban', args: '<닉네임> [사유]', desc: '채팅에서 사용자 차단(블랙리스트)' },
  { name: 'unban', args: '<닉네임>', desc: '차단 해제' },
  { name: 'timeout', args: '<닉네임> <분> [사유]', desc: '사용자 타임아웃' },
  { name: 'hide', args: '<닉네임>', desc: '사용자 숨기기 — 본인은 모름' },
  { name: 'kick', args: '<닉네임>', desc: '강제퇴장 (이번 방송)' },
  { name: 'mod', args: '<닉네임>', desc: '매니저 임명' },
  { name: 'unmod', args: '<닉네임>', desc: '매니저 해임' },
  { name: 'user', args: '<닉네임>', desc: '사용자 카드 열기' },
  { name: 'clear', args: '', desc: '채팅 초기화' },
  { name: 'pin', args: '<메시지 일부>', desc: '메시지 고정' },
  { name: 'unpin', args: '', desc: '고정 해제' },
  { name: 'slow', args: '<on|off> [초]', desc: '슬로우 모드' },
  { name: 'followonly', args: '<on|off> [분]', desc: '팔로워 전용' },
  { name: 'subonly', args: '<on|off>', desc: '구독자 전용' },
  { name: 'emoteonly', args: '<on|off>', desc: '이모티콘 전용' },
  { name: 'notice', args: '<내용>', desc: '공지 설정 · 켜기' },
  { name: 'poll', args: '<질문> | <항목1> | <항목2> …', desc: '투표 시작' },
  { name: 'polldelete', args: '', desc: '투표 종료' },
  { name: 'qna', args: '<on|off>', desc: 'Q&A 세션' },
  { name: 'title', args: '<제목>', desc: '방송 제목 변경' },
];

// 자동 검토 카테고리 — 설명은 정책이 아니라 크리에이터의 1인칭 허용 선언 (Kick §7-2)
export const REVIEW_CATEGORIES: { key: string; label: string; firstPerson: string }[] = [
  { key: 'sexual', label: '성적인 표현', firstPerson: '제 채팅에서 성적인 표현은 보고 싶지 않습니다.' },
  { key: 'hate', label: '혐오 발언', firstPerson: '특정 집단을 향한 혐오 발언은 허용하지 않습니다.' },
  { key: 'harass', label: '괴롭힘', firstPerson: '다른 시청자를 괴롭히는 말은 제가 먼저 확인합니다.' },
  { key: 'spam', label: '광고 · 링크', firstPerson: '외부 링크와 홍보성 메시지는 제가 확인한 뒤 올립니다.' },
  { key: 'gibberish', label: '도배 · 무의미 문자', firstPerson: '반복 문자와 키보드 도배는 걸러도 괜찮습니다.' },
];

export const GUIDE_TEXT = '실시간 채팅에 오신 것을 환영합니다. 개인정보를 보호하고 커뮤니티 가이드를 지켜주세요.';
