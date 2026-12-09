import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Play, Pause, Volume2, VolumeX, Maximize, Minimize, Settings, RectangleHorizontal,
  MessageSquare, MessageSquareOff, Flag, Star, Crown, Users, Wifi, WifiOff,
  Info, ChevronLeft, Share2, Lock, Check, Gauge, Zap, Activity, X, Bell, ExternalLink, Heart,
  PictureInPicture2, Headphones,
} from 'lucide-react';
import ViewerShell from './ViewerShell';
import { liveApi, type LiveStatus } from './api/live';
import { formatViewers, formatElapsed } from './liveData';
import LiveChat from './viewerchat/LiveChat';

// 채널 페이지 (시청) — ⑦-7-4 · 7-5. 자체 플레이어 + 채팅 + 그리드 설치 안내.
// 1단계 정책: 후원은 시청 화면 안이 아니라 기존 후원 페이지로 이동한다.
// 채널 정보는 liveApi로 받는다. 채팅 패널(viewerchat/LiveChat)은 지금 보는 채널과 별개인 목업 채널을 보여준다
// (방송 상태만 이 채널 것을 넘겨 오프라인이면 입력을 잠근다).
// 좁은 화면(결정 11-1 · 11-2): 1280px(xl) 미만에서는 채팅을 옆이 아니라 플레이어 · 방송 정보 아래에 둔다.
//   옆에 두면 방송 정보 칸이 좁아져 제목 · 태그가 한 글자씩 세로로 쌓이고 후원 버튼 줄이 채팅 밑으로 잘렸다.
//   휴대폰 너비(640px 미만)에서는 플레이어를 화면 끝까지 채운다. 1280px 이상 배치는 그대로다.

// '다른 라이브' 목록용 — 모듈이 처음 읽힐 때 한 번만 받아 둔다 (원래 모듈 상수였던 것과 같은 참조).
const LIVES = liveApi.lives();

type Quality = 'auto' | '1080p' | '720p' | '480p' | '360p';
const QUALITIES: Quality[] = ['auto', '1080p', '720p', '480p', '360p'];
const QUALITY_LABEL: Record<Quality, string> = { auto: '자동 (ABR)', '1080p': '1080p', '720p': '720p', '480p': '480p', '360p': '360p' };
// 그리드 미설치 시 화질 상한 — 정책 미결(부록 B-5)이라 임시값. 720p 이상은 설치 필요.
const GRID_FREE_MAX_INDEX = QUALITIES.indexOf('480p');
const needsGrid = (q: Quality) => q !== 'auto' && QUALITIES.indexOf(q) < GRID_FREE_MAX_INDEX;

export default function ChannelPage() {
  const { channelId } = useParams();
  const navigate = useNavigate();
  const live = liveApi.live(channelId);

  if (!live) {
    return (
      <ViewerShell title="채널">
        <div className="py-32 text-center text-slate-500">
          <p className="mb-4">채널을 찾을 수 없습니다.</p>
          <button onClick={() => navigate('/live')} className="px-4 py-2 rounded-lg bg-blue-500 text-white text-sm font-bold">전체 라이브로</button>
        </div>
      </ViewerShell>
    );
  }
  // key로 채널 id를 줘서, 다른 채널로 이동하면 Channel의 state(방송 상태 · 플레이어 · 채팅)를 모두 새로 만든다.
  return <React.Fragment key={live.id}><Channel liveId={live.id} /></React.Fragment>;
}

