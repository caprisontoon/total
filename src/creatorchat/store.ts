// 크리에이터 채팅 상태 — 페이지가 소유하고, 본창 · 팝업이 BroadcastChannel로 동기화한다.
// 시청자 피드는 시간 슬롯으로 결정적으로 생성해 창이 여럿이어도 같은 내용을 본다.
// 정책(금칙어 치환 · 자동 검토 보류 · 참여 자격 · 제재)은 메시지가 "들어오는 시점"에 적용한다.
// 서버가 없어서 수신 · 판정 · 저장을 모두 이 훅 안에서 흉내 낸다. 실서버로 바꿀 자리는 `[서버 연결]` 주석으로 표시했다
// (판정 함수들은 실서버에서 서버 측 automod · 참여 자격 판정으로 옮겨 가고, 클라이언트는 결과만 받는다).

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChatMsg, LogEntry, LogKind, MyView, Poll, Policy, QnA, Sanction, SanctionKind } from './types';
import { creatorChatApi } from '../api/creatorChat';

// 서버 데이터 — 모듈을 불러올 때 한 번만 받아 둔다(원래 data.ts 상수를 import하던 것과 같은 참조).
const ME = creatorChatApi.me();
const POOL = creatorChatApi.feedPool();
const DEFAULT_POLICY = creatorChatApi.policy();
const DEFAULT_VIEW = creatorChatApi.myView();
const INITIAL_LOGS = creatorChatApi.moderationLogs();
const userOf = creatorChatApi.user;

const TICK_MS = 3000;   // 가짜 피드 한 칸(슬롯) 길이 — 3초마다 메시지 하나
const MAX_MSGS = 300;   // 피드 버퍼 상한(오래된 것부터 버림)
let seq = 0;
// [서버 연결] 메시지 · 로그 · 제재 ID — 실서버에서는 서버가 발급한 ID를 쓴다
const nid = (p = 'm') => `${p}${Date.now().toString(36)}${(++seq).toString(36)}`;

/* ── 정책 적용 ── */
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function applyBanned(text: string, policy: Policy): { text: string; replaced: boolean } {
  if (!policy.bannedWords.length) return { text, replaced: false };
  const re = new RegExp(policy.bannedWords.map(escapeRe).join('|'), 'g');
  const out = text.replace(re, policy.replacement || '***');
  return { text: out, replaced: out !== text };
}
const isGibberish = (t: string) => /(.)\1{14,}/.test(t) || /^[ㄱ-ㅎㅏ-ㅣ]{12,}$/.test(t.replace(/\s/g, ''));
const hasLink = (t: string) => /(https?:\/\/|www\.|open\.kakao|\.com|\.kr)/i.test(t);

function judgeHold(text: string, kind: string | undefined, policy: Policy): ChatMsg['held'] | undefined {
  if (policy.autoReview === 'off') return undefined;
  if (kind === 'spam' || hasLink(text)) return { reason: '광고 · 링크 의심', level: 'basic' };
  if (kind === 'toxic') return { reason: '욕설 · 비속어', level: 'basic' };
  if (policy.autoReview === 'strict' && isGibberish(text)) return { reason: '도배 · 무의미 문자', level: 'strict' };
  return undefined;
}

/** 참여 자격 게이트 — 통과 못 하면 메시지가 아예 들어오지 않는다 */
function passesGate(uid: string, policy: Policy, now: number): boolean {
  const u = userOf(uid);
  if (u.role === 'mod') return true; // 매니저는 게이트 예외
  if (u.subMonths !== undefined) return true; // 구독자도 예외 — 참여 자격 안내('매니저 · 구독자는 어떤 설정이든 채팅할 수 있어요')와 맞춘다
  if (policy.participation === 'follower' && u.followedDays === undefined && u.role !== 'sub') return false;
  if (policy.participation === 'follower' && policy.followerMinMin > 0 && (u.followedDays ?? 0) * 1440 < policy.followerMinMin) return false;
  if (policy.participation === 'sub' && u.subMonths === undefined) return false;
  if (policy.accountAgeHours > 0) {
    const ageH = (now - new Date(u.joinedAt).getTime()) / 36e5;
    if (ageH < policy.accountAgeHours) return false;
  }
  return true;
}

