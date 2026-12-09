// 라이브 방송(방송 관리 · 방송 설정 · 방송 분석) 목업 데이터.
// 실서버가 내려줄 값(인제스트 주소 · 채널 정보 · 카테고리 · 권장 인코딩 · 저장된 방송 정보 · 회차 분석 원본)을
// 화면 코드에서 떼어 여기에 모았다. 화면은 이 파일을 직접 쓰지 않고 src/api/broadcast.ts(`broadcastApi`)를 거친다.
// 값 · 순서 · 생성 로직은 원래 화면 파일에 있던 그대로다.

/* ── 방송 관리 · 방송 설정 (원래 BroadcastSettingsPage.tsx) ── */

export const SERVER_URL = 'rtmp://live.toonation.com/app';
export const CHANNEL_NAME = 'YM상사';
export const CATEGORIES = ['게임', '토크', '음악', '먹방', '아트', '금융', '스포츠', '교육', '기타'];

// 권장 인코딩 설정 (벤치마킹 #19 · KICK 유일 패턴) — 읽기 전용 2열 표 + 필드별 복사.
// 값은 ②번 개발자 회신(화질 단계 · 비트레이트 상한) 전 잠정값이다.
export const ENCODING: { k: string; v: string; note?: string }[] = [
  { k: '해상도', v: '1920x1080' },
  { k: '프레임레이트', v: '60fps', note: '30fps도 지원' },
  { k: '레이트 제어', v: 'CBR', note: '고정 비트레이트' },
  { k: '비트레이트', v: '6000 kbps', note: '상한은 정책 확정 후 안내' },
  { k: '키프레임 간격', v: '2초', note: '0(자동)은 권장하지 않음' },
  { k: '인코더', v: 'x264 / NVENC (H.264)' },
  { k: '오디오', v: '160 kbps · 48 kHz · 스테레오' },
];

export type BroadcastForm = { title: string; category: string; tags: string[]; thumb: string | null; chat: 'all' | 'follower' | 'off'; slow: number; age: 'all' | 'restricted'; hidden: boolean };
export const INITIAL_FORM: BroadcastForm = { title: '', category: '토크', tags: ['엑셀방송'], thumb: null, chat: 'all', slow: 0, age: 'all', hidden: false };

/* ── 방송 분석 (원래 BroadcastAnalyticsPage.tsx) ── */

export type EndReason = 'normal' | 'timeout' | 'forced';

export type Suspend = { atMin: number; durSec: number; recovered: boolean };
export type InfoChange = { atMin: number; field: '제목' | '카테고리' | '태그'; before: string; after: string };
// 후원 이벤트 — 회차 경과 시간(atMin) 기준. 벤치마킹 §5-1 "어떤 순간이 후원을 만들었는가"의 축.
// 다시보기 딥링크는 2단계지만, 경과 시간축과 후원 시각을 잇는 필드는 지금 확보해야 소급이 된다(§10-5).
export type Donation = { atMin: number; amount: number; nick: string; kind: '일반' | '영상' | '룰렛' | '미션' };
export type Session = {
  id: string; startedAt: string; title: string; category: string; durationMin: number;
  peak: number; avg: number; unique: number; chats: number; end: EndReason; endNote?: string;
  bitrate: number; latency: number; suspends: Suspend[]; changes: InfoChange[]; donations: Donation[]; seed: number;
};

