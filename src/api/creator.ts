/**
 * 크리에이터 페이지(/creator) 서버 연결 지점.
 * 지금은 src/mock/creator.ts 의 값을 그대로(같은 참조로) 돌려준다. 실서버가 생기면 함수 몸통만 요청으로 바꾼다.
 * 화면 동작이 바뀌지 않도록 모두 동기 함수로 둔다.
 */
import { CREATOR_USER, CREATOR_CHANNEL, CREATOR_VIDEOS } from '../mock/creator';

export type { CreatorUser, CreatorChannel, CreatorVideo } from '../mock/creator';

export const creatorApi = {
  /** 로그인한 사용자 정보와 캐시·강냉이 잔액. 실서버: GET /me (잔액은 GET /me/wallet) */
  me: () => CREATOR_USER,
  /** 보고 있는 크리에이터 채널 정보. 실서버: GET /channels/{channelId} */
  channel: () => CREATOR_CHANNEL,
  /** 채널 영상 목록. 실서버: GET /channels/{channelId}/videos */
  videos: () => CREATOR_VIDEOS,
};
