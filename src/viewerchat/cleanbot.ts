// 클린봇 — 프로토타입의 클라이언트 판정 파이프라인을 그대로 옮긴 것.
// normalize → toJamo → dictScore / spamScore / 광고 패턴 → judge
// 서버 호출 없이 클라이언트에서만 판정하며, 결과는 블라인드(개인 해제 가능)다.
// [서버 연결] 실서버: 판정은 서버 클린봇이 하고 메시지의 blind 필드로 내려준다(금칙어 사전도 서버 관리 API).
//   아래 LEET · DICT · ALLOW · AD_PATTERNS 사전은 지금 화면에서 거르는 흉내를 내기 위한 것이다.

import type { Judgement, BlindReason } from './types';

/* ── 1. normalize — 공백·특수문자 제거 + LEET 치환 ── */
// 숫자 · 기호를 비슷하게 생긴 글자로 바꾼다 (화면 흉내용 사전).
// 한 글자씩 치환하므로 두 글자 키 'ㅇ0'은 실제로 쓰이지 않는다 (값을 바꾸지 않으려고 남김).
const LEET: Record<string, string> = {
  '0': 'ㅇ', '1': 'l', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's',
  '|': 'l', '!': 'i', '+': 't', 'ㅇ0': 'ㅇ',
};

export function normalize(raw: string): string {
  let s = raw.toLowerCase();
  // NFKC로 호환 문자(전각 영숫자 등)를 표준 문자로 바꾼다.
  // 주의: 호환 자모(ㅅ·ㅋ 등)도 조합용 자모로 바뀌어 아래 정규식에서 지워진다 → 자음 · 모음만 쓴 글은 빈 문자열이 된다 (알려진 버그).
  //   그래서 'ㅅㅂ' 같은 글은 욕설 판정에서 빠진다. 결정 9-1: 욕설 판정은 실서버 클린봇에 맡기고 여기서는 고치지 않는다.
  //   도배 판정은 이 값이 비면 원문(공백 제거)으로 비교하므로 'ㅋㅋㅋ'도 같은 사람이 되풀이하면 잡힌다 (spamKey).
  s = s.normalize('NFKC');
  s = s.replace(/[\s​-‏﻿]/g, '');
  s = s.split('').map((ch) => LEET[ch] ?? ch).join('');
  // 한글 · 영문 · 숫자만 남긴다
  s = s.replace(/[^가-힣ㄱ-ㆎa-z0-9]/g, '');
  return s;
}

/* ── 2. toJamo — 한글 자모 분해 (초성 변형 우회 탐지) ── */
const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const JUNG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ'];
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

export function toJamo(s: string): string {
  let out = '';
  for (const ch of s) {
    const code = ch.charCodeAt(0) - 0xac00;
    if (code >= 0 && code <= 11171) {
      out += CHO[Math.floor(code / 588)] + JUNG[Math.floor((code % 588) / 28)] + JONG[code % 28];
    } else {
      out += ch;
    }
  }
  return out;
}

/* ── 3. dictScore — 금칙어 사전 + ALLOW 예외 ── */
// 자모 단위로도 매칭해 초성 변형 우회를 잡으려는 것이다.
// '시1발'처럼 숫자를 끼운 욕설은 LEET에서 '1'→'l'이 되어 통과한다.
//   결정 9-1: 잡지 않기로 했다 — 한글만 남겨 다시 보면 잡히지만 '1시 1발'·'개 3 같은' 같은 정상 글까지 가려진다.
//   이런 우회 표현은 실서버 클린봇이 판정한다.
// 주의: 'ㅅㅂ'처럼 자음만 쓴 글은 normalize에서 지워져 통과한다 (알려진 버그, 위 normalize 주석 참고).
// 'africa'는 테스트용으로 보이는 단어라 'africa 여행' 같은 글이 오탐된다 (값은 그대로 둠).
const DICT = [
  '시발', '씨발', '씨빨', '시바', '개새끼', '새끼', '병신', '븅신', '지랄', '좆', '좃',
  '니미', '엠창', '창녀', '걸레년', '미친놈', '미친년', '또라이', '꺼져', '죽어라',
  '엿먹어', '개같은', '호구새끼', '등신', '찌질이', 'africa', '섹스', '야동',
];
// 사전에 걸리지만 정상적으로 쓰이는 말은 예외로 둔다.
// 예외 단어 자리만 빼고 나머지를 검사한다 ('시바견'은 통과, '시바견 씨발'은 '씨발' 때문에 걸림).
const ALLOW = ['시바견', '시바이누', '새끼손가락', '새끼발가락', '개새김', '좆같이좋다'];

const DICT_JAMO = DICT.map(toJamo);

export function dictScore(norm: string): number {
  // 예외 단어는 공백으로 바꿔 지운다 (앞뒤 글자가 붙어 새 금칙어가 되지 않게 공백으로 끊는다)
  let s = norm;
  for (const a of ALLOW) s = s.split(normalize(a)).join(' ');
  const jamo = toJamo(s);
  let hits = 0;
  for (let i = 0; i < DICT.length; i++) {
    if (s.includes(DICT[i]) || jamo.includes(DICT_JAMO[i])) hits++;
  }
  return hits;
}

