// 크리에이터 스튜디오 대시보드 셸 — 왼쪽 사이드바 + 상단 헤더를 여러 메뉴 화면이 함께 쓴다.
// 어떤 화면을 보여줄지는 state가 아니라 URL 경로로 정한다(activePage) → 새로고침해도 유지된다.
// 통합 알림창(/dashboard) 화면은 이 파일 안에 있고, 방송 관리·설정·분석은 별도 컴포넌트, 채팅 위젯은 iframe이다.
// 프리셋 그룹·위젯 주소 같은 서버 데이터는 studioApi(src/api/studio.ts)에서 받는다.
import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, Settings, Monitor, Mic,
  Heart, Package, User, ChevronRight, ChevronLeft, Bell,
  Play, Copy, Image as ImageIcon, Type, Plus,
  ChevronDown, ChevronUp, X, Search, Moon, Sun,
  Menu, Pencil, Check, Lock, CreditCard, HelpCircle, Radio, ShieldCheck, ExternalLink
} from 'lucide-react';
import BroadcastSettingsPage from './BroadcastSettingsPage';
import BroadcastAnalyticsPage from './BroadcastAnalyticsPage';
import { Logo } from './Logo';
import { studioApi } from './api/studio';
import type { AlertPresetGroup } from './api/studio';
import { useDarkMode } from './theme';

// 서버 데이터: 통합 알림창 위젯 주소와 프리셋 그룹 초기값. 모듈을 불러올 때 한 번만 받아 둔다.
const WIDGET_URLS = studioApi.widgetUrls();
const INITIAL_GROUPS = studioApi.alertPresetGroups();

