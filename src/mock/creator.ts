/**
 * 크리에이터 페이지(/creator) 목업 데이터.
 * 실서버가 생기면 로그인한 사용자 정보·잔액, 채널 정보, 채널 영상 목록은 서버가 내려준다.
 * 화면은 이 파일을 직접 가져오지 않고 src/api/creator.ts 의 creatorApi 를 거친다.
 */

// 로그인한 사용자(사이드바 프로필). 금액은 화면에 보이는 그대로의 문자열이다.
// 이름·소셜 ID는 실제 사람으로 오해받지 않도록 가짜 값(홍길동 · example.com)을 쓴다. 미리보기 주소를 외부에 보여 줄 수 있어서다.
export interface CreatorUser {
  level: string;
  grade: string;
  name: string;
  socialId: string;
  cash: string;
  corn: string;
}

export const CREATOR_USER: CreatorUser = {
  level: 'LV.50',
  grade: '블랙 다이아',
  name: '홍길동',
  socialId: 'tester@example.com',
  cash: '27,422,490',
  corn: '9,792,431',
};

// 지금 보고 있는 크리에이터 채널. id는 시청 화면 경로(/live/:channelId)에 쓴다.
export interface CreatorChannel {
  id: string;
  name: string;
  intro: string;
}

export const CREATOR_CHANNEL: CreatorChannel = {
  id: 'ym',
  name: 'YM상사',
  intro: '제 방송을 시청해주셔서 감사합니다. ...',
};

export interface CreatorVideo {
  id: number;
  title: string;
  duration: string;
  views: string;
  likes: string;
  date: string;
  thumbnail: string;
  description: string;
}