// 제재 종류 → 운영 로그 종류 (제재할 때와 해제할 때 같은 종류로 남긴다)
const SANCTION_LOG_KIND: Record<SanctionKind, LogKind> = { timeout: '타임아웃', hide: '숨기기', ban: '채팅금지', kick: '강제퇴장', blacklist: '블랙리스트', mute: '음소거', mod: '매니저' };

const EMOTE_ONLY_RE = /^[\p{Emoji}\p{Emoji_Presentation}\s]+$/u;

// 슬롯 번호(= 시각 / TICK_MS)로 POOL에서 메시지를 고른다. 같은 시각이면 어느 창에서든 같은 메시지가 나온다.
// [서버 연결] 실서버: 채팅 WebSocket(/ws/chat/:channel)으로 받은 메시지 — 지금은 POOL을 돌려 가며 만든다.
function fromSlot(s: number, policy: Policy): ChatMsg | null {
  const p = POOL[((s % POOL.length) + POOL.length) % POOL.length];
  const ts = s * TICK_MS;
  if (p.kind === 'join') return { id: `f${s}`, uid: p.uid, ts, type: 'sys', text: `🔔 ${userOf(p.uid).nick} 님이 입장했습니다` };
  if (p.kind === 'sub') return { id: `f${s}`, uid: p.uid, ts, type: 'sys', text: `💜 ${userOf(p.uid).nick} 님이 ${userOf(p.uid).subMonths ?? 3}개월 구독했습니다!` };
  if (!passesGate(p.uid, policy, ts)) return null;
  if (policy.emoteOnly && p.kind !== 'dono' && !EMOTE_ONLY_RE.test(p.text)) return null;
  const { text, replaced } = applyBanned(p.text, policy);
  if (p.kind === 'dono') return { id: `f${s}`, uid: p.uid, ts, type: 'dono', text, amount: p.amount, original: replaced ? p.text : undefined };
  return { id: `f${s}`, uid: p.uid, ts, type: 'chat', text, original: replaced ? p.text : undefined, held: judgeHold(p.text, p.kind, policy) };
}

/* ── 창 간 동기화 스냅샷 (크리에이터가 만든 상태만) ── */
type Snap = {
  /** 로컬 행동마다 증가하는 리비전 — 새로 열린 창의 기본값 스냅샷이 기존 창을 덮어쓰지 못하게 한다 */
  rev: number;
  at: number;
  mine: ChatMsg[]; deleted: string[]; approved: string[]; pinnedId: string | null;
  sanctions: Sanction[]; /** 해제한 제재 ID — 추가만 하는 병합에서 해제한 제재가 다른 창에서 되살아나지 않게 함께 보낸다 */ revoked: string[];
  policy: Policy; log: LogEntry[]; poll: Poll | null; qna: QnA;
  staff: { id: string; by: string; text: string; ts: number }[]; clearedBefore: number;
};