export const SESSIONS: Session[] = [
  { id: 's12', startedAt: '2026-09-16 20:03', title: '오늘도 겜방 ㅎㅎ', category: '게임', durationMin: 134, peak: 1502, avg: 612, unique: 3801, chats: 340, end: 'normal', bitrate: 6000, latency: 2.1, seed: 7, donations: [{ atMin: 18, amount: 5000, nick: '방울토마토', kind: '일반' }, { atMin: 61, amount: 10000, nick: '가을하늘', kind: '일반' }, { atMin: 64, amount: 30000, nick: '열혈나나팬', kind: '영상' }, { atMin: 66, amount: 5000, nick: '민트초코', kind: '일반' }, { atMin: 67, amount: 20000, nick: '출근중', kind: '룰렛' }, { atMin: 90, amount: 3000, nick: '밤샘러', kind: '일반' }, { atMin: 121, amount: 50000, nick: '열혈나나팬', kind: '미션' }],
    suspends: [{ atMin: 42, durSec: 38, recovered: true }, { atMin: 97, durSec: 34, recovered: true }],
    changes: [{ atMin: 0, field: '제목', before: '—', after: '오늘도 겜방 ㅎㅎ' }, { atMin: 63, field: '카테고리', before: '토크', after: '게임' }, { atMin: 88, field: '태그', before: '#겜방', after: '#겜방 #신작' }] },
  { id: 's11', startedAt: '2026-09-15 19:55', title: '신작 첫인상', category: '게임', durationMin: 108, peak: 1204, avg: 540, unique: 2910, chats: 285, end: 'normal', bitrate: 5800, latency: 2.3, seed: 3, donations: [{ atMin: 12, amount: 5000, nick: '해방촌주민', kind: '일반' }, { atMin: 44, amount: 10000, nick: '사진사', kind: '일반' }, { atMin: 46, amount: 10000, nick: '자두사랑', kind: '영상' }, { atMin: 95, amount: 5000, nick: '퇴근길', kind: '일반' }],
    suspends: [{ atMin: 70, durSec: 52, recovered: true }],
    changes: [{ atMin: 0, field: '제목', before: '—', after: '신작 첫인상' }] },
  { id: 's10', startedAt: '2026-09-14 21:10', title: '저스트채팅', category: '토크', durationMin: 41, peak: 455, avg: 210, unique: 980, chats: 120, end: 'timeout', endNote: '재접속 허용 시간 90초를 초과해 자동 종료되었습니다.', bitrate: 4200, latency: 3.4, seed: 11, donations: [{ atMin: 9, amount: 3000, nick: '여행덕후', kind: '일반' }],
    suspends: [{ atMin: 22, durSec: 47, recovered: true }, { atMin: 39, durSec: 90, recovered: false }],
    changes: [{ atMin: 0, field: '제목', before: '—', after: '저스트채팅' }] },
  { id: 's09', startedAt: '2026-09-13 20:00', title: '노래 방송', category: '음악', durationMin: 182, peak: 892, avg: 430, unique: 2240, chats: 410, end: 'normal', bitrate: 6000, latency: 2.0, seed: 5, donations: [{ atMin: 30, amount: 10000, nick: '건반요정', kind: '일반' }, { atMin: 74, amount: 5000, nick: '항공권사냥꾼', kind: '일반' }, { atMin: 118, amount: 20000, nick: '배낭러', kind: '영상' }, { atMin: 122, amount: 50000, nick: '유럽가고싶다', kind: '미션' }, { atMin: 125, amount: 10000, nick: '대기중', kind: '일반' }, { atMin: 160, amount: 5000, nick: '여행덕후', kind: '일반' }],
    suspends: [], changes: [{ atMin: 0, field: '제목', before: '—', after: '노래 방송' }, { atMin: 120, field: '태그', before: '#노래', after: '#노래 #신청곡' }] },
  { id: 's08', startedAt: '2026-09-12 19:30', title: '그림 방송', category: '아트', durationMin: 75, peak: 310, avg: 180, unique: 640, chats: 88, end: 'forced', endNote: '운영자 조치 — 정책 위반 신고 접수에 따른 강제 종료', bitrate: 5200, latency: 2.8, seed: 2, donations: [],
    suspends: [{ atMin: 31, durSec: 25, recovered: true }],
    changes: [{ atMin: 0, field: '제목', before: '—', after: '그림 방송' }] },
  { id: 's07', startedAt: '2026-09-10 20:20', title: '엑셀 방송 시즌 오픈', category: '토크', durationMin: 156, peak: 1310, avg: 588, unique: 3120, chats: 512, end: 'normal', bitrate: 6000, latency: 1.9, seed: 13, donations: [{ atMin: 5, amount: 10000, nick: '방울토마토', kind: '일반' }, { atMin: 40, amount: 30000, nick: '열혈나나팬', kind: '룰렛' }, { atMin: 41, amount: 10000, nick: '가을하늘', kind: '일반' }, { atMin: 43, amount: 100000, nick: '코디요정', kind: '미션' }, { atMin: 44, amount: 5000, nick: '지나가던1인', kind: '일반' }, { atMin: 110, amount: 20000, nick: '민트초코', kind: '영상' }, { atMin: 140, amount: 5000, nick: '출근중', kind: '일반' }],
    suspends: [{ atMin: 88, durSec: 41, recovered: true }],
    changes: [{ atMin: 0, field: '제목', before: '—', after: '엑셀 방송 시즌 오픈' }] },
  { id: 's06', startedAt: '2026-09-08 21:00', title: '심야 토크', category: '토크', durationMin: 96, peak: 640, avg: 305, unique: 1480, chats: 196, end: 'normal', bitrate: 5600, latency: 2.4, seed: 8, donations: [{ atMin: 50, amount: 5000, nick: '밤샘러', kind: '일반' }, { atMin: 80, amount: 10000, nick: '가을하늘', kind: '일반' }],
    suspends: [], changes: [{ atMin: 0, field: '제목', before: '—', after: '심야 토크' }] },
  { id: 's05', startedAt: '2026-09-05 19:40', title: '먹방 챌린지', category: '먹방', durationMin: 63, peak: 720, avg: 350, unique: 1620, chats: 240, end: 'normal', bitrate: 5900, latency: 2.2, seed: 4, donations: [{ atMin: 20, amount: 10000, nick: '하나', kind: '일반' }, { atMin: 22, amount: 5000, nick: '카밀마녀', kind: '일반' }, { atMin: 55, amount: 30000, nick: '깨꿈온', kind: '영상' }],
    suspends: [{ atMin: 25, durSec: 30, recovered: true }],
    changes: [{ atMin: 0, field: '제목', before: '—', after: '먹방 챌린지' }] },
];

// 회차별 시청자 추이 — seed 기반 결정적 생성(일시중단 구간은 null → 차트 선이 끊긴다).
// 실서버는 집계된 시계열을 그대로 내려주므로 이 생성 함수는 목업에만 있다.
export function buildSeries(s: Session, intervalMin: number) {
  const pts: { t: number; v: number | null }[] = [];
  let r = s.seed * 9301 + 49297;
  const rand = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
  for (let t = 0; t <= s.durationMin; t += intervalMin) {
    const p = t / s.durationMin;
    const shape = Math.sin(Math.PI * Math.min(1, p * 1.15)) ** 0.65;          // 완만한 상승→피크→하강
    const wobble = 0.9 + rand() * 0.2;
    const down = s.suspends.some((x) => t >= x.atMin && t < x.atMin + x.durSec / 60 + intervalMin);
    pts.push({ t, v: down ? null : Math.max(0, Math.round(s.peak * shape * wobble)) });
  }
  const live = pts.filter((p) => p.v !== null) as { t: number; v: number }[];
  if (live.length) { const i = live.reduce((a, b) => (b.v > a.v ? b : a)); i.v = s.peak; }
  return pts;
}