// 채널 영상 목록 ('채널 영상' 버튼). 설명은 모두 같은 예시 문구다.
export const CREATOR_VIDEOS: CreatorVideo[] = [
  {
    id: 1,
    title: 'YM상사 합동 방송 하이라이트 퓨리 하연이 샤빈 인민 영민',
    duration: '3:07:19',
    views: '3.7K',
    likes: '146',
    date: '오늘',
    thumbnail: 'https://picsum.photos/seed/video1/400/225',
    description: '🔥 YM상사 드디어 오픈합니다 🔥 3월 3일 화요일 오후 5시 엑셀 방송의 새로운 판이 시작됩니다 기다리셨던 분들 많으시죠 그동안 준비 많이 했고 멤버 한 명 한 명 신중하게 구성했습니다 이번 YM상사는 ✔ 실력 있는 멤버 라인업 ✔ 매력 있는 캐릭터 조합 ✔ 제대로 준비한 콘텐츠 구성 ✔ 텐션 터지는 엑셀 방송 ✔ 시청자 참여형 재미 요소 단순한 엑셀이 아니라 "판을 만드는 엑셀"로 가보겠습니다 각 멤버들의 ...'
  },
  {
    id: 2,
    title: '고하연 - 댄스 챌린지 반응 미쳤다ㄷㄷㄷ',
    duration: '0:37',
    views: '594',
    likes: '15',
    date: '오늘',
    thumbnail: 'https://picsum.photos/seed/video2/400/225',
    description: '🔥 YM상사 드디어 오픈합니다 🔥 3월 3일 화요일 오후 5시 엑셀 방송의 새로운 판이 시작됩니다 기다리셨던 분들 많으시죠 그동안 준비 많이 했고 멤버 한 명 한 명 신중하게 구성했습니다 이번 YM상사는 ✔ 실력 있는 멤버 라인업 ✔ 매력 있는 캐릭터 조합 ✔ 제대로 준비한 콘텐츠 구성 ✔ 텐션 터지는 엑셀 방송 ✔ 시청자 참여형 재미 요소 단순한 엑셀이 아니라 "판을 만드는 엑셀"로 가보겠습니다 각 멤버들의 ...'
  },
  {
    id: 3,
    title: '꿀잼 200% 성대모사에 빵터진 영민 ㅋㅋㅋ',
    duration: '1:23',
    views: '1.2K',
    likes: '14',
    date: '오늘',
    thumbnail: 'https://picsum.photos/seed/video3/400/225',
    description: '🔥 YM상사 드디어 오픈합니다 🔥 3월 3일 화요일 오후 5시 엑셀 방송의 새로운 판이 시작됩니다 기다리셨던 분들 많으시죠 그동안 준비 많이 했고 멤버 한 명 한 명 신중하게 구성했습니다 이번 YM상사는 ✔ 실력 있는 멤버 라인업 ✔ 매력 있는 캐릭터 조합 ✔ 제대로 준비한 콘텐츠 구성 ✔ 텐션 터지는 엑셀 방송 ✔ 시청자 참여형 재미 요소 단순한 엑셀이 아니라 "판을 만드는 엑셀"로 가보겠습니다 각 멤버들의 ...'
  },
  {
    id: 4,
    title: '퓨리 - 공주들아 챌린지 너무 이쁘다ㄷㄷㄷ',
    duration: '0:35',
    views: '865',
    likes: '32',
    date: '오늘',
    thumbnail: 'https://picsum.photos/seed/video4/400/225',
    description: '🔥 YM상사 드디어 오픈합니다 🔥 3월 3일 화요일 오후 5시 엑셀 방송의 새로운 판이 시작됩니다 기다리셨던 분들 많으시죠 그동안 준비 많이 했고 멤버 한 명 한 명 신중하게 구성했습니다 이번 YM상사는 ✔ 실력 있는 멤버 라인업 ✔ 매력 있는 캐릭터 조합 ✔ 제대로 준비한 콘텐츠 구성 ✔ 텐션 터지는 엑셀 방송 ✔ 시청자 참여형 재미 요소 단순한 엑셀이 아니라 "판을 만드는 엑셀"로 가보겠습니다 각 멤버들의 ...'
  },
  {
    id: 5,
    title: 'YM상사 합동 방송 하이라이트 퓨리 하연이 샤빈 인민 영민',
    duration: '5:02:41',
    views: '8.5K',
    likes: '218',
    date: '오늘',
    thumbnail: 'https://picsum.photos/seed/video5/400/225',
    description: '🔥 YM상사 드디어 오픈합니다 🔥 3월 3일 화요일 오후 5시 엑셀 방송의 새로운 판이 시작됩니다 기다리셨던 분들 많으시죠 그동안 준비 많이 했고 멤버 한 명 한 명 신중하게 구성했습니다 이번 YM상사는 ✔ 실력 있는 멤버 라인업 ✔ 매력 있는 캐릭터 조합 ✔ 제대로 준비한 콘텐츠 구성 ✔ 텐션 터지는 엑셀 방송 ✔ 시청자 참여형 재미 요소 단순한 엑셀이 아니라 "판을 만드는 엑셀"로 가보겠습니다 각 멤버들의 ...'
  },
  {
    id: 6,
    title: 'WOP 춤 챌린지 - 영민 #영민 #YM상사 #댄스',
    duration: '0:24',
    views: '2.1K',
    likes: '21',
    date: '어제',
    thumbnail: 'https://picsum.photos/seed/video6/400/225',
    description: '🔥 YM상사 드디어 오픈합니다 🔥 3월 3일 화요일 오후 5시 엑셀 방송의 새로운 판이 시작됩니다 기다리셨던 분들 많으시죠 그동안 준비 많이 했고 멤버 한 명 한 명 신중하게 구성했습니다 이번 YM상사는 ✔ 실력 있는 멤버 라인업 ✔ 매력 있는 캐릭터 조합 ✔ 제대로 준비한 콘텐츠 구성 ✔ 텐션 터지는 엑셀 방송 ✔ 시청자 참여형 재미 요소 단순한 엑셀이 아니라 "판을 만드는 엑셀"로 가보겠습니다 각 멤버들의 ...'
  }
];
