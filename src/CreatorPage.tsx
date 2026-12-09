// 크리에이터 페이지(/creator) — 도네이터가 보는 크리에이터 후원 페이지(사이드바 프로필 + 후원 폼 + 채널 영상).
// 로그인 사용자·잔액·채널 정보·영상 목록은 서버 데이터라 creatorApi(src/api/creator.ts)에서 받는다.
// 후원 탭 목록·푸터 문구는 화면 설정값이라 이 파일에 둔다. 다크모드는 이 화면 안에서만 켜고 끈다(최상위 div의 'dark').
// 좁은 화면(결정 11-1): 시청 화면(ViewerShell)과 같이 1024px 미만에서는 사이드바를 햄버거로 여는 서랍으로 바꾸고,
// 헤더 · 후원 폼을 휴대폰 너비(360px)까지 줄인다. 1280px 이상 모양은 그대로다.
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Menu, ChevronDown,
  Home, Star, Package, User, Trophy, ShoppingBag, Headphones,
  Heart, HelpCircle, Smartphone, Play,
  Gamepad2, Eye, ThumbsUp, Clock, X, ExternalLink
} from 'lucide-react';
import { Logo } from './Logo';
import { useMobileDrawer, drawerAsideCls, DrawerOverlay } from './ViewerShell';
import { creatorApi } from './api/creator';
import type { CreatorVideo } from './api/creator';
import { useDarkMode } from './theme';

// 서버 데이터: 모듈을 불러올 때 한 번만 받아 둔다. videos는 예전에 컴포넌트 안에서 렌더마다 만들던 상수인데,
// 선택한 영상은 내용 표시에만 쓰고 참조 비교를 하지 않으므로 밖으로 옮겨도 동작이 같다.
const ME = creatorApi.me();
const CHANNEL = creatorApi.channel();
const videos = creatorApi.videos();

