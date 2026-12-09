/**
 * 방송용·시청용 데스크톱 화면(/desktop/broadcast, /desktop/watch) 목업 데이터.
 * 실서버가 생기면 라이브 목록·채팅·랭킹·후원 이벤트·송출 대상·내 정보는 서버가 내려준다.
 * 화면은 이 파일을 직접 가져오지 않고 src/api/desktop.ts 의 desktopApi 를 거친다.
 * 아이콘이 들어간 목록(소스·믹서·위젯·인터랙션 등)은 화면 설정값이라 각 화면 파일에 남겨 두었다.
 */

// ---------------- 방송용 데스크톱 ----------------

// 장면 목록 (장면 독, 미리보기 캔버스 이름)
export const BROADCAST_SCENES = ['🎮 게임 방송', '⏳ 잠시 후 시작', '💬 토크 / 캠', '🏁 방송 종료'];

// 멀티 송출 대상. 투네이션 색은 화면의 ACCENT(#18C9FF)와 같은 값이다.
export const BROADCAST_PLATFORMS = [
  { name: '투네이션', on: true, color: '#18C9FF', kbps: '6000' },
  { name: '치지직', on: true, color: '#00FFA3', kbps: '6000' },
  { name: '유튜브', on: true, color: '#FF4E45', kbps: '8000' },
  { name: '트위치', on: false, color: '#9147FF', kbps: '—' },
];

// 실시간 후원 이벤트 패널 (hot = 강조 표시)
export const BROADCAST_EVENTS = [
  { u: '유저C', t: '룰렛 5,000원', d: '"벌칙 3번" 당첨', hot: true },
  { u: '유저A', t: '미니후원 1,000원', d: '오늘도 화이팅!' },
  { u: '유저P', t: '멤버십 가입', d: '골드 등급' },
  { u: '유저K', t: '투표 참여 3,000원', d: '치킨에 투표' },
];

// 엑셀방송 관리 화면의 실시간 후원 순위 (원 단위)
export const BROADCAST_RANK = [
  { r: 1, u: '유저C', amt: 820000, badge: 'VIP' }, { r: 2, u: '유저A', amt: 510000, badge: '골드' },
  { r: 3, u: '유저F', amt: 300000, badge: '실버' }, { r: 4, u: '유저K', amt: 185000, badge: '' },
  { r: 5, u: '유저P', amt: 120000, badge: '' },
];

// 크루 후원 현황 — '크루 이름 · 금액' 형식 문자열 (화면이 ' · '로 나눠 보여준다)
export const BROADCAST_CREWS = ['별빛크루 · 1,240만', '달빛길드 · 980만', '새벽크루 · 620만'];

// 설정 > 스트림 키 입력칸의 기본값 (가짜 키)
export const BROADCAST_STREAM_KEY = 'tn_live_a1b2c3d4';

// ---------------- 시청용 데스크톱 ----------------

export type Live = { title: string; creator: string; viewers: number; platform: '투네이션' | '치지직' | '유튜브' | '트위치'; cat: string; excel?: boolean; hue: string };
// 라이브 목록. hue는 썸네일 대신 쓰는 그라디언트 색(Tailwind 클래스)이다.
export const WATCH_LIVES: Live[] = [
  { title: '엑셀 방송 | 오늘 목표 300만원 가보자!', creator: '별빛크루', viewers: 1204, platform: '투네이션', cat: '토크', excel: true, hue: 'from-fuchsia-600 to-indigo-700' },
  { title: '롤 챌린저 랭크 올리기 🎮', creator: '게임왕TV', viewers: 892, platform: '치지직', cat: '게임', hue: 'from-emerald-600 to-teal-800' },
  { title: '심야 감성 토크 & 사연', creator: '밤하늘', viewers: 455, platform: '투네이션', cat: '토크', excel: true, hue: 'from-sky-600 to-blue-800' },
  { title: '발로란트 5인 파티 모집', creator: '타격감', viewers: 310, platform: '트위치', cat: '게임', hue: 'from-rose-600 to-pink-800' },
  { title: '노래방송 신청곡 받아요 🎵', creator: '보컬여신', viewers: 678, platform: '투네이션', cat: '음악', hue: 'from-amber-500 to-orange-700' },
  { title: '주식 리딩 실시간', creator: '차트마스터', viewers: 240, platform: '유튜브', cat: '금융', hue: 'from-lime-600 to-green-800' },
  { title: '그림 커미션 작업방', creator: '아트린', viewers: 156, platform: '투네이션', cat: '아트', hue: 'from-violet-600 to-purple-800' },
  { title: '먹방 | 매운거 챌린지 🔥', creator: '푸드파이터', viewers: 523, platform: '치지직', cat: '먹방', excel: true, hue: 'from-red-600 to-rose-800' },
];

// 라이브룸 채팅 (d = 후원 메시지 강조, c = 닉네임 색)
export const WATCH_CHAT = [
  { u: '유저A', m: 'ㅋㅋㅋㅋ', c: '#38bdf8', badge: '' },
  { u: '유저B', m: '오늘도 화이팅!', c: '#34d399', badge: '실버' },
  { u: '유저C', m: '룰렛 5,000원 → "벌칙 3번" 당첨', c: '#fbbf24', badge: 'VIP', d: true },
  { u: '유저D', m: '대박 ㄷㄷ', c: '#e879f9', badge: '골드' },
  { u: '유저E', m: '목표까지 얼마 안남음', c: '#38bdf8', badge: '' },
  { u: '유저F', m: 'ㅇㅈㅇㅈ', c: '#34d399', badge: '실버' },
];
// 라이브룸 엑셀방송 랭킹 (bc = 등급 배지 색)
export const WATCH_RANK = [
  { r: 1, u: '유저C', amt: 82000, badge: 'VIP', bc: '#e879f9' },
  { r: 2, u: '유저A', amt: 51000, badge: '골드', bc: '#fbbf24' },
  { r: 3, u: '유저F', amt: 30000, badge: '실버', bc: '#cbd5e1' },
  { r: 4, u: '유저K', amt: 18500, badge: '', bc: '' },
];
// 랭킹 아래 '내 순위' 카드
export const WATCH_MY_RANK = { summary: '7위 · 12,000원', gap: '6위까지 3,500원 남음' };

// 로그인한 시청자 (상단바 캐시, 마이 화면). 금액은 화면에 보이는 그대로의 문자열이다.
export const WATCH_ME = {
  name: '투네이션 유저',
  handle: '@toon_user',
  grade: '골드 등급',
  intimacy: '친밀도 Lv.12',
  cash: '50,000',
  monthlyDonation: '128,000',
  following: '24',
};