function Channel({ liveId }: { liveId: string }) {
  const navigate = useNavigate();
  const live = liveApi.live(liveId)!;
  const isToon = live.platform === '투네이션';

  // 방송 상태 (데모용 전환 포함)
  // [서버 연결] 실서버: 방송 상태(live/suspended/offline)는 소켓 이벤트로 받는다 — 지금은 목업 초기값 + 아래 '데모 상태 전환' 버튼 + 90초 타이머로 흉내 낸다
  const [status, setStatus] = useState<LiveStatus>(live.status);
  const [reconnectLeft, setReconnectLeft] = useState(90);
  useEffect(() => {
    if (status !== 'suspended') { setReconnectLeft(90); return; }
    const t = setInterval(() => setReconnectLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [status]);
  // 90초 경과 → 종료 · 오프라인 (④-4-3). 상태 업데이트 함수 안에서 부르면 StrictMode에서 두 번 돌 수 있어 따로 둔다.
  useEffect(() => {
    if (status === 'suspended' && reconnectLeft <= 0) setStatus('offline');
  }, [status, reconnectLeft]);

  // 플레이어
  const playerRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(70);
  const [quality, setQuality] = useState<Quality>('auto');
  const [qualityOpen, setQualityOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [theater, setTheater] = useState(false);
  const [isFs, setIsFs] = useState(false);
  useEffect(() => {
    const h = () => setIsFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', h);
    return () => document.removeEventListener('fullscreenchange', h);
  }, []);
  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else playerRef.current?.requestFullscreen?.();
  };

  // 그리드
  // [서버 연결] 실서버: 그리드 에이전트 로컬 API(GET/PUT /grid/status)로 설치 여부 · 업로드 상한을 읽고 바꾼다 — 지금은 이 화면 state만 바꾼다
  const [gridInstalled, setGridInstalled] = useState(false);
  const [gridCap, setGridCap] = useState(5); // 업로드 대역폭 상한 (Mbps)
  const [gridModal, setGridModal] = useState(false);
  const effectiveQuality = useMemo(() => {
    if (quality === 'auto') return gridInstalled ? '1080p' : '480p';
    return quality;
  }, [quality, gridInstalled]);
  useEffect(() => {
    if (!gridModal) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setGridModal(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gridModal]);
  const pickQuality = (q: Quality) => {
    if (!gridInstalled && needsGrid(q)) { setQualityOpen(false); setGridModal(true); return; }
    setQuality(q); setQualityOpen(false);
  };

  // 채팅 — 패널 내부 상태는 viewerchat/LiveChat이 들고 있다
  const [chatVisible, setChatVisible] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  // 이전 타이머를 지워야 연달아 띄운 토스트가 앞 타이머에 일찍 사라지지 않는다. 화면을 떠나면 타이머도 정리한다.
  const toastTimer = useRef<number | undefined>(undefined);
  const showToast = (t: string) => {
    setToast(t);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 1800);
  };
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  // [서버 연결] 실서버: GET /me/favorites/:channelId, 누르면 POST / DELETE /me/favorites/:channelId — 지금은 모든 채널이 '즐겨찾기 중'으로 시작하고 state만 바꾼다
  const [fav, setFav] = useState(true);
  const others = LIVES.filter((l) => l.id !== live.id && l.status === 'live').slice(0, 4);
  const online = status !== 'offline';
  // 극장 모드 토글 · '채팅 표시' 버튼은 방송 중 플레이어 컨트롤 바에만 있다.
  // 방송이 꺼지면(오프라인) 그 버튼이 없어 갇히므로, 꺼진 동안은 극장 모드를 풀고 채팅을 보여 준다 (다시 켜지면 원래 선택으로 돌아간다).
  const theaterOn = theater && online;
  const chatShown = chatVisible || !online;
  const hideChat = online ? () => setChatVisible(false) : undefined;

  // 다른 라이브 목록 — 넓은 화면은 방송 정보 아래(왼쪽 칸), 좁은 화면은 채팅 아래에 같은 내용을 그린다.
  // 좁은 화면에서 왼쪽 칸에 두면 채팅이 맨 아래로 밀려 방송을 보며 채팅하기 어렵다.
  const othersSection = (
    <div className="mt-8">
      <div className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-3">다른 라이브 둘러보기</div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {others.map((o) => (
          <button key={o.id} onClick={() => navigate(`/live/${o.id}`)} className="text-left group">
            <div className={`relative aspect-video rounded-lg overflow-hidden bg-gradient-to-br ${o.hue}`}>
              <span className="absolute top-1.5 left-1.5 flex items-center gap-1 bg-red-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded"><span className="w-1 h-1 rounded-full bg-white" />LIVE</span>
              <span className="absolute bottom-1.5 right-1.5 bg-black/60 text-white text-[9px] px-1.5 py-0.5 rounded tabular-nums">{formatViewers(o.viewers)}</span>
              <div className="absolute inset-0 ring-0 group-hover:ring-2 ring-blue-500/70 rounded-lg transition-all" />
            </div>
            <div className="text-xs font-semibold mt-1.5 truncate group-hover:text-blue-500">{o.title}</div>
            <div className="text-[11px] text-slate-500 truncate">{o.creator}</div>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <ViewerShell active="live" hideChrome={theaterOn} title={live.creator}>
      <div className={`${theaterOn ? 'p-0' : 'max-w-[1600px] mx-auto p-4 lg:p-6'}`}>
        {!theaterOn && (
          <button onClick={() => navigate('/live')} className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-white mb-3">
            <ChevronLeft size={16} /> 전체 라이브
          </button>
        )}

        <div className={`flex ${theaterOn ? 'h-screen' : ''} gap-0 xl:gap-5 flex-col xl:flex-row`}>
          {/* ===== 좌측: 플레이어 + 정보 =====
              @container: 방송 정보의 제목 · 버튼 줄을 화면 폭이 아니라 이 칸의 폭으로 나눈다.
              1280px에서는 옆 채팅 때문에 이 칸이 616px뿐이라 버튼 줄(약 580px) 옆의 제목이 한 글자씩 쌓였다 → 칸이 768px(@3xl)보다 좁으면 제목 아래로 버튼을 내린다. */}
          <div className="@container flex-1 min-w-0 flex flex-col">
            {online ? (
              <div ref={playerRef} className={`relative bg-black overflow-hidden group/player ${theaterOn ? 'flex-1' : 'aspect-video -mx-4 sm:mx-0 sm:rounded-xl'}`}>
                {/* 영상 영역 */}
                <div className={`absolute inset-0 bg-gradient-to-br ${live.hue} ${status === 'suspended' ? 'opacity-40' : ''}`} />
                <div className="absolute inset-0 flex items-center justify-center">
                  {!isToon ? (
                    <div className="text-center text-white/80 px-6">
                      <ExternalLink size={36} className="mx-auto mb-2 opacity-70" />
                      <div className="text-sm font-bold">{live.platform} 플레이어로 재생됩니다</div>
                      <div className="text-xs opacity-70 mt-1">외부 방송은 해당 플랫폼 임베드 플레이어를 사용합니다</div>
                    </div>
                  ) : (
                    <button onClick={() => setPlaying(!playing)} aria-label={playing ? '일시정지' : '재생'} className="text-white/70 hover:text-white transition-colors">
                      {playing ? <Pause size={56} className="opacity-0 group-hover/player:opacity-100 transition-opacity" /> : <Play size={64} />}
                    </button>
                  )}
                </div>

                {/* 좌상단 상태 */}
                <div className="absolute top-3 left-3 flex items-center gap-2">
                  <span className={`flex items-center gap-1.5 text-white text-[11px] font-bold px-2 py-0.5 rounded ${status === 'suspended' ? 'bg-amber-500' : 'bg-red-600'}`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" /> {status === 'suspended' ? '일시중단' : 'LIVE'}
                  </span>
                  <span className="flex items-center gap-1 bg-black/60 text-white text-[11px] font-semibold px-2 py-0.5 rounded tabular-nums"><Users size={11} /> {formatViewers(live.viewers)}</span>
                </div>
                {/* 우상단: 화질 · 그리드 */}
                {isToon && (
                  <div className="absolute top-3 right-3 flex items-center gap-2">
                    <span className="bg-black/60 text-white text-[11px] font-semibold px-2 py-0.5 rounded">{quality === 'auto' ? `자동 · ${effectiveQuality}` : effectiveQuality}</span>
                    <span className={`flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded ${gridInstalled ? 'bg-emerald-500/90 text-white' : 'bg-black/60 text-white/80'}`}>
                      {gridInstalled ? <Wifi size={11} /> : <WifiOff size={11} />} {gridInstalled ? '그리드 동작 중' : '그리드 미설치'}
                    </span>
                  </div>
                )}

                {/* 재생 통계 (△ 8번 — 치지직에 없는 차별점) — 수신 지연 · 버퍼링 · P2P 비율은 고정값, 실서비스는 플레이어 SDK 실측값 */}
                {statsOpen && isToon && (
                  <div className="absolute top-12 left-3 bg-black/75 text-white text-[11px] rounded-lg p-3 space-y-1 font-mono w-56">
                    <div className="flex justify-between"><span className="opacity-60">해상도</span><span>{effectiveQuality === '1080p' ? '1920×1080' : effectiveQuality === '720p' ? '1280×720' : effectiveQuality === '480p' ? '854×480' : '640×360'} · 60fps</span></div>
                    <div className="flex justify-between"><span className="opacity-60">비트레이트</span><span>{effectiveQuality === '1080p' ? '6,000' : effectiveQuality === '720p' ? '3,500' : '1,500'} kbps</span></div>
                    <div className="flex justify-between"><span className="opacity-60">수신 지연</span><span>2.1초</span></div>
                    <div className="flex justify-between"><span className="opacity-60">버퍼링</span><span>0회</span></div>
                    <div className="flex justify-between"><span className="opacity-60">전송 경로</span><span>{gridInstalled ? '그리드 P2P 42% · CDN 58%' : 'CDN 100%'}</span></div>
                    <button onClick={() => setStatsOpen(false)} aria-label="재생 통계 닫기" className="absolute top-1.5 right-1.5 opacity-60 hover:opacity-100"><X size={12} /></button>
                  </div>
                )}

                {/* 일시중단 오버레이 — 재생 유지 + 안내 (④-4-3) */}
                {status === 'suspended' && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    {/* 휴대폰 너비에서는 플레이어 높이가 200px 남짓이라 여백을 줄이고 설명 한 줄을 뺀다 (sm 이상은 그대로) */}
                    <div className="bg-black/70 text-white rounded-xl px-4 py-3 sm:px-6 sm:py-5 mx-3 sm:mx-0 text-center max-w-sm">
                      <WifiOff size={28} className="mx-auto mb-1 sm:mb-2 text-amber-400" />
                      <div className="font-bold">일시적으로 연결이 끊겼습니다</div>
                      <div className="hidden sm:block text-xs opacity-80 mt-1">크리에이터의 재접속을 기다리고 있어요 · 채팅은 계속 이용할 수 있습니다</div>
                      <div className="mt-2 sm:mt-3 h-1.5 rounded-full bg-white/20 overflow-hidden"><div className="h-full bg-amber-400 transition-all" style={{ width: `${(reconnectLeft / 90) * 100}%` }} /></div>
                      <div className="text-[11px] opacity-70 mt-1 tabular-nums">재접속 대기 {reconnectLeft}초</div>
                    </div>
                  </div>
                )}

                {/* 컨트롤 바 */}
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-3 pb-2 pt-8 flex items-center gap-2 text-white opacity-0 group-hover/player:opacity-100 focus-within:opacity-100 transition-opacity">
                  <IconBtn title={playing ? '일시정지' : '재생'} onClick={() => setPlaying(!playing)}>{playing ? <Pause size={18} /> : <Play size={18} />}</IconBtn>
                  <div className="flex items-center gap-1.5 group/vol">
                    <IconBtn title={muted ? '음소거 해제' : '음소거'} onClick={() => setMuted(!muted)}>{muted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}</IconBtn>
                    <input type="range" min={0} max={100} value={muted ? 0 : volume} onChange={(e) => { setVolume(Number(e.target.value)); setMuted(false); }} aria-label="볼륨" className="w-0 group-hover/vol:w-20 group-has-[:focus-visible]/vol:w-20 transition-all accent-blue-500" />
                  </div>
                  <div className="flex-1" />
                  {isToon && (
                    <>
                      <div className="relative">
                        <button onClick={() => { setQualityOpen(!qualityOpen); setSettingsOpen(false); }} className="px-2 py-1 rounded text-[12px] font-semibold hover:bg-white/15">{quality === 'auto' ? `자동 ${effectiveQuality}` : effectiveQuality}</button>
                        {qualityOpen && (
                          <Menu onClose={() => setQualityOpen(false)} title="화질">
                            {QUALITIES.map((q) => {
                              const locked = !gridInstalled && needsGrid(q);
                              return (
                                <React.Fragment key={q}><MenuItem active={quality === q} onClick={() => pickQuality(q)}>
                                  <span>{QUALITY_LABEL[q]}</span>
                                  {locked ? <span className="flex items-center gap-1 text-[10px] text-amber-300"><Lock size={10} /> 그리드 필요</span> : quality === q ? <Check size={13} /> : null}
                                </MenuItem></React.Fragment>
                              );
                            })}
                            {!gridInstalled && <div className="px-3 pt-2 mt-1 border-t border-white/10 text-[10px] text-white/60">미설치 시 480p까지 시청 가능 (임시 상한)</div>}
                          </Menu>
                        )}
                      </div>
                      <div className="relative">
                        <IconBtn title="설정" onClick={() => { setSettingsOpen(!settingsOpen); setQualityOpen(false); }}><Settings size={18} /></IconBtn>
                        {settingsOpen && (
                          <Menu onClose={() => setSettingsOpen(false)} title="설정">
                            <MenuItem onClick={() => { setStatsOpen(!statsOpen); setSettingsOpen(false); }}><span className="flex items-center gap-2"><Activity size={13} /> 재생 통계</span>{statsOpen && <Check size={13} />}</MenuItem>
                            <MenuItem disabled><span className="flex items-center gap-2"><Zap size={13} /> 저지연 모드</span><span className="text-[10px] text-white/50">준비 중</span></MenuItem>
                            <MenuItem disabled><span className="flex items-center gap-2"><PictureInPicture2 size={13} /> 미니 플레이어</span><span className="text-[10px] text-white/50">준비 중</span></MenuItem>
                            <MenuItem disabled><span className="flex items-center gap-2"><Headphones size={13} /> 오디오 전용</span><span className="text-[10px] text-white/50">준비 중</span></MenuItem>
                            {gridInstalled && <MenuItem onClick={() => { setGridModal(true); setSettingsOpen(false); }}><span className="flex items-center gap-2"><Gauge size={13} /> 그리드 대역폭 상한</span><span className="text-[10px] text-white/70">{gridCap} Mbps</span></MenuItem>}
                          </Menu>
                        )}
                      </div>
                    </>
                  )}
                  {!chatVisible && <IconBtn title="채팅 표시" onClick={() => setChatVisible(true)}><MessageSquare size={18} /></IconBtn>}
                  <IconBtn title={theaterOn ? '기본 화면' : '극장 모드'} onClick={() => setTheater(!theater)}><RectangleHorizontal size={18} /></IconBtn>
                  <IconBtn title={isFs ? '전체화면 종료' : '전체화면'} onClick={toggleFullscreen}>{isFs ? <Minimize size={18} /> : <Maximize size={18} />}</IconBtn>
                </div>
              </div>
            ) : (
              /* ===== 오프라인 ===== */
              /* 휴대폰 너비에서는 16:9 칸에 안내가 다 안 들어가 잘리므로 높이를 내용에 맞춘다 (sm 이상은 16:9 그대로) */
              <div className={`relative overflow-hidden bg-slate-900 text-white ${theaterOn ? 'flex-1' : '-mx-4 py-8 sm:mx-0 sm:py-0 sm:aspect-video sm:rounded-xl'} flex items-center justify-center`}>
                <div className={`absolute inset-0 bg-gradient-to-br ${live.hue} opacity-20 grayscale`} />
                <div className="relative text-center px-6 max-w-md">
                  <div className="w-16 h-16 rounded-full bg-slate-800 border-2 border-slate-700 mx-auto flex items-center justify-center text-lg font-bold mb-3">{live.creator.slice(0, 2)}</div>
                  <div className="text-lg font-bold">지금은 방송 중이 아닙니다</div>
                  <div className="text-xs text-white/60 mt-1">즐겨찾기하면 방송 시작 알림을 받을 수 있어요</div>
                  <div className="mt-4 bg-white/10 rounded-lg p-3 text-left text-xs">
                    <div className="text-white/60 mb-1">최근 방송</div>
                    <div className="font-semibold truncate">{live.lastBroadcast.title}</div>
                    <div className="text-white/60 mt-0.5">{live.lastBroadcast.date} · 최고 {formatViewers(live.lastBroadcast.peak)}명 · {live.lastBroadcast.duration}</div>
                  </div>
                  <div className="flex items-center justify-center gap-2 mt-4">
                    <button onClick={() => setFav(!fav)} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${fav ? 'bg-amber-400 text-slate-900' : 'bg-white/15 hover:bg-white/25'}`}><Star size={13} className={fav ? 'fill-slate-900' : ''} /> {fav ? '즐겨찾기 중' : '즐겨찾기'}</button>
                    <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white/15 hover:bg-white/25"><Bell size={13} /> 방송 시작 알림</button>
                  </div>
                </div>
              </div>
            )}

            {/* ===== 방송 정보 ===== */}
            {!theaterOn && (
              <div className="mt-4">
                <div className="flex flex-col @3xl:flex-row @3xl:items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-full bg-slate-900 text-white shrink-0 flex items-center justify-center font-bold border-2 border-purple-500 shadow-[0_0_12px_rgba(168,85,247,0.4)]">{live.creator.slice(0, 2)}</div>
                    <div className="min-w-0">
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">{online ? live.title : live.lastBroadcast.title}</h2>
                      <div className="flex items-center gap-2 mt-1 text-sm text-slate-500 flex-wrap">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">{live.creator}</span>
                        <span className="text-slate-300">·</span>
                        <span>{live.category}</span>
                        {online && <><span className="text-slate-300">·</span><span>{formatElapsed(live.startedMinAgo)}</span></>}
                        {live.excel && <span className="px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-[11px] font-bold">엑셀방송</span>}
                      </div>
                      <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                        {live.tags.map((t) => <span key={t} className="text-xs text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">#{t}</span>)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    <button onClick={() => setFav(!fav)} className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-bold border transition-colors ${fav ? 'border-amber-300 bg-amber-50 dark:bg-amber-900/20 text-amber-600' : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>
                      <Heart size={15} className={fav ? 'fill-amber-500 text-amber-500' : ''} /> {fav ? '즐겨찾기 중' : '즐겨찾기'}
                    </button>
                    <button className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-bold bg-fuchsia-600 hover:bg-fuchsia-500 text-white"><Crown size={15} /> 멤버십</button>
                    <div className="relative group/don">
                      <button onClick={() => navigate('/creator')} className="flex items-center gap-1.5 px-5 py-2 rounded-lg text-sm font-bold bg-blue-500 hover:bg-blue-600 text-white shadow-lg shadow-blue-500/25">
                        {live.creator}님에게 후원하기
                      </button>
                      <div className="absolute right-0 top-full mt-1.5 text-[11px] text-slate-500 whitespace-nowrap opacity-0 group-hover/don:opacity-100 group-focus-within/don:opacity-100 transition-opacity">후원 페이지로 이동합니다</div>
                    </div>
                    <button title="공유" className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"><Share2 size={16} /></button>
                    {/* [서버 연결] 실서버: POST /reports (대상: 방송) — 지금은 토스트만 띄운다 */}
                    <button title="방송 신고" onClick={() => showToast('신고가 접수되었습니다. 검토 후 조치됩니다.')} className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"><Flag size={16} /></button>
                  </div>
                </div>

                {/* 그리드 안내 · 상태 (자체 방송만) */}
                {isToon && online && (
                  gridInstalled ? (
                    <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50/60 dark:bg-emerald-900/10 px-4 py-3">
                      <div className="flex items-start gap-3 text-sm">
                        <Wifi size={18} className="text-emerald-500 mt-0.5 shrink-0" />
                        <div>
                          <div className="font-bold text-emerald-700 dark:text-emerald-400">그리드 동작 중 — 고화질로 시청하고 있어요</div>
                          <div className="text-xs text-slate-500 mt-0.5">분산 전송 42% · 업로드 상한 {gridCap} Mbps · 언제든 조정 · 해제할 수 있습니다</div>
                        </div>
                      </div>
                      <button onClick={() => setGridModal(true)} className="text-sm font-bold text-emerald-700 dark:text-emerald-400 hover:underline shrink-0">설정 조정</button>
                    </div>
                  ) : (
                    <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-blue-200 dark:border-blue-900/40 bg-blue-50/60 dark:bg-blue-900/10 px-4 py-3">
                      <div className="flex items-start gap-3 text-sm">
                        <Info size={18} className="text-blue-500 mt-0.5 shrink-0" />
                        <div>
                          <div className="font-bold text-slate-800 dark:text-slate-100">고화질(720p 이상) 시청에는 그리드 설치가 필요합니다</div>
                          <div className="text-xs text-slate-500 mt-0.5">지금은 480p로 시청 중 · 설치하지 않아도 계속 시청할 수 있어요</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button onClick={() => setGridModal(true)} className="px-3 py-1.5 rounded-lg text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800">자세히</button>
                        <button onClick={() => setGridModal(true)} className="px-4 py-1.5 rounded-lg text-sm font-bold bg-blue-500 hover:bg-blue-600 text-white">설치하기</button>
                      </div>
                    </div>
                  )
                )}

                {/* 데모 상태 전환 */}
                <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-bold">데모</span> 방송 상태 전환:
                  {(['live', 'suspended', 'offline'] as LiveStatus[]).map((s) => (
                    <button key={s} onClick={() => setStatus(s)} className={`px-2 py-0.5 rounded ${status === s ? 'bg-slate-800 dark:bg-white text-white dark:text-slate-900' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
                      {s === 'live' ? '라이브' : s === 'suspended' ? '일시중단' : '오프라인'}
                    </button>
                  ))}
                </div>

                {/* 다른 라이브 — 채팅이 옆에 있는 넓은 화면(xl 이상)에서만 여기. 좁은 화면에서는 채팅 아래에 그린다 (othersSection) */}
                <div className="hidden xl:block">{othersSection}</div>
              </div>
            )}
          </div>

          {/* ===== 우측: 채팅 ===== */}
          {chatShown && (
            // 극장 모드도 xl 미만에서는 채팅이 아래로 가므로, 화면을 다 차지하지 않게 높이를 45%로 하고 위쪽 테두리만 둔다 (xl 이상은 그대로)
            <aside className={`w-full xl:w-[340px] shrink-0 flex flex-col overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1a1d24] ${theaterOn ? 'h-[45vh] xl:h-screen border-x-0 border-b-0 xl:border-y-0 xl:border-l xl:border-r-0' : 'rounded-xl mt-4 xl:mt-0 h-[620px] xl:h-[calc(100vh-140px)] xl:sticky xl:top-0'}`}>
              {!isToon ? (
                <>
                  <div className="flex items-center justify-between px-3 py-2.5 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100"><MessageSquare size={15} /> 채팅 <span className="text-xs text-slate-400 font-medium tabular-nums">{formatViewers(live.viewers)}</span></div>
                    {hideChat && <button title="채팅 숨기기" onClick={hideChat} className="p-1.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"><MessageSquareOff size={15} /></button>}
                  </div>
                  <div className="flex-1 flex items-center justify-center p-6 text-center text-sm text-slate-500">
                    <div>
                      <ExternalLink size={24} className="mx-auto mb-2 opacity-50" />
                      외부 방송의 채팅은 <b>{live.platform}</b>에서 제공됩니다.
                      <button className="block mx-auto mt-3 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700">{live.platform}에서 채팅 열기</button>
                    </div>
                  </div>
                </>
              ) : (
                <LiveChat onHide={hideChat} broadcast={status} />
              )}
            </aside>
          )}
          {!theaterOn && <div className="xl:hidden">{othersSection}</div>}
        </div>
      </div>

      {/* 토스트 */}
      {toast && <div role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-sm px-4 py-2.5 rounded-full shadow-xl">{toast}</div>}

      {/* 그리드 설치 안내 (⑦-7-5) */}
      {gridModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setGridModal(false)}>
          <div role="dialog" aria-modal="true" aria-label={gridInstalled ? '그리드 설정' : '그리드로 고화질 시청하기'} className="bg-white dark:bg-[#181a20] rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 pt-5">
              <div className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white"><Wifi size={20} className="text-blue-500" /> {gridInstalled ? '그리드 설정' : '그리드로 고화질 시청하기'}</div>
              <button onClick={() => setGridModal(false)} aria-label="닫기" className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={18} /></button>
            </div>
            <div className="px-6 py-4 space-y-4 text-sm">
              {!gridInstalled && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <InfoTile title="무엇인가요" body="시청자끼리 영상 조각을 나눠 전달하는 P2P 분산 전송 모듈입니다." />
                  <InfoTile title="왜 필요한가요" body="국내 망 사용료 부담을 줄여 720p 이상 고화질을 안정적으로 제공합니다." />
                  <InfoTile title="무엇을 사용하나요" body="시청 중 PC의 업로드 대역폭과 소량의 CPU를 사용합니다." />
                </div>
              )}
              <div className="rounded-xl border border-amber-200 dark:border-amber-900/40 bg-amber-50/60 dark:bg-amber-900/10 p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5"><Gauge size={15} className="text-amber-500" /> 업로드 대역폭 상한</div>
                  <span className="font-bold tabular-nums text-amber-700 dark:text-amber-300">{gridCap} Mbps</span>
                </div>
                <input type="range" aria-label="업로드 대역폭" min={1} max={20} value={gridCap} onChange={(e) => setGridCap(Number(e.target.value))} className="w-full accent-amber-500" />
                <div className="flex justify-between text-[11px] text-slate-500 mt-1"><span>1 Mbps · 절약</span><span>20 Mbps · 최대 기여</span></div>
                <p className="text-xs text-slate-500 mt-2">그리드는 내 업로드 대역폭을 사용합니다. 공용 회선이나 데이터 제한이 있는 환경이라면 상한을 낮게 두세요. 설치 후 언제든 조정 · 해제할 수 있습니다.</p>
              </div>
              {gridInstalled && (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50/60 dark:bg-emerald-900/10 px-4 py-3">
                  <span className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-400"><Check size={15} /> 동작 중 · 분산 전송 42%</span>
                  <button onClick={() => { setGridInstalled(false); setQuality('auto'); setGridModal(false); showToast('그리드를 해제했습니다. 480p로 시청합니다.'); }} className="text-xs font-bold text-slate-500 hover:text-red-500">그리드 해제</button>
                </div>
              )}
            </div>
            <div className="px-6 pb-5 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              {!gridInstalled ? (
                <>
                  <button onClick={() => setGridModal(false)} className="px-4 py-2.5 rounded-lg text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">나중에 · 480p로 계속 시청</button>
                  <button onClick={() => { setGridInstalled(true); setGridModal(false); showToast('그리드가 설치되었습니다. 고화질로 전환합니다.'); }} className="px-5 py-2.5 rounded-lg text-sm font-bold bg-blue-500 hover:bg-blue-600 text-white">설치하고 고화질로 시청</button>
                </>
              ) : (
                <button onClick={() => setGridModal(false)} className="px-5 py-2.5 rounded-lg text-sm font-bold bg-blue-500 hover:bg-blue-600 text-white">확인</button>
              )}
            </div>
          </div>
        </div>
      )}
    </ViewerShell>
  );
}

