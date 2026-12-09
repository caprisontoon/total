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
  //   고치면 가짜 채팅의 'ㅋㅋㅋㅋㅋ :ㅋㅋ:' 같은 문장이 늘 '도배'로 가려지므로 기획 결정 뒤에 고친다.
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
// 한글 사이에 끼운 숫자 · 영문('시1발' → LEET 뒤 '시l발')도 잡도록 한글만 남긴 문자열로 한 번 더 본다.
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
  const hangul = s.replace(/[^가-힣ㄱ-ㆎ ]/g, '');
  let hits = 0;
  for (let i = 0; i < DICT.length; i++) {
    if (s.includes(DICT[i]) || jamo.includes(DICT_JAMO[i]) || hangul.includes(DICT[i])) hits++;
  }
  return hits;
}

/* ── 4. spamScore — 직전 메시지 중복 · 문자 반복 · 연속 발화 ── */
export type SpamMemory = {
  /** 최근 메시지 본문 — spamScore는 정규화된 값과 비교하지만, 호출하는 쪽(hooks.ts)이 원문을 넣고 있어 중복 판정이 거의 안 된다 (알려진 버그) */
  recent: string[];
  /** uid → 연속 발화 횟수 */
  userReg: Record<string, number>;
  /** 마지막으로 말한 uid */
  lastUid: string | null;
};

export const newSpamMemory = (): SpamMemory => ({ recent: [], userReg: {}, lastUid: null });

export function spamScore(norm: string, uid: string, mem: SpamMemory): number {
  let score = 0;

  // 직전 메시지들과 완전히 같은 내용
  if (mem.recent.includes(norm)) score += 2;

  // 같은 문자 5회 이상 반복 (ㅋㅋㅋ 류는 흔하므로 임계를 높게 둔다)
  if (/(.)\1{5,}/.test(norm)) score += 1;
  // 같은 토막 3회 이상 반복
  if (/(.{2,6})\1{2,}/.test(norm)) score += 2;

  // 동일 유저 연속 발화
  const streak = mem.lastUid === uid ? (mem.userReg[uid] ?? 0) + 1 : 1;
  if (streak >= 4) score += 2;
  else if (streak >= 3) score += 1;

  return score;
}

export function rememberSpam(norm: string, uid: string, mem: SpamMemory): SpamMemory {
  const recent = [...mem.recent, norm].slice(-6);
  const streak = mem.lastUid === uid ? (mem.userReg[uid] ?? 0) + 1 : 1;
  return { recent, userReg: { ...mem.userReg, [uid]: streak }, lastUid: uid };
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
export function judge(raw: string, uid: string, mem: SpamMemory): Judgement {
  const norm = normalize(raw);
  if (!norm) return { verdict: 'pass' };

  const dict = dictScore(norm);
  const ad = adScore(raw, norm);
  const spam = spamScore(norm, uid, mem);

  // 우선순위: 욕설 > 광고 > 도배
  let reason: BlindReason | null = null;
  if (dict >= 1) reason = '욕설/비속어';
  else if (ad >= 2) reason = '광고/의심';
  else if (spam >= 2) reason = '도배';

  return reason ? { verdict: 'blind', reason } : { verdict: 'pass' };
}
