import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Menu, Search, Bell, ChevronDown, Home, Play, Star, Package, User, Trophy,
  Gamepad2, ShoppingBag, Headphones, Smartphone, X,
} from 'lucide-react';
import { Logo } from './Logo';
import { useDarkMode } from './theme';

// 시청자(도네이터) 측 공통 셸 — 후원 페이지(CreatorPage)와 같은 사이드바 톤을 유지한다.
// hideChrome: 극장 모드 등에서 사이드바 · 상단 헤더를 숨기고 콘텐츠만 남긴다.
// 사이드바의 프로필 · 지갑 숫자는 마크업에 직접 쓴 고정 텍스트이고, 메뉴 대부분(인벤토리 · 충전 등)은 동작 없는 목업이다.

// 좁은 화면(1024px 미만, 결정 11-1): 사이드바(256px)를 고정으로 두면 본문이 100px 남짓만 남아 글자가 세로로 쌓였다.
// 그래서 lg 미만에서는 사이드바를 숨기고 헤더 햄버거로 여는 서랍(왼쪽에서 밀려 나옴 + 어두운 덮개)으로 바꾼다.
// 모양은 대시보드(src/DashboardPage.tsx isMobileMenuOpen)와 같다. 1024px 이상은 예전 배치 그대로다.
// 크리에이터 페이지(src/CreatorPage.tsx)도 같은 서랍을 쓰므로 여는 · 닫는 규칙은 useMobileDrawer로 묶었다.

/** 좁은 화면용 사이드바 서랍의 열림 상태와 닫는 규칙.
 *  - 덮개를 누르거나, Esc를 누르거나, 서랍 안의 ✕를 누르면 닫는다.
 *  - 메뉴로 화면을 옮기면 닫는다 (같은 화면 메뉴를 눌러도 닫히도록 주소 key로 본다).
 *  - 열면 ✕로 포커스를 옮기고, 닫으면 햄버거로 돌려준다 (키보드 사용자가 길을 잃지 않게).
 *  덮개는 서랍 바깥만 덮고 서랍 안에 ✕가 있어서, 덮개가 햄버거를 가려도 늘 닫을 수 있다 (결정 11-6과 같은 문제를 피함). */
export function useMobileDrawer() {
  const [open, setOpen] = useState(false);
  const openerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const location = useLocation();

  useEffect(() => { setOpen(false); }, [location.key]);

  const close = useCallback(() => {
    setOpen(false);
    openerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close]);

  return { open, openDrawer: () => setOpen(true), close, openerRef, closeRef };
}

/** 서랍 aside에 붙이는 클래스 — lg 미만은 화면 왼쪽에 떠 있는 서랍(닫히면 밖으로 밀려나 보이지 않고 Tab도 안 감),
 *  lg 이상은 예전처럼 제자리(변형 · z-index 없음)라 넓은 화면 모양이 바뀌지 않는다.
 *  lgPosition: lg 이상에서 쓰던 원래 position (시청 셸은 static, 크리에이터 페이지는 위에 붙는 sticky). */
export const drawerAsideCls = (open: boolean, lgPosition: 'lg:static' | 'lg:sticky lg:bottom-auto' = 'lg:static') =>
  // 열 때는 visibility를 바로 바꿔야(전환 없이) ✕에 포커스를 줄 수 있고, 닫을 때는 밀려 나가는 동안 보이도록 visibility도 늦게 바꾼다.
  `fixed inset-y-0 left-0 z-50 duration-200 ease-in-out ${
    open ? 'transition-[translate] translate-x-0 visible shadow-2xl lg:shadow-none' : 'transition-[translate,visibility] -translate-x-full invisible'
  } ${lgPosition} lg:translate-none lg:visible lg:z-auto`;

/** 서랍 뒤 어두운 덮개 (lg 이상에는 없다) */
export function DrawerOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return <div aria-hidden="true" onClick={onClose} className="fixed inset-0 z-40 bg-black/50 lg:hidden" />;
}

// 'home' · 'inventory'는 지금 active로 넘기는 화면이 없지만 메뉴 활성 표시 자리로 남겨 둔다.
type NavKey = 'home' | 'live' | 'favorites' | 'inventory';