export default function CreatorPage() {
  const navigate = useNavigate();
  // 테마는 모든 화면이 같이 쓰는 저장값(src/theme.ts). 여기서 바꾸면 다른 화면도 같이 바뀌고, 새로고침해도 남는다.
  const [isDarkMode, setDarkMode] = useDarkMode();
  const setIsDarkMode = (v: boolean) => setDarkMode(v);
  const [activeTab, setActiveTab] = useState('텍스트');
  const [showVideos, setShowVideos] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState<CreatorVideo | null>(null);
  const drawer = useMobileDrawer();

  // 영상 창이 열려 있을 때 Esc로 닫는다.
  useEffect(() => {
    if (!selectedVideo) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') setSelectedVideo(null); };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [selectedVideo]);

  const tabs = [
    { id: '텍스트', label: '텍스트' },
    { id: '게임', label: '게임', badge: 'N' },
    { id: '음성 녹음', label: '음성 녹음' },
    { id: '퀘스트', label: '퀘스트' },
    { id: '그림 후원', label: '그림 후원' },
    { id: '기프트 후원', label: '기프트 후원' },
    { id: '럭키박스 후원', label: '럭키박스 후원' },
    { id: '플레이', label: '플레이' },
    { id: '뽑기', label: '뽑기' },
  ];

  // 다크에서 글자색을 따로 정하지 않은 글(헤더 '크리에이터 님' 등)이 검정으로 남아 배경에 묻혔다 → 다크일 때만 기본 글자색을 밝게 둔다
  return (
    <div className={`min-h-screen flex ${isDarkMode ? 'dark bg-[#181a20]' : 'bg-white'} dark:text-slate-200`}>
      {/* Sidebar — lg 미만은 서랍 (ViewerShell useMobileDrawer 주석 참고). lg 이상은 예전처럼 화면 높이로 붙어 있는다(sticky) */}
      <DrawerOverlay open={drawer.open} onClose={drawer.close} />
      <aside id="creator-sidebar" aria-label="메뉴" className={`w-64 border-r border-slate-200 dark:border-slate-800 flex flex-col bg-white dark:bg-[#181a20] shrink-0 h-screen overflow-y-auto custom-scrollbar ${drawerAsideCls(drawer.open, 'lg:sticky lg:bottom-auto')}`}>
        <div className="p-4 flex items-center gap-2">
          {/* 넓은 화면에서는 예전처럼 장식용 아이콘, 서랍일 때는 같은 자리에 닫기 버튼 */}
          <Menu size={24} className="hidden lg:block text-slate-600 dark:text-slate-300" />
          <button ref={drawer.closeRef} onClick={drawer.close} aria-label="메뉴 닫기" className="lg:hidden -m-1 p-1 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X size={24} />
          </button>
          <button 
            onClick={() => navigate('/dashboard')}
            className="hover:opacity-80 transition-opacity"
          >
            <Logo markClassName="h-[26px] w-auto" wordClassName="text-lg" />
          </button>
        </div>

        <div className="px-4 py-2">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white font-bold text-xs">
              {ME.level}
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{ME.grade}</div>
              <div className="text-sm font-bold text-slate-800 dark:text-white">{ME.name}</div>
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-3 mb-4 text-xs space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-slate-500">소셜 ID</span>
              <span className="text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <span className="w-3 h-3 bg-purple-500 rounded-sm inline-block"></span>
                {ME.socialId}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500">투네이션 ID</span>
              <span className="text-blue-500 hover:underline cursor-pointer">투네이션 ID 연결</span>
            </div>
            {/* [서버 연결] 실서버: POST /auth/logout — 지금은 눌러도 아무 동작이 없다. */}
            <button className="w-full py-1.5 mt-2 border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
              로그아웃
            </button>
          </div>

          <div className="space-y-2 mb-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600 dark:text-slate-400">캐시</span>
              <span className="text-sm font-bold text-slate-800 dark:text-white">{ME.cash}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600 dark:text-slate-400">강냉이</span>
              <span className="text-sm font-bold text-slate-800 dark:text-white">{ME.corn}</span>
            </div>
          </div>

          <div className="space-y-2 mb-6">
            {/* [서버 연결] 실서버: 결제 페이지 이동 / POST /payments (캐시 충전) — 지금은 눌러도 아무 동작이 없다. */}
            <button className="w-full py-2.5 bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-lg transition-colors">
              캐시 충전
            </button>
            <button className="w-full py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center justify-center gap-2">
              <Smartphone size={16} />
              모바일에서 충전 (QR코드)
            </button>
          </div>
        </div>

        <nav className="flex-1 px-2 space-y-1">
          <a href="#" className="flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-slate-800 dark:text-white bg-slate-100 dark:bg-slate-800 rounded-lg">
            <Home size={18} />
            홈
          </a>
          <button onClick={() => navigate('/live')} className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg">
            <Play size={18} />
            전체 라이브
            <span className="ml-auto bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded font-bold">LIVE</span>
          </button>
          <a href="#" className="flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg">
            <Star size={18} />
            즐겨찾기
          </a>
          <a href="#" className="flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg">
            <Package size={18} />
            인벤토리
          </a>
          <div className="py-1">
            <button className="w-full flex items-center justify-between px-3 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg">
              <div className="flex items-center gap-3">
                <User size={18} />
                내정보
              </div>
              <ChevronDown size={16} />
            </button>
          </div>
          <div className="py-1">
            <button className="w-full flex items-center justify-between px-3 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg">
              <div className="flex items-center gap-3">
                <Trophy size={18} />
                투네 랭킹
              </div>
              <ChevronDown size={16} />
            </button>
          </div>
          <a href="#" className="flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg">
            <Gamepad2 size={18} />
            강냉이 사용하기(투네랜드)
          </a>
          <a href="#" className="flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg">
            <ShoppingBag size={18} />
            투네이션 더굿즈(기프트 샵)
          </a>
          <a href="#" className="flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg">
            <Headphones size={18} />
            고객센터
          </a>
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 mt-auto">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-600 dark:text-slate-400">어두운 테마</span>
            {/* 스위치 역할·켜짐 상태·이름을 화면 낭독기에 알린다 */}
            <button 
              onClick={() => setIsDarkMode(!isDarkMode)}
              role="switch"
              aria-checked={isDarkMode}
              aria-label="어두운 테마"
              className={`w-10 h-5 rounded-full relative transition-colors ${isDarkMode ? 'bg-blue-500' : 'bg-slate-300'}`}
            >
              <div className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-transform ${isDarkMode ? 'translate-x-5' : 'translate-x-0.5'}`}></div>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden bg-white dark:bg-[#181a20]">
        {/* Header
            좁은 화면 규칙 (1280px 이상은 예전 그대로):
            - 휴대폰 너비(640px 미만): 두 줄 — 윗줄 햄버거 · 채널 정보, 아랫줄 버튼들. 한 줄에 다 넣으면 채널 이름이 몇 글자만 남는다.
            - 소개 글은 한 줄로 자르고 '더보기'는 줄바꿈하지 않는다 (좁아지면 '더 보 기'처럼 세로로 쌓였다).
            - 칭호 · 받은후원내역(둘 다 목업 버튼)은 1280px 미만에서 숨긴다. 1024~1279px은 사이드바가 남아 본문이 768px뿐이라 들어갈 자리가 없다.
            - '크리에이터 님' 글자는 768px 미만에서 숨기고 아바타만 둔다. */}
        <header className="min-h-24 sm:h-24 border-b border-slate-200 dark:border-slate-800 px-4 py-3 sm:py-0 sm:px-8 flex flex-wrap sm:flex-nowrap items-center justify-between gap-y-3 shrink-0">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0 w-full sm:w-auto">
            <button ref={drawer.openerRef} onClick={drawer.openDrawer} aria-label="메뉴 열기" aria-expanded={drawer.open} aria-controls="creator-sidebar"
              className="lg:hidden -ml-2 p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0">
              <Menu size={22} />
            </button>
            <div className="w-12 h-12 sm:w-16 sm:h-16 shrink-0 rounded-full bg-slate-900 flex items-center justify-center overflow-hidden border-2 border-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.5)]">
              <div className="text-xl sm:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-br from-blue-400 to-purple-500">
                YM
              </div>
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                {CHANNEL.name}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-1">
                <span className="truncate">{CHANNEL.intro}</span><button className="shrink-0 whitespace-nowrap text-slate-700 dark:text-slate-300 font-medium">더보기</button>
              </p>
              <div className="flex items-center gap-2 mt-2">
                <button 
                  onClick={() => setShowVideos(!showVideos)}
                  className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-3 py-1.5 rounded"
                >
                  채널 영상
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
            <button onClick={() => navigate(`/live/${CHANNEL.id}`)} className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-sm font-bold text-white transition-colors whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              LIVE 시청
            </button>
            <button className="flex items-center gap-2 px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap">
              <Heart size={16} />
              즐겨찾기
            </button>
            <button aria-label="메뉴" className="p-2 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
              <Menu size={16} />
            </button>
            <button className="hidden xl:flex items-center gap-1 px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-sm font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors ml-2 whitespace-nowrap">
              칭호 <HelpCircle size={14} className="text-slate-400" />
            </button>
            <button className="hidden xl:block px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-sm font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap">
              받은후원내역
            </button>
            {/* 휴대폰 아랫줄에서는 프로필을 오른쪽 끝으로 민다 (sm 이상은 예전 간격 ml-2) */}
            <div className="relative group ml-auto sm:ml-2">
              {/* 좁은 화면에서는 '크리에이터 님' 글자가 숨어 이름이 사라지므로 aria-label로 이름을 붙인다 */}
              <button 
                aria-label="크리에이터 님"
                className="flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 p-1.5 rounded-lg transition-colors"
              >
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full shrink-0"></div>
                <span className="text-sm font-medium hidden md:block whitespace-nowrap">크리에이터 님</span>
                <ChevronDown size={14} className="text-slate-400 hidden md:block" />
              </button>
              
              {/* 프로필 메뉴 — 마우스 올림 또는 키보드 포커스(:focus-visible)로 열린다 */}
              <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 opacity-0 invisible group-hover:opacity-100 group-hover:visible group-has-[:focus-visible]:opacity-100 group-has-[:focus-visible]:visible transition-all duration-200 z-50 p-2">
                <button 
                  onClick={() => navigate('/dashboard')}
                  className="w-full text-left px-4 py-2.5 text-sm font-bold rounded-lg mb-1 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                >
                  크리에이터 스튜디오
                </button>
                <button 
                  onClick={() => navigate('/live')}
                  className="w-full text-left px-4 py-2.5 text-sm font-bold rounded-lg bg-blue-500 text-white"
                >
                  도네이터 후원페이지
                </button>
              </div>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          <div className="max-w-4xl mx-auto">
            <div className="flex justify-end mb-4">
              <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-full">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">시청모드</span>
                {/* 목업 스위치(늘 꺼짐) — 역할·상태·이름만 알린다 */}
                <button role="switch" aria-checked={false} aria-label="시청모드" className="w-8 h-4 rounded-full bg-slate-300 dark:bg-slate-600 relative">
                  <div className="w-3 h-3 rounded-full bg-white absolute top-0.5 left-0.5"></div>
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-slate-200 dark:border-slate-700 mb-8 overflow-x-auto custom-scrollbar">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-6 py-3 text-sm font-bold whitespace-nowrap border-b-2 transition-colors relative ${
                    activeTab === tab.id 
                      ? 'border-blue-500 text-blue-500' 
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                  {tab.badge && (
                    <span className="absolute top-2 right-2 w-4 h-4 bg-red-500 text-white text-[10px] flex items-center justify-center rounded-sm">
                      {tab.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {showVideos && (
              <div className="mb-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {videos.map(video => (
                    <div 
                      key={video.id} 
                      className="bg-white dark:bg-[#181a20] border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden cursor-pointer group"
                      onClick={() => setSelectedVideo(video)}
                      // 마우스로만 열리던 영상 카드 → Tab으로 가서 Enter·Space로도 연다 (모양은 그대로)
                      role="button" tabIndex={0} aria-label={video.title}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedVideo(video); } }}
                    >
                      <div className="relative aspect-video bg-slate-900">
                        <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                        <div className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded font-bold">
                          {video.duration}
                        </div>
                        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20">
                          <div className="w-12 h-12 bg-red-600 rounded-full flex items-center justify-center text-white shadow-lg">
                            <Play size={24} fill="currentColor" className="ml-1" />
                          </div>
                        </div>
                      </div>
                      <div className="p-3">
                        <h3 className="text-sm font-bold text-slate-800 dark:text-white line-clamp-1 group-hover:text-blue-500 transition-colors">{video.title}</h3>
                        <div className="flex items-center gap-2 mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <span className="flex items-center gap-1"><Eye size={12} /> {video.views}</span>
                          <span className="flex items-center gap-1"><ThumbsUp size={12} /> {video.likes}</span>
                          <span className="flex items-center gap-1"><Clock size={12} /> {video.date}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Form Content
                휴대폰 너비(640px 미만)에서는 이름표(w-24)를 입력칸 위로 올린다. 옆에 두면 입력칸이 70px 남짓만 남았다.
                (sm 이상은 예전처럼 한 줄: flex-wrap이어도 한 줄에 다 들어가고, gap-x가 예전 gap-4와 같다) */}
            <div className="space-y-6">
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-x-4 gap-y-2">
                <label htmlFor="donate-name" className="w-full sm:w-24 text-sm font-bold text-slate-700 dark:text-slate-300 shrink-0">이름</label>
                <div className="flex-1 min-w-0 relative">
                  <input 
                    id="donate-name"
                    type="text" 
                    defaultValue={ME.name}
                    className="w-full px-4 py-2.5 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-slate-400">17</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-bold text-slate-700 dark:text-slate-300">프로필 숨기기</span>
                  {/* 목업 스위치(늘 꺼짐) — 역할·상태·이름만 알린다 */}
                  <button role="switch" aria-checked={false} aria-label="프로필 숨기기" className="w-10 h-5 rounded-full bg-slate-300 dark:bg-slate-600 relative">
                    <div className="w-4 h-4 rounded-full bg-white absolute top-0.5 left-0.5"></div>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-x-4 gap-y-2">
                <label htmlFor="donate-amount" className="w-full sm:w-24 text-sm font-bold text-slate-700 dark:text-slate-300 shrink-0">후원금액</label>
                <div className="flex-1 relative">
                  <input 
                    id="donate-amount"
                    type="text" 
                    defaultValue="500 캐시"
                    className="w-full px-4 py-2.5 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-start gap-x-4 gap-y-2">
                <label htmlFor="donate-text" className="w-full sm:w-24 text-sm font-bold text-slate-700 dark:text-slate-300 shrink-0 sm:pt-3">텍스트 내용</label>
                <div className="flex-1 relative">
                  <textarea 
                    id="donate-text"
                    rows={4}
                    className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 resize-none"
                  ></textarea>
                  <span className="absolute right-4 bottom-3 text-sm text-slate-400">120</span>
                </div>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-x-4 gap-y-2">
                <label className="w-full sm:w-24 text-sm font-bold text-slate-700 dark:text-slate-300 shrink-0">보이스 선택</label>
                <div className="flex items-center gap-2">
                  <button className="flex items-center gap-2 px-4 py-2 border border-blue-500 rounded-full text-sm font-bold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800">
                    <div className="w-5 h-5 rounded-full bg-orange-200 overflow-hidden">
                      <img src="https://picsum.photos/seed/avatar/20/20" alt="준우" />
                    </div>
                    준우
                  </button>
                  <button className="px-4 py-2 bg-blue-500 text-white rounded-full text-sm font-bold hover:bg-blue-600 transition-colors">
                    더 보기
                  </button>
                </div>
              </div>

              <div className="pt-6 sm:pt-8 flex justify-center border-b border-slate-200 dark:border-slate-700 pb-8 sm:pb-12">
                {/* [서버 연결] 실서버: POST /donations (이름·금액·내용·보이스) — 지금은 눌러도 아무 동작이 없다. 입력칸도 값을 모으지 않는다. */}
                <button className="w-full max-w-md py-4 bg-[#2196f3] hover:bg-blue-600 text-white text-base sm:text-lg font-bold rounded-lg transition-colors shadow-lg shadow-blue-500/30">
                  {CHANNEL.name}님에게 후원하기
                </button>
              </div>
            </div>

            {/* Footer */}
            <footer className="mt-12 text-xs text-slate-500 dark:text-slate-400 space-y-6 pb-12">
              <div className="flex justify-end gap-4">
                <button className="flex items-center gap-1 hover:text-slate-700 dark:hover:text-slate-300">
                  <span className="w-4 h-4 rounded-full border border-slate-400 flex items-center justify-center text-[8px]">KR</span>
                  한국어 <ChevronDown size={12} />
                </button>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <button className="flex items-center gap-1 hover:text-slate-700 dark:hover:text-slate-300">
                  패밀리 사이트 <ChevronDown size={12} />
                </button>
              </div>

              <div className="space-y-1">
                <p>(주)투네이션</p>
                <p>경기 성남시 분당구 황새울로335번길 10 멜로즈프라자 2층 | 대표 : 추연성</p>
                <p>사업자 등록번호 : 261-81-13002 | 통신판매업 신고번호 : 제2018-성남수정-0240 | 문의 : toonation@toonation.co.kr</p>
              </div>

              <div className="flex flex-wrap gap-x-4 gap-y-2">
                <a href="#" className="hover:text-slate-700 dark:hover:text-slate-300">크리에이터 이용약관</a>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <a href="#" className="hover:text-slate-700 dark:hover:text-slate-300">유료서비스 이용약관</a>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <a href="#" className="font-bold text-slate-700 dark:text-slate-300">개인정보 처리방침</a>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <a href="#" className="font-bold text-slate-700 dark:text-slate-300">청소년보호정책</a>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <a href="#" className="hover:text-slate-700 dark:hover:text-slate-300">수수료 안내</a>
              </div>
              
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                <a href="#" className="hover:text-slate-700 dark:hover:text-slate-300">YouTube API 서비스 이용약관</a>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <a href="#" className="hover:text-slate-700 dark:hover:text-slate-300">YouTube 서비스 이용약관</a>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <a href="#" className="hover:text-slate-700 dark:hover:text-slate-300">구글 개인정보 처리방침</a>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <a href="#" className="hover:text-slate-700 dark:hover:text-slate-300">구글 계정 접근 권한 해제하기</a>
              </div>

              <div className="space-y-1 pt-4">
                <p>Toonation은 YouTube 및 Twitch의 서드파티 사이트로 YouTube 및 Twitch에서 운영하는 사이트가 아닙니다.</p>
                <p>'YouTube' 및 '유튜브'는 YouTube, LLC의 등록상표이며 'Twitch' 및 '트위치'는 Twitch Interactive, Inc.의 등록상표입니다.</p>
                <p>투네이션 이용 시 <a href="#" className="underline hover:text-slate-700 dark:hover:text-slate-300">YouTube 서비스 약관</a>에 동의한 것으로 여깁니다.</p>
              </div>
            </footer>
          </div>
        </div>
      </main>

      {/* Video Modal */}
      {selectedVideo && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setSelectedVideo(null)}
        >
          <div 
            role="dialog" aria-modal="true" aria-label={selectedVideo.title} // 화면 낭독기에 창 이름(영상 제목)을 알린다
            className="bg-white dark:bg-[#181a20] rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl relative flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              onClick={() => setSelectedVideo(null)}
              aria-label="닫기"
              className="absolute top-4 right-4 z-10 w-8 h-8 bg-black/50 hover:bg-black/70 text-white rounded-full flex items-center justify-center transition-colors"
            >
              <X size={20} />
            </button>
            
            <div className="relative aspect-video bg-black shrink-0">
              <img src={selectedVideo.thumbnail} alt={selectedVideo.title} className="w-full h-full object-contain" />
              <div className="absolute inset-0 flex items-center justify-center">
                <a 
                  href="https://youtu.be/l3qHYASyT5Y?si=TTeuGP-VgzF99tbZ"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center text-white shadow-lg cursor-pointer hover:scale-110 transition-transform"
                >
                  <Play size={32} fill="currentColor" className="ml-1" />
                </a>
              </div>
            </div>
            
            <div className="p-6 overflow-y-auto">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">{selectedVideo.title}</h2>
              <div className="flex items-center gap-4 text-sm text-slate-500 dark:text-slate-400 mb-4">
                <span className="flex items-center gap-1"><Eye size={14} /> {selectedVideo.views} 조회</span>
                <span className="flex items-center gap-1"><ThumbsUp size={14} /> {selectedVideo.likes} 좋아요</span>
                <span className="flex items-center gap-1"><Clock size={14} /> {selectedVideo.date}</span>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed mb-6">
                {selectedVideo.description}
              </p>
              <a 
                href="https://youtu.be/l3qHYASyT5Y?si=TTeuGP-VgzF99tbZ"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-bold transition-colors w-fit"
              >
                <Play size={18} fill="currentColor" />
                YouTube에서 보기 <ExternalLink size={16} />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