/* ── 4. spamScore — 같은 사람이 같은 말을 짧은 시간에 되풀이하면 도배 (결정 9-1) ── */
// 예전 규칙은 결정 9-1에 따라 모두 뺐다.
//  - '직전 6개 메시지와 같은 내용': 누가 말했는지 보지 않았다. 게다가 원문을 기억하고 정규화한 값과 비교해서 거의 걸리지 않았고,
//    비교만 고치면 문장 풀이 작은 가짜 채팅은 남이 한 말과 겹치는 일이 잦아 39%가 가려졌다.
//  - '같은 사람 연속 3~4번': 내용이 달라도 도배로 봐서, 내가 다른 말을 4번 이어서 보내도 가려졌다.
//  - '같은 글자 · 토막 반복'(ㅋㅋㅋ, 헤헤헤…): 한 메시지 안의 반복은 '같은 말을 되풀이'가 아니라서 뺐다.
// 횟수 · 시간 기준은 예전 코드에 없던 값이라 새로 정했다: 같은 사람이 같은 말을 30초 안에 3번째 보내면 도배.
// (가짜 채팅은 1.1초마다 사람 8명 × 문장 15개에서 무작위로 고르므로 이 조건에 걸리는 일이 거의 없다)
export const SPAM_REPEAT = 3;
export const SPAM_WINDOW_MS = 30_000;

export type SpamMemory = {
  /** 최근 30초 동안의 메시지 — 누가(uid) 무슨 말(key)을 언제(at, ms) 했는지 */
  history: { uid: string; key: string; at: number }[];
};

export const newSpamMemory = (): SpamMemory => ({ history: [] });

/** 같은 말인지 비교할 값 — 공백 · 기호 · 대소문자 차이는 같은 말로 본다. 정규화하면 비는 글('ㅋㅋㅋ' 등)은 원문에서 공백만 뺀다. */
export function spamKey(raw: string): string {
  return normalize(raw) || raw.toLowerCase().replace(/\s+/g, '');
}

/** 이번 메시지까지 세어 같은 사람이 같은 말을 SPAM_REPEAT번 하면 2점(= 도배), 아니면 0점. 원문을 넣는다. */
export function spamScore(raw: string, uid: string, mem: SpamMemory, now = Date.now()): number {
  const key = spamKey(raw);
  const before = mem.history.filter((h) => h.uid === uid && h.key === key && now - h.at < SPAM_WINDOW_MS).length;
  return before + 1 >= SPAM_REPEAT ? 2 : 0;
}

/** 판정한 메시지를 기억한다 (가려진 메시지도 센다). 30초가 지난 기록은 버린다. */
export function rememberSpam(raw: string, uid: string, mem: SpamMemory, now = Date.now()): SpamMemory {
  const history = mem.history.filter((h) => now - h.at < SPAM_WINDOW_MS);
  return { history: [...history, { uid, key: spamKey(raw), at: now }] };
}

/* ── 5. 광고 / 연락처 패턴 ── */
const AD_PATTERNS: RegExp[] = [
  /카톡|카카오톡|오픈채팅|오픈카톡|텔레|텔레그램|디코|디스코드추가/,
  /010[-.]?\d{3,4}[-.]?\d{4}/,
  /(https?:\/\/|www\.)[a-z0-9]/i,
  /[a-z0-9-]+\.(com|net|co\.kr|kr|io|me|tv|xyz|top|vip)\b/i,
  /토토|먹튀|카지노|바카라|슬롯|배팅|사설|꽁머니|입플|환전/,
  /선입금|계좌번호|무료체험|수익보장|고수익|부업/,
];

export function adScore(raw: string, norm: string): number {
  let score = 0;
  for (const re of AD_PATTERNS) {
    if (re.test(raw) || re.test(norm)) score += 2;
  }
  return score;
}

/* ── 6. judge ── */
export function judge(raw: string, uid: string, mem: SpamMemory, now = Date.now()): Judgement {
  const norm = normalize(raw);
  const spam = spamScore(raw, uid, mem, now);
  // 정규화하면 비는 글은 욕설 · 광고 판정을 건너뛰고 도배만 본다 (normalize 주석 참고)
  if (!norm) return spam >= 2 ? { verdict: 'blind', reason: '도배' } : { verdict: 'pass' };

  const dict = dictScore(norm);
  const ad = adScore(raw, norm);

  // 우선순위: 욕설 > 광고 > 도배
  let reason: BlindReason | null = null;
  if (dict >= 1) reason = '욕설/비속어';
  else if (ad >= 2) reason = '광고/의심';
  else if (spam >= 2) reason = '도배';

  return reason ? { verdict: 'blind', reason } : { verdict: 'pass' };
}