// search/onSearch를 주면 헤더 검색창이 해당 페이지의 검색어를 제어한다 (미지정 시 기존처럼 장식용).
export default function ViewerShell({
  children, active = 'live', hideChrome = false, title, search, onSearch,
}: {
  children: React.ReactNode; active?: NavKey; hideChrome?: boolean; title?: string;
  search?: string; onSearch?: (v: string) => void;
}) {
  const navigate = useNavigate();
  const drawer = useMobileDrawer();
  // 테마는 모든 화면이 같이 쓰는 저장값(src/theme.ts). 화면을 옮기거나(/live ↔ /live/:id) 새로고침해도 유지된다.
  const [isDarkMode, setDarkMode] = useDarkMode();
  const setIsDarkMode = (v: boolean) => setDarkMode(v);

  const navCls = (key: NavKey) =>
    `w-full flex items-center gap-3 px-3 py-2.5 text-sm font-bold rounded-lg transition-colors ${
      active === key
        ? 'text-slate-800 dark:text-white bg-slate-100 dark:bg-slate-800'
        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
    }`;

  return (
    // id: 채팅 패널의 모달 · 토스트 · 팝업 창(viewerchat/parts.tsx portalRoot)이 이 안에 붙어야 .dark 테마를 따른다.
    <div id="viewer-shell-root" className={`${isDarkMode ? 'dark' : ''}`}>
      <div className="flex h-screen overflow-hidden bg-white dark:bg-[#181a20] text-slate-800 dark:text-slate-200">
        {/* Sidebar — lg 미만은 서랍 (useMobileDrawer 주석 참고) */}
        {!hideChrome && <DrawerOverlay open={drawer.open} onClose={drawer.close} />}
        {!hideChrome && (
          <aside id="viewer-sidebar" aria-label="메뉴" className={`w-64 border-r border-slate-200 dark:border-slate-800 flex flex-col bg-white dark:bg-[#181a20] shrink-0 overflow-y-auto custom-scrollbar ${drawerAsideCls(drawer.open)}`}>
            <div className="p-4 flex items-center gap-2">
              {/* 넓은 화면에서는 예전처럼 장식용 아이콘, 서랍일 때는 같은 자리에 닫기 버튼 */}
              <Menu size={24} className="hidden lg:block text-slate-600 dark:text-slate-300" />
              <button ref={drawer.closeRef} onClick={drawer.close} aria-label="메뉴 닫기" className="lg:hidden -m-1 p-1 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X size={24} />
              </button>
              <button onClick={() => navigate('/dashboard')} className="hover:opacity-80 transition-opacity">
                <Logo markClassName="h-[26px] w-auto" wordClassName="text-lg" />
              </button>
            </div>

            {/* [서버 연결] 실서버: GET /me(등급 · 닉네임 · 소셜 ID), GET /me/wallet(캐시 · 강냉이) — 지금은 '홍길동' 고정 텍스트를 보여준다 */}
            <div className="px-4 py-2">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white font-bold text-xs">LV.50</div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">블랙 다이아</div>
                  <div className="text-sm font-bold text-slate-800 dark:text-white">홍길동</div>
                </div>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-3 mb-4 text-xs space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">소셜 ID</span>
                  <span className="text-slate-700 dark:text-slate-300 flex items-center gap-1"><span className="w-3 h-3 bg-purple-500 rounded-sm inline-block" />tester@example.com</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">투네이션 ID</span>
                  <span className="text-blue-500 hover:underline cursor-pointer">투네이션 ID 연결</span>
                </div>
              </div>
              <div className="space-y-2 mb-4">
                <div className="flex justify-between items-center"><span className="text-sm text-slate-600 dark:text-slate-400">캐시</span><span className="text-sm font-bold text-slate-800 dark:text-white">27,422,490</span></div>
                <div className="flex justify-between items-center"><span className="text-sm text-slate-600 dark:text-slate-400">강냉이</span><span className="text-sm font-bold text-slate-800 dark:text-white">9,792,431</span></div>
              </div>
              <div className="space-y-2 mb-6">
                <button className="w-full py-2.5 bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-lg transition-colors">캐시 충전</button>
                <button className="w-full py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center justify-center gap-2">
                  <Smartphone size={16} /> 모바일에서 충전 (QR코드)
                </button>
              </div>
            </div>

            <nav className="flex-1 px-2 space-y-1">
              <button onClick={() => navigate('/creator')} className={navCls('home')}><Home size={18} /> 홈</button>
              <button onClick={() => navigate('/live')} className={navCls('live')}>
                <Play size={18} /> 전체 라이브
                <span className="ml-auto bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded font-bold">LIVE</span>
              </button>
              <button onClick={() => navigate('/live?tab=favorites')} className={navCls('favorites')}><Star size={18} /> 즐겨찾기</button>
              <button className={navCls('inventory')}><Package size={18} /> 인벤토리</button>
              <button className="w-full flex items-center justify-between px-3 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg">
                <span className="flex items-center gap-3"><User size={18} /> 내정보</span><ChevronDown size={16} />
              </button>
              <button className="w-full flex items-center justify-between px-3 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg">
                <span className="flex items-center gap-3"><Trophy size={18} /> 투네 랭킹</span><ChevronDown size={16} />
              </button>
              <button className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg"><Gamepad2 size={18} /> 강냉이 사용하기(투네랜드)</button>
              <button className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg"><ShoppingBag size={18} /> 투네이션 더굿즈(기프트 샵)</button>
              <button className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg"><Headphones size={18} /> 고객센터</button>
            </nav>

            <div className="p-4 border-t border-slate-200 dark:border-slate-800 mt-auto">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-600 dark:text-slate-400">어두운 테마</span>
                <button onClick={() => setIsDarkMode(!isDarkMode)} role="switch" aria-checked={isDarkMode} aria-label="어두운 테마" className={`w-10 h-5 rounded-full relative transition-colors ${isDarkMode ? 'bg-blue-500' : 'bg-slate-300'}`}>
                  <div className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-transform ${isDarkMode ? 'translate-x-5' : 'translate-x-0.5'}`} />
                </button>
              </div>
            </div>
          </aside>
        )}

        {/* Main */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {!hideChrome && (
            <header className="h-16 border-b border-slate-200 dark:border-slate-800 px-4 lg:px-8 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1 min-w-0">
                <button ref={drawer.openerRef} onClick={drawer.openDrawer} aria-label="메뉴 열기" aria-expanded={drawer.open} aria-controls="viewer-sidebar"
                  className="lg:hidden -ml-2 p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0">
                  <Menu size={22} />
                </button>
                {title && <h1 className="text-lg lg:text-xl font-bold text-slate-900 dark:text-white truncate">{title}</h1>}
              </div>
              <div className="flex items-center gap-2 lg:gap-3 shrink-0">
                <div className="relative hidden md:block">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={search ?? ''}
                    onChange={(e) => onSearch?.(e.target.value)}
                    readOnly={!onSearch}
                    placeholder="라이브 · 크리에이터 검색" aria-label="라이브 · 크리에이터 검색"
                    className="pl-9 pr-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64" />
                </div>
                <button aria-label="알림" className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full relative">
                  <Bell size={20} /><span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-[#181a20]" />
                </button>
                <div className="relative group">
                  {/* 좁은 화면에서는 '크리에이터 님' 글자가 숨어 이름이 사라지므로 aria-label로 이름을 붙인다 */}
                  <button aria-label="크리에이터 님" className="flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 p-1.5 rounded-lg transition-colors">
                    <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full shrink-0" />
                    <span className="text-sm font-medium hidden sm:block whitespace-nowrap">크리에이터 님</span>
                    <ChevronDown size={14} className="text-slate-400 hidden sm:block" />
                  </button>
                  <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 opacity-0 invisible group-hover:opacity-100 group-hover:visible group-has-[:focus-visible]:opacity-100 group-has-[:focus-visible]:visible transition-all duration-200 z-50 p-2">
                    <button onClick={() => navigate('/dashboard')} className="w-full text-left px-4 py-2.5 text-sm font-bold rounded-lg mb-1 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">크리에이터 스튜디오</button>
                    <button onClick={() => navigate('/live')} className="w-full text-left px-4 py-2.5 text-sm font-bold rounded-lg bg-blue-500 text-white">도네이터 후원페이지</button>
                  </div>
                </div>
              </div>
            </header>
          )}
          {/* relative: absolute/sr-only 자손이 문서 높이를 늘리지 않도록 가둠 */}
          <div className="relative flex-1 overflow-y-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
