// 시청 · 채널 화면 공용 표시 도우미 (⑦ 시청 · 채널 화면 기획서 기반).
// 라이브 목록 · 카테고리 목업 데이터와 타입은 src/mock/live.ts로 옮겼고, 화면은 src/api/live.ts(liveApi)로 받는다.
// 이 파일에는 서버와 무관한 화면용 포맷 함수만 남겼다.

export const formatViewers = (n: number) => n.toLocaleString('ko-KR');

export const formatElapsed = (min: number) => {
  if (min < 60) return `${min}분 전 시작`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h}시간 ${m}분 전 시작`;
};