/* ---------------- small parts ---------------- */
function IconBtn({ children, title, onClick }: { children: React.ReactNode; title: string; onClick?: () => void }) {
  return <button title={title} onClick={onClick} className="p-1.5 rounded hover:bg-white/15 transition-colors">{children}</button>;
}
function Menu({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <>
      <div className="fixed inset-0 z-10" onClick={onClose} />
      <div className="absolute bottom-full right-0 mb-2 z-20 w-56 bg-black/90 backdrop-blur rounded-lg py-1.5 shadow-2xl border border-white/10">
        <div className="px-3 py-1 text-[10px] uppercase tracking-wider text-white/50">{title}</div>
        {children}
      </div>
    </>
  );
}
function MenuItem({ children, active, disabled, onClick }: { children: React.ReactNode; active?: boolean; disabled?: boolean; onClick?: () => void }) {
  return (
    <button onClick={onClick} disabled={disabled} className={`w-full flex items-center justify-between px-3 py-1.5 text-[12px] text-left ${disabled ? 'text-white/40 cursor-not-allowed' : active ? 'text-white bg-white/10' : 'text-white/85 hover:bg-white/10'}`}>
      {children}
    </button>
  );
}
function InfoTile({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3">
      <div className="text-xs font-bold text-blue-600 dark:text-blue-400 mb-1">{title}</div>
      <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{body}</div>
    </div>
  );
}