const SidebarMenuItem = ({ icon: Icon, label, active = false, hasSubmenu = false, isExpanded = false, isSubItem = false, onClick }: any) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center justify-between px-3 py-1.5 transition-colors rounded-lg ${
      isSubItem 
        ? `pl-10 text-[14px] ${active ? 'text-blue-600 dark:text-blue-400 font-semibold bg-blue-50 dark:bg-blue-900/20' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'}`
        : `text-[15px] font-bold ${active ? 'text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-800/50' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'}`
    }`}
  >
    <div className={`flex items-center ${isSubItem ? 'gap-3' : 'gap-3'}`}>
      {isSubItem ? (
        <span className="text-slate-400 dark:text-slate-500 text-sm">-</span>
      ) : (
        Icon && <Icon size={18} className={active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'} />
      )}
      <span>{label}</span>
    </div>
    {hasSubmenu && (
      isExpanded ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />
    )}
  </button>
);

const Section = ({ title, subtitle, children }: any) => (
  <div className="bg-white dark:bg-[#181a20] rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
    <h3 className="text-lg font-bold mb-1 text-slate-900 dark:text-white">{title}</h3>
    {subtitle && <p className="text-xs text-slate-500 mb-6">{subtitle}</p>}
    {children}
  </div>
);

const PresetItem = ({ label, desc, isChecked = true, onDelete, onChangeDesc, onToggle }: any) => (
  <div className="group flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-white dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 rounded-lg mb-2 gap-3 sm:gap-0 relative pr-12">
    <div className="flex items-center gap-4 w-full sm:w-24 shrink-0">
      <span className="text-sm font-bold text-slate-700 dark:text-slate-300 truncate">{label}</span>
    </div>
    <div className="flex-1 w-full sm:w-auto sm:px-4">
      <input aria-label={`${label} 조건`} 
        type="text" 
        value={desc} 
        onChange={(e) => onChangeDesc?.(e.target.value)}
        placeholder="조건을 입력하세요 (예: 후원금액 1,000 cash 이상)" 
        className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 px-4 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500" 
      />
    </div>
    <div className="flex items-center gap-4 justify-between sm:justify-end shrink-0">
      {/* 사용 스위치: defaultChecked(비제어)라 껐다 켠 값이 state에 남지 않던 것을 isChecked와 연결한다.
          label로 감싸 스위치를 눌러도 체크박스가 바뀌게 하고(예전엔 div라 눌러도 반응 없음), 화면 낭독용 이름·키보드 포커스 표시를 붙인다. */}
      <label className="relative inline-flex items-center cursor-pointer">
        <input type="checkbox" role="switch" aria-label={`${label} 사용`} className="sr-only peer" checked={isChecked} onChange={(e) => onToggle?.(e.target.checked)} />
        <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-500"></div>
      </label>
      <button className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-1">
        설정 <ChevronDown size={14} className="text-slate-400" />
      </button>
    </div>
    <button 
      onClick={onDelete}
      // 키보드로 포커스하면 보이도록 focus-visible:opacity-100 (마우스로는 예전처럼 올렸을 때만 보임)
      className="absolute right-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md transition-all"
      title="프리셋 삭제"
    >
      <X size={16} />
    </button>
  </div>
);

const SettingRow = ({ label, children }: any) => (
  <div className="flex flex-col sm:flex-row sm:items-start py-4 border-b border-slate-100 dark:border-slate-800 last:border-0 gap-2 sm:gap-0">
    <div className="w-full sm:w-40 sm:pt-2 text-sm font-medium text-slate-600 dark:text-slate-400">{label}</div>
    <div className="flex-1 w-full">{children}</div>
  </div>
);

const LayoutOption = ({ icon: Icon, active = false, label }: any) => (
  <button className={`flex flex-col items-center justify-center gap-2 w-20 h-20 rounded-lg border-2 transition-all ${
    active 
      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400' 
      : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-400'
  }`}>
    <Icon size={24} />
    {label && <span className="text-xs font-medium">{label}</span>}
  </button>
);

export default function DashboardPage() {
  const navigate = useNavigate();
  // 헤더의 다크 모드 버튼 — 모든 화면이 같이 쓰는 테마(src/theme.ts)를 바꾼다
  const [isDark, setDarkMode] = useDarkMode();
  const [isPreviewOpen, setIsPreviewOpen] = useState(true);
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [isGroupDropdownOpen, setIsGroupDropdownOpen] = useState(false);
  
  // [서버 연결] 실서버: GET /widgets/alertbox/preset-groups 로 받은 목록으로 시작 — 지금은 목업 목록.
  // 그룹·프리셋 변경은 이 state만 바꾸고 원본 목업 배열은 건드리지 않는다(매번 새 배열을 만든다).
  const [groups, setGroups] = useState<AlertPresetGroup[]>(INITIAL_GROUPS);
  const [selectedGroupId, setSelectedGroupId] = useState('g3');
  const [isEditingGroupName, setIsEditingGroupName] = useState(false);
  const [editingGroupName, setEditingGroupName] = useState('');
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({
    '라이브 방송': true,
    '위젯 관리': true,
    '후원 관리': true,
    '계정 설정': true,
  });
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const groupDropdownRef = useRef<HTMLDivElement>(null);
  // 메인 콘텐츠 페이지는 URL에서 결정 (state가 아니므로 새로고침해도 유지됨)
  //  - /dashboard             → 통합 알림창
  //  - /broadcast-manage      → 라이브 방송 > 방송 관리 (방송 정보 · 채팅 · 시청 옵션 · 송출 상태 · 채팅 패널)
  //  - /broadcast-settings    → 라이브 방송 > 방송 설정 (송출 프로그램 연결)
  //  - /broadcast-analytics   → 라이브 방송 > 방송 분석
  //  - /chat-widget(.html)    → 위젯 관리 > 채팅 위젯
  const location = useLocation();
  const activePage: 'alerts' | 'manage' | 'broadcast' | 'analytics' | 'chatwidget' =
    location.pathname.startsWith('/chat-widget') ? 'chatwidget'
    : location.pathname.startsWith('/broadcast-analytics') ? 'analytics'
    : location.pathname.startsWith('/broadcast-manage') ? 'manage'
    : location.pathname.startsWith('/broadcast-settings') ? 'broadcast' : 'alerts';

  // 메뉴 경로가 모두 같은 <DashboardPage>라 화면을 바꿔도 state가 그대로 남는다.
  // 경로가 바뀌면 모바일 사이드바·그룹 드롭다운·그룹 관리 창을 닫아, 열린 채로 다른 화면에 남지 않게 한다.
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsGroupDropdownOpen(false);
    setIsGroupModalOpen(false);
  }, [location.pathname]);

  // 그룹 드롭다운: 바깥을 누르거나 Esc를 누르면 닫는다.
  useEffect(() => {
    if (!isGroupDropdownOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (groupDropdownRef.current && !groupDropdownRef.current.contains(e.target as Node)) setIsGroupDropdownOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsGroupDropdownOpen(false); };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isGroupDropdownOpen]);

  // 그룹 관리 창: Esc로 닫는다. 이름을 고치는 중이면 Esc는 창을 닫지 않는다(입력 중 실수로 창이 닫히지 않게).
  useEffect(() => {
    if (!isGroupModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape' && !isEditingGroupName) setIsGroupModalOpen(false); };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isGroupModalOpen, isEditingGroupName]);

  // 화면을 떠날 때 남은 '복사됨' 타이머를 지운다 (언마운트 뒤 setState 방지).
  useEffect(() => () => {
    if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
  }, []);

  const toggleMenu = (menu: string) => {
    setExpandedMenus(prev => ({ ...prev, [menu]: !prev[menu] }));
  };

  // 방송 관리자 페이지 — 별도 운영 도구이므로 새 탭으로 연다.
  // noopener를 주면 새 탭이 window.opener로 이 창을 건드리지 못한다.
  const openAdmin = () => {
    window.open('/admin', '_blank', 'noopener,noreferrer');
  };

  const activeGroup = groups.find(g => g.id === selectedGroupId) || groups[0];

  // [서버 연결] 프리셋 추가·삭제·조건 수정 — 실서버: POST·DELETE·PATCH /widgets/alertbox/preset-groups/{그룹}/presets
  // — 지금은 화면 state만 바꾼다. 새 프리셋 이름은 'N번 프리셋'이다.
  const handleAddPreset = () => {
    setGroups(prev => prev.map(g => {
      if (g.id === selectedGroupId) {
        const newPresetId = `p${Date.now()}`;
        // N = (지금 있는 'N번 프리셋' 중 가장 큰 번호, 개수 중 큰 쪽) + 1.
        // 예전엔 '개수 + 1'이라 중간 것을 지우고 추가하면 같은 이름이 둘 생겼다. 지운 적이 없으면 결과는 예전과 같다.
        const maxNo = g.presets.reduce((m, p) => {
          const no = /^(\d+)번 프리셋$/.exec(p.label);
          return no ? Math.max(m, Number(no[1])) : m;
        }, g.presets.length);
        return {
          ...g,
          presets: [
            ...g.presets,
            { id: newPresetId, label: `${maxNo + 1}번 프리셋`, desc: '', isChecked: true }
          ]
        };
      }
      return g;
    }));
  };

  const handleDeletePreset = (presetId: string) => {
    setGroups(prev => prev.map(g => {
      if (g.id === selectedGroupId) {
        return {
          ...g,
          presets: g.presets.filter(p => p.id !== presetId)
        };
      }
      return g;
    }));
  };

  // 프리셋 사용 스위치 — 켜고 끈 값을 state에 남긴다 (그룹을 바꿨다 돌아와도 유지).
  const handleTogglePreset = (presetId: string, checked: boolean) => {
    setGroups(prev => prev.map(g => g.id === selectedGroupId
      ? { ...g, presets: g.presets.map(p => p.id === presetId ? { ...p, isChecked: checked } : p) }
      : g));
  };

  const handleChangePresetDesc = (presetId: string, newDesc: string) => {
    setGroups(prev => prev.map(g => {
      if (g.id === selectedGroupId) {
        return {
          ...g,
          presets: g.presets.map(p => p.id === presetId ? { ...p, desc: newDesc } : p)
        };
      }
      return g;
    }));
  };

  // [서버 연결] 그룹 추가·삭제·이름 변경 — 실서버: POST·DELETE·PATCH /widgets/alertbox/preset-groups — 지금은 화면 state만 바꾼다.
  const handleAddGroup = () => {
    const newGroupId = `g${Date.now()}`;
    setGroups(prev => [
      ...prev,
      { id: newGroupId, name: '새 프리셋 그룹', presets: [] }
    ]);
    setSelectedGroupId(newGroupId);
  };

  const handleDeleteGroup = (groupIdToDelete?: string) => {
    const targetId = groupIdToDelete || selectedGroupId;
    if (groups.length <= 1) {
      alert('최소 1개의 프리셋 그룹이 필요합니다.');
      return;
    }
    if (window.confirm('이 프리셋 그룹을 삭제하시겠습니까?')) {
      setGroups(prev => prev.filter(g => g.id !== targetId));
      if (selectedGroupId === targetId) {
        setSelectedGroupId(groups.find(g => g.id !== targetId)!.id);
      }
    }
  };

  const handleSaveGroupName = () => {
    if (editingGroupName.trim()) {
      const targetId = editingGroupId || selectedGroupId;
      setGroups(prev => prev.map(g => 
        g.id === targetId ? { ...g, name: editingGroupName.trim() } : g
      ));
    }
    setIsEditingGroupName(false);
    setEditingGroupId(null);
  };

  // [서버 연결] 실서버: 복사할 주소는 GET /widgets/alertbox/url 로 받은 위젯 주소 — 지금은 목업 주소를 클립보드에 복사만 한다.
  // '복사됨' 표시는 2초 뒤 원래대로 돌아온다.
  const handleCopy = (url: string, type: string) => {
    // 비보안(http) 환경에서는 navigator.clipboard가 없고, 권한이 없으면 거부된다 → 오류가 나지 않게 막는다.
    // 쓰기가 성공했을 때만 '복사됨'으로 바꾼다 (실패했는데 복사됐다고 보이지 않게 — 방송 설정 화면과 같은 규칙).
    navigator.clipboard?.writeText(url).then(() => {
      setCopiedUrl(type);
      // 연달아 누르면 앞 타이머가 '복사됨'을 일찍 지우지 않도록 이전 타이머를 지운다.
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = setTimeout(() => setCopiedUrl(null), 2000);
    }).catch(() => {});
  };

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-[#0f1115] text-slate-800 dark:text-slate-200 font-sans overflow-hidden">
      {/* Mobile Sidebar Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 transform ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} lg:relative lg:translate-x-0 transition duration-200 ease-in-out w-64 bg-white dark:bg-[#181a20] border-r border-slate-200 dark:border-slate-800 flex flex-col shrink-0 z-30`}>
        {/* Logo */}
        <div className="h-16 flex items-center px-6 border-b border-slate-100 dark:border-slate-800">
           <Logo markClassName="h-[26px] w-auto" wordClassName="text-lg" />
           <button className="ml-auto text-slate-400 hover:text-slate-600" aria-label="사이드바 접기">
             <ChevronRight size={16} className="rotate-180"/>
           </button>
        </div>
        
        {/* Menu */}
        <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto custom-scrollbar">
          <SidebarMenuItem icon={LayoutDashboard} label="대시보드" />
          
          {/* 라이브 방송 — 1단계 웹 스트리밍 신규 메뉴 */}
          <SidebarMenuItem
            icon={Radio}
            label="라이브 방송"
            hasSubmenu
            isExpanded={expandedMenus['라이브 방송']}
            onClick={() => toggleMenu('라이브 방송')}
          />
          {expandedMenus['라이브 방송'] && (
            <div className="space-y-0.5 mb-1">
              <div className="relative">
                {activePage === 'manage' && <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500 rounded-r-full"></div>}
                <SidebarMenuItem label="방송 관리" isSubItem active={activePage === 'manage'} onClick={() => navigate('/broadcast-manage')} />
              </div>
              <div className="relative">
                {activePage === 'broadcast' && <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500 rounded-r-full"></div>}
                <SidebarMenuItem label="방송 설정" isSubItem active={activePage === 'broadcast'} onClick={() => navigate('/broadcast-settings')} />
              </div>
              <div className="relative">
                {activePage === 'analytics' && <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500 rounded-r-full"></div>}
                <SidebarMenuItem label="방송 분석" isSubItem active={activePage === 'analytics'} onClick={() => navigate('/broadcast-analytics')} />
              </div>
            </div>
          )}

          <SidebarMenuItem 
            icon={Monitor}
            label="위젯 관리" 
            hasSubmenu 
            isExpanded={expandedMenus['위젯 관리']} 
            onClick={() => toggleMenu('위젯 관리')} 
          />
          {expandedMenus['위젯 관리'] && (
            <div className="space-y-0.5 mb-1">
              <SidebarMenuItem label="전체 화면 위젯" isSubItem onClick={() => navigate('/')} />
              <div className="relative">
                {activePage === 'alerts' && <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500 rounded-r-full"></div>}
                <SidebarMenuItem label="통합 알림창" isSubItem active={activePage === 'alerts'} onClick={() => navigate('/dashboard')} />
              </div>
              <SidebarMenuItem label="위젯" isSubItem />
              {/* 채팅 위젯 설정 — 대시보드 셸 안에 public/chat-widget-app.html 을 띄운다 */}
              <div className="relative">
                {activePage === 'chatwidget' && <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500 rounded-r-full"></div>}
                <SidebarMenuItem label="채팅 위젯" isSubItem active={activePage === 'chatwidget'} onClick={() => navigate('/chat-widget.html')} />
              </div>
              <SidebarMenuItem label="크루 스튜디오" isSubItem onClick={() => window.location.href = 'https://excel-eosin-sigma.vercel.app/'} />
              <SidebarMenuItem label="간편설정" isSubItem />
            </div>
          )}

          <SidebarMenuItem icon={Mic} label="모두의 보이스" />
          
          <SidebarMenuItem 
            icon={Heart}
            label="후원 관리" 
            hasSubmenu 
            isExpanded={expandedMenus['후원 관리']} 
            onClick={() => toggleMenu('후원 관리')} 
          />
          {expandedMenus['후원 관리'] && (
            <div className="space-y-0.5 mb-1">
              <SidebarMenuItem label="후원 페이지" isSubItem />
              <SidebarMenuItem label="후원 리스트" isSubItem />
              <SidebarMenuItem label="후원 순위" isSubItem />
              <SidebarMenuItem label="후원 필터링" isSubItem />
              <SidebarMenuItem label="칭호 설정" isSubItem />
            </div>
          )}

          <SidebarMenuItem icon={Package} label="인벤토리" />
          
          <SidebarMenuItem 
            icon={User}
            label="계정 설정" 
            hasSubmenu 
            isExpanded={expandedMenus['계정 설정']} 
            onClick={() => toggleMenu('계정 설정')} 
          />
          {expandedMenus['계정 설정'] && (
            <div className="space-y-0.5 mb-1">
              <SidebarMenuItem label="기본 설정" isSubItem />
              <SidebarMenuItem label="채널 관리" isSubItem />
            </div>
          )}

          <SidebarMenuItem icon={CreditCard} label="정산" />
          <SidebarMenuItem icon={HelpCircle} label="고객센터" />
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        {/* 자리가 모자라면(태블릿 너비) 제목 쪽은 그대로 두고 오른쪽 검색칸만 줄어들게 한다. 넓은 화면에서는 검색칸이 원래 폭(w-64) 그대로다. */}
        <header className="h-16 bg-white dark:bg-[#181a20] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-4 lg:px-8 shrink-0">
           <div className="flex items-center gap-3 shrink-0">
             <button 
               className="lg:hidden p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
               onClick={() => setIsMobileMenuOpen(true)}
               aria-label="메뉴 열기" // 아이콘만 있는 버튼
             >
               <Menu size={20} />
             </button>
             {/* 좁은 화면에서 제목이 한 글자씩 세로로 꺾이지 않게 줄바꿈을 막는다 */}
             <h1 className="text-lg lg:text-xl font-bold text-slate-800 dark:text-white whitespace-nowrap">{activePage === 'manage' ? '방송 관리' : activePage === 'broadcast' ? '방송 설정' : activePage === 'analytics' ? '방송 분석' : activePage === 'chatwidget' ? '채팅 위젯' : '통합알림창'}</h1>
             {/* 방송 관리자 페이지 — 라이브 방송 화면(방송 관리 · 방송 설정 · 방송 분석)에서만 노출 */}
             {(activePage === 'manage' || activePage === 'broadcast' || activePage === 'analytics') && (
               <button
                 onClick={openAdmin}
                 title="방송 관리자 페이지를 새 탭으로 엽니다"
                 className="ml-1 lg:ml-2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-500 hover:bg-blue-600 text-white text-xs lg:text-sm font-bold rounded-lg transition-colors shrink-0"
               >
                 <ShieldCheck size={15} />
                 <span className="hidden sm:inline">방송 관리자 페이지</span>
                 <span className="sm:hidden">관리자</span>
                 <ExternalLink size={13} className="opacity-80" />
               </button>
             )}
           </div>
           
           <div className="flex items-center gap-2 lg:gap-4 min-w-0">
             {/* 검색·알림 버튼은 목업이라 동작하지 않는다. 다크 모드 버튼은 모든 화면이 같이 쓰는 테마를 바꾼다 (src/theme.ts). */}
             <div className="relative hidden md:block min-w-0">
               <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
               <input type="text" placeholder="검색" aria-label="검색" className="pl-10 pr-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64 max-w-full transition-all" />
             </div>
             <div className="flex items-center gap-1 lg:gap-2 md:border-l border-slate-200 dark:border-slate-700 md:pl-4">
               <button onClick={() => setDarkMode(!isDark)} aria-pressed={isDark} className="hidden sm:block p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full" aria-label="다크 모드" title={isDark ? '라이트 모드로 전환' : '다크 모드로 전환'}>
                 {isDark ? <Sun size={20} /> : <Moon size={20} />}
               </button>
               <button className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full relative" aria-label="알림">
                 <Bell size={20} />
                 <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-[#181a20]"></span>
               </button>
               <div className="relative group">
                 <button 
                   className="flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 p-1.5 rounded-lg transition-colors ml-1 lg:ml-2"
                 >
                   <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full shrink-0"></div>
                   <span className="text-sm font-medium hidden sm:block whitespace-nowrap">크리에이터 님</span>
                   <ChevronDown size={14} className="text-slate-400 hidden sm:block" />
                 </button>
                 
                 {/* 프로필 메뉴 — 마우스 올림 또는 키보드 포커스(:focus-visible)로 열린다 */}
                 <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 opacity-0 invisible group-hover:opacity-100 group-hover:visible group-has-[:focus-visible]:opacity-100 group-has-[:focus-visible]:visible transition-all duration-200 z-50 p-2">
                   <button 
                     onClick={() => navigate('/dashboard')}
                     className="w-full text-left px-4 py-2.5 text-sm font-bold rounded-lg mb-1 bg-blue-500 text-white"
                   >
                     크리에이터 스튜디오
                   </button>
                   <button 
                     onClick={() => navigate('/live')}
                     className="w-full text-left px-4 py-2.5 text-sm font-bold rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                   >
                     도네이터 후원페이지
                   </button>
                 </div>
               </div>
             </div>
           </div>
        </header>

        {activePage === 'chatwidget' ? (
          /* 채팅 위젯 설정 화면은 독립 HTML(설정 · 테스트 탭 + 400px 고정 미리보기)이라 콘텐츠 영역을 꽉 채운 iframe으로 띄운다.
             iframe 안에서 스크롤되므로 오른쪽 미리보기가 sticky로 고정된다. */
          <div className="relative flex-1 min-h-0 bg-gray-50 dark:bg-[#0f1115]">
            <iframe
              src="/chat-widget-app.html?embed=1"
              title="채팅 위젯 설정"
              className="absolute inset-0 w-full h-full border-0"
            />
          </div>
        ) : (
        <div className="relative flex-1 overflow-y-auto p-4 lg:p-8">
          {activePage === 'manage' && <BroadcastSettingsPage mode="manage" />}
          {activePage === 'broadcast' && <BroadcastSettingsPage mode="settings" />}
          {activePage === 'analytics' && <BroadcastAnalyticsPage />}
          {activePage === 'alerts' && (
           <div className="max-w-7xl mx-auto">
             {/* Tabs */}
             <div className="flex gap-2 mb-6 lg:mb-8 overflow-x-auto custom-scrollbar pb-2">
               <button className="px-4 py-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-full text-sm font-bold whitespace-nowrap">후원 알림 설정</button>
               <button className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full text-sm font-bold whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">유튜브 알림 설정</button>
               <button className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full text-sm font-bold whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">치지직 알림 설정</button>
               <button className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full text-sm font-bold whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">트위치 알림 설정</button>
             </div>

             {/* URL Section */}
             <div className="flex flex-col sm:flex-row items-center gap-4 bg-white dark:bg-[#181a20] border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-sm mb-8">
               <div className="w-full sm:w-48 shrink-0">
                 <div className="relative">
                   <select aria-label="URL 종류" className="w-full appearance-none bg-transparent border-none focus:ring-0 text-sm font-bold text-slate-700 dark:text-slate-200 pl-4 pr-8 py-2 cursor-pointer">
                     <option>통합 알림 URL</option>
                   </select>
                   <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                 </div>
               </div>
               
               <div className="flex-1 w-full relative group">
                 {/* Revealed state (always takes up space) */}
                 {/* 마우스 올림 또는 키보드 포커스(:focus-visible, Tab으로 복사 버튼에 왔을 때)로 보인다 */}
                 <div className="bg-white dark:bg-[#181a20] rounded-xl border border-blue-200 dark:border-blue-900/50 p-2 space-y-2 shadow-inner opacity-0 group-hover:opacity-100 group-has-[:focus-visible]:opacity-100 transition-opacity duration-300">
                   {/* PC URL */}
                   <div className="flex items-center gap-2">
                     <span className="text-xs font-bold text-slate-500 w-12 shrink-0 text-center">PC용</span>
                     <div className="flex-1 bg-slate-50 dark:bg-slate-800 rounded px-3 py-2 text-xs text-slate-600 dark:text-slate-300 font-mono truncate">
                       {WIDGET_URLS.pc}
                     </div>
                     <button
                       onClick={() => handleCopy(WIDGET_URLS.pc, 'pc')}
                       className="px-3 py-2 bg-blue-50 hover:bg-blue-100 dark:bg-blue-500/10 dark:hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 rounded text-xs font-bold transition-colors flex items-center gap-1 shrink-0"
                     >
                       {copiedUrl === 'pc' ? <><Check size={14} /> 복사됨</> : <><Copy size={14} /> 복사</>}
                     </button>
                   </div>
                   {/* Mobile URL */}
                   <div className="flex items-center gap-2">
                     <span className="text-xs font-bold text-slate-500 w-12 shrink-0 text-center">모바일용</span>
                     <div className="flex-1 bg-slate-50 dark:bg-slate-800 rounded px-3 py-2 text-xs text-slate-600 dark:text-slate-300 font-mono truncate">
                       {WIDGET_URLS.mobile}
                     </div>
                     <button
                       onClick={() => handleCopy(WIDGET_URLS.mobile, 'mobile')}
                       className="px-3 py-2 bg-blue-50 hover:bg-blue-100 dark:bg-blue-500/10 dark:hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 rounded text-xs font-bold transition-colors flex items-center gap-1 shrink-0"
                     >
                       {copiedUrl === 'mobile' ? <><Check size={14} /> 복사됨</> : <><Copy size={14} /> 복사</>}
                     </button>
                   </div>
                 </div>

                 {/* Hidden state (default) */}
                 <div className="absolute inset-0 bg-slate-100 dark:bg-slate-800 rounded-xl z-10 flex items-center justify-center transition-opacity duration-300 group-hover:opacity-0 group-hover:pointer-events-none group-has-[:focus-visible]:opacity-0 group-has-[:focus-visible]:pointer-events-none border border-slate-200 dark:border-slate-700">
                   <span className="text-slate-500 dark:text-slate-400 text-sm font-bold flex items-center gap-2">
                     <Lock size={16} /> 마우스 오버하여 URL 확인
                   </span>
                 </div>
               </div>
             </div>

             {/* Sub-tabs Dropdown */}
             <div className="mb-6 lg:mb-8">
               <button className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-[#181a20] border border-slate-200 dark:border-slate-800 rounded-full shadow-sm text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                 <div className="w-6 h-6 bg-blue-500 text-white rounded flex items-center justify-center text-xs font-black">T</div>
                 텍스트 후원 알림
                 <ChevronDown size={16} className="text-slate-400 ml-1" />
               </button>
             </div>

             <div className="flex flex-col lg:flex-row gap-6 lg:gap-0 relative">
               {/* Settings Form */}
               <div className={`flex-1 min-w-0 space-y-6 transition-all duration-300 ${isPreviewOpen ? 'lg:pr-8' : ''}`}>
                 {/* Preset Group Settings */}
                 <Section title="프리셋 그룹 설정" subtitle="방송 주제 별로 프리셋을 그룹화하여 다르게 적용할 수 있습니다.">
                    <div className="flex items-center justify-between mb-8 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
                      <div className="flex items-center gap-6">
                        <span className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <span className="w-1 h-1 bg-slate-900 dark:bg-white rounded-full"></span>
                          현재 그룹
                        </span>
                        <div className="relative" ref={groupDropdownRef}>
                          <button 
                            onClick={() => setIsGroupDropdownOpen(!isGroupDropdownOpen)}
                            className="flex items-center justify-between w-64 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg px-4 py-2 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            {/* 긴 그룹 이름이 고정 너비(w-64) 버튼 밖으로 넘치지 않게 말줄임 */}
                            <span className="truncate">{activeGroup.name}</span>
                            <ChevronDown size={16} className="text-slate-400 shrink-0" />
                          </button>
                          
                          {isGroupDropdownOpen && (
                            <div className="absolute top-full left-0 mt-1 w-64 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl z-10 p-2">
                              <div className="space-y-1 mb-2 max-h-48 overflow-y-auto">
                                {groups.map(group => (
                                  <label key={group.id} className="flex items-center gap-3 px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-700 rounded cursor-pointer">
                                    <input 
                                      type="radio" 
                                      name="group" 
                                      value={group.id}
                                      checked={selectedGroupId === group.id}
                                      onChange={() => {
                                        setSelectedGroupId(group.id);
                                        setIsGroupDropdownOpen(false);
                                      }}
                                      className="w-4 h-4 text-blue-500 border-slate-300 focus:ring-blue-500" 
                                    />
                                    <span className="text-sm text-slate-700 dark:text-slate-200">{group.name}</span>
                                  </label>
                                ))}
                              </div>
                              <button 
                                onClick={() => setIsGroupDropdownOpen(false)}
                                className="w-full py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-md text-sm font-bold transition-colors"
                              >
                                선택
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                      <button 
                        onClick={() => setIsGroupModalOpen(true)}
                        className="w-full sm:w-auto px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm font-medium hover:bg-white dark:hover:bg-slate-700 transition-colors flex items-center justify-center gap-2 text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800"
                      >
                        <Settings size={16} className="text-slate-500" />
                        그룹 관리
                      </button>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-4 gap-3 sm:gap-0">
                        <div>
                          <h4 className="text-base font-bold text-slate-900 dark:text-white mb-1">
                            {`{${activeGroup.name}}`} 그룹 내 프리셋 목록
                          </h4>
                          <p className="text-xs text-slate-500">알림 조건을 미리 설정하여 쉽게 추가하고 삭제 할 수 있는 기능입니다.</p>
                        </div>
                        <button 
                          onClick={handleAddPreset}
                          className="w-full sm:w-auto px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-bold transition-colors flex items-center justify-center gap-1"
                        >
                          <Plus size={16} />
                          프리셋 추가
                        </button>
                      </div>
                      
                      <div className="space-y-2">
                        {activeGroup.presets.length === 0 ? (
                          <div className="text-center py-8 text-slate-500 dark:text-slate-400 text-sm bg-white dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 rounded-lg">
                            등록된 프리셋이 없습니다. 새 프리셋을 추가해보세요.
                          </div>
                        ) : (
                          activeGroup.presets.map(preset => (
                            <PresetItem 
                              key={preset.id}
                              label={preset.label} 
                              desc={preset.desc} 
                              isChecked={preset.isChecked}
                              onDelete={() => handleDeletePreset(preset.id)}
                              onToggle={(checked: boolean) => handleTogglePreset(preset.id, checked)}
                              onChangeDesc={(newDesc: string) => handleChangePresetDesc(preset.id, newDesc)}
                            />
                          ))
                        )}
                      </div>
                    </div>
                  </Section>

                 {/* Basic Settings */}
                 <Section title="기본 설정">
                   <SettingRow label="알림 표시">
                     {/* label로 감싸 스위치를 누르면 켜고 꺼지게 한다 (예전엔 div라 눌러도 반응 없음). 목업이라 값은 저장하지 않는다 */}
                     <label className="relative inline-flex items-center cursor-pointer">
                        {/* 화면 낭독용 이름·스위치 역할과 키보드 포커스 표시를 붙인다 */}
                        <input type="checkbox" role="switch" aria-label="알림 표시" className="sr-only peer" defaultChecked />
                        <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-500"></div>
                      </label>
                   </SettingRow>
                   <SettingRow label="알림 레이아웃">
                     <div className="flex flex-wrap gap-3">
                       <LayoutOption icon={ImageIcon} label="IMG" active />
                       <LayoutOption icon={Type} label="TEXT" />
                       <LayoutOption icon={LayoutDashboard} label="TEXT" />
                     </div>
                   </SettingRow>
                   <SettingRow label="알림 효과">
                     <div className="flex flex-col sm:flex-row items-center gap-3 w-full max-w-md">
                       <select aria-label="등장 효과" className="w-full sm:flex-1 border rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600">
                         <option>Fade In</option>
                       </select>
                       <span className="text-slate-400 hidden sm:block">~</span>
                       <select aria-label="퇴장 효과" className="w-full sm:flex-1 border rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600">
                         <option>Fade Out</option>
                       </select>
                     </div>
                   </SettingRow>
                    <SettingRow label="텍스트 애니메이션">
                     <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full max-w-md">
                       <select aria-label="텍스트 애니메이션" className="w-full sm:flex-1 border rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600">
                         <option>Pulse</option>
                       </select>
                       <button className="w-full sm:w-auto px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap">텍스트 효과 미리보기</button>
                     </div>
                   </SettingRow>
                   <SettingRow label="알림 이미지">
                     <div className="flex items-center gap-3">
                       <div className="w-16 h-16 sm:w-20 sm:h-20 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center relative group overflow-hidden shrink-0">
                          <img src="https://picsum.photos/seed/guitar/100/100" alt="알림 이미지" className="w-8 h-8 sm:w-10 sm:h-10 object-contain" />
                          {/* 아이콘만 있는 버튼 → 이름을 붙이고, 키보드 포커스 때도 보이게 한다 */}
                          <button aria-label="이미지 삭제" className="absolute top-1 right-1 bg-slate-900/80 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"><X size={12}/></button>
                       </div>
                       <button aria-label="이미지 추가" className="w-16 h-16 sm:w-20 sm:h-20 border border-dashed border-slate-300 dark:border-slate-600 rounded-lg flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0">
                         <Plus size={24} className="text-slate-400" />
                       </button>
                     </div>
                   </SettingRow>
                   <SettingRow label="알림 효과음">
                     <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full max-w-md">
                       <div className="w-full sm:flex-1 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-500 bg-slate-50 dark:bg-slate-800 flex items-center justify-between">
                         <span className="truncate">sound_effect_01.mp3</span>
                         <button aria-label="효과음 삭제" className="text-slate-400 hover:text-slate-600 shrink-0 ml-2"><X size={14}/></button>
                       </div>
                       <div className="flex items-center gap-2">
                         <button aria-label="효과음 재생" className="p-2.5 bg-slate-800 text-white rounded-lg hover:bg-slate-700"><Play size={16} fill="currentColor"/></button>
                         <button aria-label="효과음 추가" className="p-2.5 border border-slate-300 dark:border-slate-600 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"><Plus size={16}/></button>
                       </div>
                     </div>
                   </SettingRow>
                 </Section>
               </div>

               {/* Toggle Divider */}
               <div className="hidden lg:block relative w-0 z-10">
                 <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-px bg-slate-200 dark:bg-slate-800"></div>
                 <div className="sticky top-1/2 -mt-8 h-0">
                   <button 
                     onClick={() => setIsPreviewOpen(!isPreviewOpen)}
                     className="absolute left-1/2 -translate-x-1/2 w-6 h-16 bg-white dark:bg-[#181a20] border border-slate-200 dark:border-slate-800 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/50 shadow-sm transition-colors"
                     title={isPreviewOpen ? "미리보기 닫기" : "미리보기 열기"}
                   >
                     {isPreviewOpen ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
                   </button>
                 </div>
               </div>

               {/* Preview */}
               {/* 닫기 버튼은 lg 이상에만 있으므로, 닫힘은 lg 이상에서만 숨긴다(lg:hidden).
                   예전엔 lg에서 닫고 창을 줄이면 미리보기를 다시 열 방법이 없었다. lg 미만에서는 열림과 같은 모양이다. */}
               <div className={`${isPreviewOpen ? 'w-full lg:w-[320px] xl:w-[400px] shrink-0 block lg:pl-8' : 'w-full shrink-0 block lg:hidden'} space-y-4 transition-all duration-300`}>
                 <div className="sticky top-6">
                   <div className="bg-white dark:bg-[#181a20] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                     <div className="flex items-center gap-2 p-3 bg-[#1a1d24] text-white">
                       <div className="w-2 h-2 rounded-full bg-emerald-400 ml-1"></div>
                       <span className="text-xs font-bold">미리보기</span>
                     </div>
                     
                     <div className="bg-black aspect-video relative flex flex-col items-center justify-center border-b border-slate-200 dark:border-slate-800">
                       <div className="text-center w-full px-8">
                         <div className="mb-2 animate-bounce flex justify-center">
                           <img src="https://picsum.photos/seed/character/120/120" alt="미리보기 캐릭터" className="w-24 h-24 object-contain drop-shadow-2xl rounded-full" />
                         </div>
                         <div className="text-white font-black text-lg mb-1 leading-tight drop-shadow-lg" style={{ textShadow: '2px 2px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000' }}>
                           <span className="text-[#00e5ff]">투네이션</span>님이 <span className="text-white">1,000원</span>을 후원<br/>하셨습니다!
                         </div>
                       </div>
                     </div>
                     
                     <div className="p-4 space-y-2">
                       <div className="flex gap-2">
                         <div className="relative w-1/2">
                           <select aria-label="미리보기 후원 종류" className="w-full appearance-none bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg pl-3 pr-8 py-2 text-sm font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500">
                             <option>텍스트 후원</option>
                           </select>
                           <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                         </div>
                         <div className="relative w-1/2">
                           <input aria-label="미리보기 후원 금액" type="text" className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg pl-3 pr-10 py-2 text-sm font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-right" />
                           <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-500">캐시</span>
                         </div>
                       </div>
                       
                       <input aria-label="미리보기 메시지" type="text" defaultValue="테스트 입니다." className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                       
                       {/* [서버 연결] 실서버: POST /widgets/alertbox/test (테스트 알림 발송) — 지금은 눌러도 아무 동작이 없다. */}
                       <button className="w-full py-2.5 bg-[#3b82f6] hover:bg-blue-600 text-white font-bold rounded-lg transition-colors mt-1">
                         후원 테스트
                       </button>
                     </div>
                   </div>
                 </div>
               </div>
             </div>
          </div>
          )}
        </div>
        )}
      </main>
      {/* Group Management Modal */}
      {isGroupModalOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          onClick={() => setIsGroupModalOpen(false)}
        >
          <div 
            role="dialog" aria-modal="true" aria-label="프리셋 그룹 관리" // 화면 낭독기에 창 이름을 알린다
            className="bg-white dark:bg-slate-800 rounded-xl w-full max-w-[480px] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 sm:p-6 border-b border-slate-100 dark:border-slate-700">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">프리셋 그룹 관리</h2>
              <button onClick={() => setIsGroupModalOpen(false)} aria-label="닫기" className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-3">
              <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-2">
                {groups.map(group => (
                  <div key={group.id} className="flex items-center justify-between p-3 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 group/item">
                    <div className="flex items-center gap-3 flex-1">
                      <Menu size={16} className="text-slate-400 cursor-grab shrink-0" />
                      {isEditingGroupName && editingGroupId === group.id ? (
                        <input aria-label="그룹 이름"
                          type="text"
                          value={editingGroupName}
                          onChange={(e) => setEditingGroupName(e.target.value)}
                          // 한글 조합 중 Enter는 조합 확정용이라 무시한다 (조합 중 저장하면 마지막 글자가 빠지거나 두 번 처리됨)
                          onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && handleSaveGroupName()}
                          className="w-full bg-transparent text-sm text-slate-700 dark:text-slate-200 focus:outline-none border-b border-blue-500"
                          autoFocus
                          onBlur={handleSaveGroupName}
                        />
                      ) : (
                        <span className="text-sm font-bold text-slate-700 dark:text-slate-200 truncate">{group.name}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0 ml-4">
                      <button 
                        onClick={() => {
                          setEditingGroupId(group.id);
                          setEditingGroupName(group.name);
                          setIsEditingGroupName(true);
                        }}
                        className="p-1.5 text-slate-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-md transition-colors"
                        aria-label="그룹 이름 수정"
                      >
                        <Pencil size={14} />
                      </button>
                      <button 
                        onClick={() => handleDeleteGroup(group.id)}
                        className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md transition-colors"
                        aria-label="그룹 삭제"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              
              <button 
                onClick={handleAddGroup}
                className="w-full py-3 mt-4 bg-slate-500 hover:bg-slate-600 text-white rounded-lg text-sm font-bold transition-colors"
              >
                + 새 그룹 추가
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