export function useCreatorChat(channelId: string, active: boolean) {
  const [feed, setFeed] = useState<ChatMsg[]>([]);
  const [mine, setMine] = useState<ChatMsg[]>([]);
  const [deleted, setDeleted] = useState<Set<string>>(new Set());
  const [approved, setApproved] = useState<Set<string>>(new Set());
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [sanctions, setSanctions] = useState<Sanction[]>([]);
  const [revoked, setRevoked] = useState<Set<string>>(new Set());
  const [policy, setPolicyState] = useState<Policy>(DEFAULT_POLICY);
  const [view, setViewState] = useState<MyView>(DEFAULT_VIEW);
  // 초기 운영 로그 — 목업은 '몇 분 전'만 들고 있어 마운트 시각 기준으로 at을 계산한다.
  const [log, setLog] = useState<LogEntry[]>(() => {
    const t = Date.now();
    return INITIAL_LOGS.map(({ agoMin, ...rest }) => ({ id: nid('l'), at: t - agoMin * 60000, ...rest }));
  });
  const [poll, setPoll] = useState<Poll | null>(null);
  const [qna, setQna] = useState<QnA>({ open: false, questions: [] });
  const [staff, setStaff] = useState<Snap['staff']>([]);
  const [clearedBefore, setClearedBefore] = useState(0);
  const [reactions, setReactions] = useState<{ id: string; emoji: string; x: number }[]>([]);
  const [rev, setRev] = useState(0);
  const revRef = useRef(0); revRef.current = rev;
  /** 로컬 행동 = 리비전 +1 (원격보다 항상 크게) */
  const bump = useCallback(() => setRev((r) => Math.max(r, revRef.current) + 1), []);

  const lastSlot = useRef(-1);
  const policyRef = useRef(policy); policyRef.current = policy;
  // 동작 함수가 지금 값을 읽을 때 쓴다(setState updater 안에서 부작용을 일으키지 않기 위해)
  const pollRef = useRef(poll); pollRef.current = poll;
  const sanctionsRef = useRef(sanctions); sanctionsRef.current = sanctions;
  const revokedRef = useRef(revoked); revokedRef.current = revoked;
  const bc = useRef<BroadcastChannel | null>(null);
  // 'hello'에 답할 때 마운트 시점 클로저가 아니라 지금 상태를 보내야 한다
  const snapRef = useRef<Snap | null>(null);

  /* 초기 채움 + 결정적 피드 */
  // [서버 연결] 실서버: 입장 시 최근 메시지 조회(GET /chat/messages?limit=) + WebSocket 구독 — 지금은 직전 10슬롯을 채우고 500ms마다 새 슬롯을 확인한다.
  // 주기(500ms)를 슬롯(3초)보다 짧게 둔 건 탭이 잠깐 멈췄다 돌아와도 밀린 슬롯을 한꺼번에 따라잡게 하려는 것.
  useEffect(() => {
    const now = Math.floor(Date.now() / TICK_MS);
    const seed: ChatMsg[] = [];
    for (let s = now - 9; s <= now; s++) { const m = fromSlot(s, policyRef.current); if (m) seed.push(m); }
    setFeed(seed); lastSlot.current = now;
  }, [channelId]);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => {
      const slot = Math.floor(Date.now() / TICK_MS);
      if (slot <= lastSlot.current) return;
      const add: ChatMsg[] = [];
      for (let s = lastSlot.current + 1; s <= slot; s++) { const m = fromSlot(s, policyRef.current); if (m) add.push(m); }
      lastSlot.current = slot;
      if (add.length) setFeed((f) => [...f, ...add].slice(-MAX_MSGS));
      // 투표 진행 중이면 시청자가 표를 던진다
      // [서버 연결] 실서버: 득표 WebSocket 이벤트 — 지금은 창마다 Math.random으로 표를 늘린다.
      setPoll((p) => (p && !p.closed ? { ...p, options: p.options.map((o, i) => ({ ...o, votes: o.votes + (Math.random() < (i === 0 ? 0.5 : 0.35) ? 1 : 0) })) } : p));
    }, 500);
    return () => clearInterval(t);
  }, [active]);

  /* Q&A가 열려 있으면 물음표 메시지를 질문 큐로 */
  // [서버 연결] 실서버: 질문 이벤트 구독(서버가 분류) — 지금은 피드 마지막 메시지의 물음표 · 어미로 판단한다.
  // 지난번에 살펴본 피드 시각 — 한 번에 여러 슬롯이 들어와도(탭이 백그라운드였다 돌아올 때 등) 사이의 질문을 놓치지 않게 새로 들어온 것을 모두 본다.
  // 세션을 열 때는 그 순간 피드의 마지막 메시지부터 본다(예전 질문을 한꺼번에 끌어오지 않도록).
  const qnaSeenTs = useRef(0);
  useEffect(() => {
    if (!qna.open) return;
    const last = feed[feed.length - 1];
    qnaSeenTs.current = last ? last.ts - 1 : 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qna.open]);
  useEffect(() => {
    if (!qna.open) return;
    const fresh = feed.filter((m) => m.ts > qnaSeenTs.current);
    if (!fresh.length) return;
    qnaSeenTs.current = fresh[fresh.length - 1].ts;
    const add = fresh.filter((m) => m.type === 'chat' && !m.held && /\?|나요|까요/.test(m.text) && !qna.questions.some((q) => q.id === m.id));
    if (add.length) setQna((q) => ({ ...q, questions: [...q.questions, ...add.filter((m) => !q.questions.some((x) => x.id === m.id)).map((m) => ({ id: m.id, uid: m.uid, text: m.text, answered: false }))] }));
  }, [feed, qna.open, qna.questions]);

  /* 동기화 — 크리에이터가 바꾼 상태를 스냅샷으로 보낸다 */
  // 서버가 없으니 본창과 팝업이 BroadcastChannel(같은 브라우저 · 같은 출처의 창끼리 쓰는 메시지 통로)로 상태를 통째로 주고받는다.
  // 새 창은 'hello'를 보내고, 이미 열린 창이 지금 스냅샷으로 답한다. 목록형은 합치고, 객체형은 리비전이 큰 쪽을 따른다.
  // [서버 연결] 실서버: 각 창이 채팅 서버에 붙어 같은 이벤트를 받으므로 이 동기화는 필요 없어진다.
  const snap = useMemo<Snap>(() => ({
    rev, at: Date.now(), mine, deleted: [...deleted], approved: [...approved], pinnedId, sanctions, revoked: [...revoked], policy, log, poll, qna, staff, clearedBefore,
  }), [rev, mine, deleted, approved, pinnedId, sanctions, revoked, policy, log, poll, qna, staff, clearedBefore]);
  snapRef.current = snap;
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(`toon-creator-chat-${channelId}`);
    bc.current = ch;
    ch.onmessage = (e) => {
      const d = e.data as { type: string; snap?: Snap };
      if (d.type === 'hello') { if (snapRef.current) ch.postMessage({ type: 'snap', snap: snapRef.current }); return; }
      if (d.type !== 'snap' || !d.snap) return;
      const s = d.snap;
      // 집합형 — 새 항목이 없으면 같은 참조를 돌려 재렌더(→ 재전송 루프)를 막는다
      const mergeById = <T extends { id: string }>(cur: T[], inc: T[], sortKey: (t: T) => number) => {
        const ids = new Set(cur.map((x) => x.id)); const add = inc.filter((x) => !ids.has(x.id));
        return add.length ? [...cur, ...add].sort((a, b) => sortKey(a) - sortKey(b)) : cur;
      };
      const mergeSet = (cur: Set<string>, inc: string[]) => { const add = inc.filter((x) => !cur.has(x)); return add.length ? new Set([...cur, ...add]) : cur; };
      setMine((m) => mergeById(m, s.mine, (x) => x.ts));
      setDeleted((x) => mergeSet(x, s.deleted));
      setApproved((x) => mergeSet(x, s.approved));
      // 제재 — 어느 창에서든 해제한 ID는 받지도 남기지도 않는다
      const incRevoked = s.revoked ?? [];
      setRevoked((x) => mergeSet(x, incRevoked));
      setSanctions((x) => {
        const gone = new Set([...revokedRef.current, ...incRevoked]);
        const merged = mergeById(x, s.sanctions.filter((y) => !gone.has(y.id)), (y) => y.at);
        const kept = merged.filter((y) => !gone.has(y.id));
        return kept.length === merged.length ? merged : kept;
      });
      setLog((x) => mergeById(x, s.log, (y) => y.at));
      setStaff((x) => mergeById(x, s.staff, (y) => y.ts));
      setClearedBefore((c) => Math.max(c, s.clearedBefore));
      // 객체형(정책 · 고정 · 투표 · Q&A) — 상대가 더 최신 리비전일 때만 받아들인다
      if (s.rev > revRef.current) {
        setPinnedId(s.pinnedId); setPolicyState(s.policy); setPoll(s.poll); setQna(s.qna);
        setRev(s.rev);
      }
    };
    ch.postMessage({ type: 'hello' });
    return () => { ch.close(); bc.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelId]);
  useEffect(() => { bc.current?.postMessage({ type: 'snap', snap }); }, [snap]);

  /* 로그 */
  const addLog = useCallback((kind: LogKind, target: string, detail: string, by: string = ME.nick) => {
    setLog((l) => [...l, { id: nid('l'), at: Date.now(), by, kind, target, detail }].slice(-200));
  }, []);

  /* 크리에이터 행동 — 모두 로컬 상태만 바꾸고 bump()로 리비전을 올려 다른 창에 스냅샷을 보낸다 */
  // [서버 연결] 실서버: POST /chat/messages — 지금은 내 메시지 목록(mine)에만 넣는다.
  const send = useCallback((text: string, type: 'chat' | 'notice' | 'warn' = 'chat', replyTo?: string) => {
    const m: ChatMsg = { id: nid('c'), uid: ME.uid, text, ts: Date.now(), type, replyTo };
    setMine((x) => [...x, m]); bump();
  }, [bump]);
  // [서버 연결] 실서버: DELETE /chat/messages/:id — 지금은 삭제 집합에 넣어 화면에서 숨긴다.
  const remove = useCallback((m: ChatMsg) => {
    setDeleted((d) => new Set(d).add(m.id));
    if (pinnedId === m.id) setPinnedId(null);
    addLog('삭제', userOf(m.uid).nick, `"${m.text.slice(0, 30)}"`); bump();
  }, [addLog, pinnedId, bump]);
  // [서버 연결] 실서버: PUT /chat/pin (해제는 DELETE /chat/pin) — 지금은 로컬 상태만 바꾼다.
  const pin = useCallback((m: ChatMsg | null) => {
    setPinnedId(m ? m.id : null);
    if (m) addLog('고정', userOf(m.uid).nick, `"${m.text.slice(0, 30)}"`); else addLog('고정 해제', '—', '');
    bump();
  }, [addLog, bump]);
  // [서버 연결] 실서버: POST /chat/held/:id/approve | reject — 지금은 승인 · 삭제 집합에만 넣는다.
  const resolveHeld = useCallback((m: ChatMsg, approve: boolean) => {
    if (approve) { setApproved((a) => new Set(a).add(m.id)); addLog('보류 승인', userOf(m.uid).nick, `"${m.text.slice(0, 30)}"`); }
    else { setDeleted((d) => new Set(d).add(m.id)); addLog('보류 삭제', userOf(m.uid).nick, `${m.held?.reason ?? ''} · "${m.text.slice(0, 30)}"`); }
    bump();
  }, [addLog, bump]);
  // [서버 연결] 실서버: POST /chat/sanctions (매니저 임명은 POST /channel/staff) — 지금은 제재 목록에만 넣는다.
  const sanction = useCallback((uid: string, kind: SanctionKind, opts?: { sec?: number; reason?: string }) => {
    // 같은 사용자에게 같은 종류의 제재가 이미 걸려 있으면 — 타임아웃은 새 시간으로 바꾸고, 나머지는 겹쳐 쌓지 않는다(연타 방지)
    const nowMs = Date.now();
    const dup = sanctionsRef.current.filter((y) => y.uid === uid && y.kind === kind && (!y.until || y.until > nowMs));
    if (dup.length && kind !== 'timeout') return dup[0];
    const s: Sanction = { id: nid('s'), uid, kind, until: opts?.sec ? Date.now() + opts.sec * 1000 : undefined, by: ME.nick, at: Date.now(), reason: opts?.reason };
    if (dup.length) {
      const ids = new Set(dup.map((y) => y.id));
      setRevoked((r) => new Set([...r, ...ids]));
      setSanctions((x) => [...x.filter((y) => !ids.has(y.id)), s]);
    } else setSanctions((x) => [...x, s]);
    const dur = opts?.sec ? (opts.sec >= 3600 ? `${opts.sec / 3600}시간` : opts.sec >= 60 ? `${opts.sec / 60}분` : `${opts.sec}초`) : '영구';
    addLog(SANCTION_LOG_KIND[kind], userOf(uid).nick, [kind === 'timeout' ? dur : '', opts?.reason ?? ''].filter(Boolean).join(' · '));
    bump();
    return s;
  }, [addLog, bump]);
  // [서버 연결] 실서버: DELETE /chat/sanctions/:id — 지금은 제재 목록에서만 뺀다.
  const unsanction = useCallback((id: string) => {
    // 로그는 updater 밖에서 남긴다(StrictMode에서 updater가 두 번 돌아 로그가 2건 쌓이지 않게). 로그 종류는 제재 종류를 따른다.
    const s = sanctionsRef.current.find((y) => y.id === id);
    if (s) addLog(SANCTION_LOG_KIND[s.kind], userOf(s.uid).nick, `${s.kind} 해제`);
    setSanctions((x) => x.filter((y) => y.id !== id));
    setRevoked((r) => (r.has(id) ? r : new Set(r).add(id)));
    bump();
  }, [addLog, bump]);
  // [서버 연결] 실서버: PUT /chat/policy — 지금은 로컬 정책만 바꾼다(다음에 들어오는 메시지부터 적용).
  const setPolicy = useCallback((patch: Partial<Policy>, logDetail?: { kind: LogKind; detail: string }) => {
    setPolicyState((p) => ({ ...p, ...patch }));
    if (logDetail) addLog(logDetail.kind, '채팅', logDetail.detail);
    bump();
  }, [addLog, bump]);
  // 내 화면 설정은 이 창에서만 쓴다(스냅샷에 넣지 않음). [서버 연결] 저장하려면 PUT /me/chat-view 또는 localStorage
  const setView = useCallback((patch: Partial<MyView>) => setViewState((v) => ({ ...v, ...patch })), []);
  // [서버 연결] 실서버: POST /chat/clear — 지금은 이 시각 이전 메시지를 화면에서 숨긴다.
  const clear = useCallback(() => { setClearedBefore(Date.now()); addLog('초기화', '채팅', '전체 메시지 지움'); bump(); }, [addLog, bump]);
  // 창(패널)이 사라질 때 남은 리액션 타이머 정리
  const reactTimers = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  useEffect(() => () => { for (const t of reactTimers.current) clearTimeout(t); reactTimers.current.clear(); }, []);
  // [서버 연결] 실서버: POST /chat/reactions — 지금은 내 화면에 1.8초 떠오르는 효과만 보여 준다.
  const react = useCallback((emoji: string) => {
    const r = { id: nid('r'), emoji, x: 10 + Math.random() * 80 };
    setReactions((x) => [...x, r]);
    const t = setTimeout(() => { reactTimers.current.delete(t); setReactions((x) => x.filter((y) => y.id !== r.id)); }, 1800);
    reactTimers.current.add(t);
  }, []);
  // [서버 연결] 실서버: POST /chat/polls · POST /chat/polls/:id/close · Q&A는 PUT /chat/qna, POST /chat/qna/:id/answer — 지금은 로컬 상태만 바꾼다.
  const startPoll = useCallback((question: string, options: string[]) => { setPoll({ question, options: options.map((label) => ({ label, votes: 0 })), closed: false }); addLog('투표', '투표', `시작 · "${question}"`); bump(); }, [addLog, bump]);
  const endPoll = useCallback(() => {
    // 결과 공지 · 로그는 updater 밖에서 한 번만 만든다(StrictMode에서 updater가 두 번 돌아 2건씩 쌓이지 않게).
    const p = pollRef.current;
    if (p) {
      const total = p.options.reduce((a, o) => a + o.votes, 0);
      const win = [...p.options].sort((a, b) => b.votes - a.votes)[0];
      const notice: ChatMsg = { id: nid('c'), uid: ME.uid, ts: Date.now(), type: 'notice', text: `🗳️ 투표 결과 — "${win.label}" ${total ? Math.round((win.votes / total) * 100) : 0}% (총 ${total}표)` };
      setMine((x) => [...x, notice]);
      addLog('투표', '투표', `종료 · "${p.question}"`);
      setPoll((cur) => (cur ? { ...cur, closed: true } : cur));
    }
    bump();
  }, [addLog, bump]);
  const toggleQna = useCallback((open: boolean) => { setQna((q) => (open ? { open: true, questions: q.questions } : { open: false, questions: q.questions.filter((x) => x.answered) })); bump(); }, [bump]);
  const answerQ = useCallback((id: string) => { setQna((q) => ({ ...q, questions: q.questions.map((x) => (x.id === id ? { ...x, answered: true } : x)) })); bump(); }, [bump]);
  // [서버 연결] 실서버: POST /chat/staff(매니저 채팅) — 지금은 로컬 목록에만 넣는다.
  const sendStaff = useCallback((text: string) => { setStaff((s) => [...s, { id: nid('st'), by: ME.nick, text, ts: Date.now() }]); bump(); }, [bump]);

  /* 파생 */
  const now = Date.now();
  const activeSanctions = useMemo(() => sanctions.filter((s) => !s.until || s.until > now), [sanctions, now]);
  const sanctionOf = useCallback((uid: string, kind?: SanctionKind) => activeSanctions.filter((s) => s.uid === uid && (!kind || s.kind === kind)), [activeSanctions]);
  const isSilenced = useCallback((uid: string) => activeSanctions.some((s) => s.uid === uid && ['timeout', 'ban', 'kick', 'blacklist'].includes(s.kind)), [activeSanctions]);

  const all = useMemo(() => [...feed, ...mine].filter((m) => m.ts >= clearedBefore).sort((a, b) => a.ts - b.ts), [feed, mine, clearedBefore]);
  const held = useMemo(() => all.filter((m) => m.held && !approved.has(m.id) && !deleted.has(m.id)), [all, approved, deleted]);
  /** 화면에 보이는 목록 — 삭제 · 보류 · 제재 · 음소거 · 입장 표시 · 필터 뷰를 적용 */
  const visible = useMemo(() => all.filter((m) => {
    if (deleted.has(m.id)) return false;
    if (m.held && !approved.has(m.id)) return false;
    if (m.type === 'sys' && m.text.startsWith('🔔') && !view.showJoins) return false;
    if (m.type === 'modlog' && !view.showModActivity) return false;
    if (m.uid !== ME.uid && isSilenced(m.uid)) return false;
    if (activeSanctions.some((s) => s.uid === m.uid && s.kind === 'mute')) return false;
    // '주요 채팅'은 저품질(반복 문자)까지 걸러 보여준다 — 라벨로 드러난 필터
    if (policy.view === 'filtered' && m.type === 'chat' && isGibberish(m.text) && !approved.has(m.id)) return false;
    return true;
  }), [all, deleted, approved, view.showJoins, view.showModActivity, isSilenced, activeSanctions, policy.view]);
  const pinned = useMemo(() => (pinnedId ? all.find((m) => m.id === pinnedId) ?? null : null), [all, pinnedId]);
  const gifts = useMemo(() => all.filter((m) => m.type === 'dono' && !deleted.has(m.id)), [all, deleted]);
  const participants = useMemo(() => {
    const seen = new Map<string, { uid: string; count: number; last: number }>();
    for (const m of all) if (m.uid !== ME.uid && m.type !== 'sys') { const e = seen.get(m.uid); seen.set(m.uid, { uid: m.uid, count: (e?.count ?? 0) + 1, last: m.ts }); }
    return [...seen.values()].sort((a, b) => b.last - a.last);
  }, [all]);
  /** 탑 팬 XP — 채팅 10 · 후원 1,000원당 10. 스트림 단위로 리셋 (YT §2-1) */
  const topFans = useMemo(() => {
    const xp = new Map<string, number>();
    for (const m of all) { if (m.uid === ME.uid || deleted.has(m.id)) continue; if (m.type === 'chat') xp.set(m.uid, (xp.get(m.uid) ?? 0) + 10); if (m.type === 'dono') xp.set(m.uid, (xp.get(m.uid) ?? 0) + Math.round((m.amount ?? 0) / 100)); }
    return [...xp.entries()].map(([uid, v]) => ({ uid, xp: v })).sort((a, b) => b.xp - a.xp);
  }, [all, deleted]);
  const top3 = useMemo(() => new Set(topFans.slice(0, 3).map((t) => t.uid)), [topFans]);
  const historyOf = useCallback((uid: string) => all.filter((m) => m.uid === uid && m.type !== 'sys'), [all]);
  // 채팅 참여율 = 채팅한 사람 / 시청자. [서버 연결] 분모 1204는 고정값 — 실서버: 실시간 시청자 수
  const chatRate = participants.length ? Math.round((participants.length / 1204) * 1000) / 10 : 0;

  return {
    visible, held, pinned, gifts, participants, topFans, top3, log, policy, view, poll, qna, staff, reactions, sanctions: activeSanctions, allSanctions: sanctions, chatRate,
    send, remove, pin, resolveHeld, sanction, unsanction, sanctionOf, isSilenced, setPolicy, setView, clear, react, startPoll, endPoll, toggleQna, answerQ, sendStaff, historyOf,
    totalCount: all.length,
  };
}

export type CreatorChat = ReturnType<typeof useCreatorChat>;
