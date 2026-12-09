/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// 전체 화면 위젯 스튜디오(/) — 통합 알림창과 위젯들을 PC(1920x1080)·모바일(1080x1920) 캔버스에 배치하고 설정하는 화면.
// 저장된 위젯 배치·기본 프리셋·위젯 주소 같은 서버 데이터는 studioApi(src/api/studio.ts)에서 받는다.
// 알림 종류·위젯 메뉴처럼 아이콘이 들어간 목록은 화면 설정값이라 이 파일에 둔다.
// 저장·URL 복사·프리셋 편집은 지금 화면 상태만 바꾼다 → `[서버 연결]` 주석 참고.

import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Layout, Layers, Plus, Settings, Play, Save, Monitor, Smartphone,
  Type, Image as ImageIcon, Volume2, ChevronDown, 
  ChevronRight, ChevronLeft, Trash2, Copy, Eye, EyeOff, MousePointer2,
  AlignLeft, AlignCenter, AlignRight,
  Video, Mic, Gift, Target, ListTodo, HelpCircle, Music, Palette,
  Box, Gamepad2, GripVertical, BellRing, LayoutGrid, MessageSquare, QrCode, PiggyBank, Bell, Coins, Trophy, Users, Star, Package, Edit2,
  Heart, Zap, Gem, DollarSign, UserPlus, Sun, Moon, Menu, Check
} from 'lucide-react';
import { LogoMark } from './Logo';
import { useDarkMode } from './theme';
import { studioApi } from './api/studio';
import type { WidgetLayout, Widget } from './api/studio';

// --- 화면 설정값 (아이콘이 들어간 메뉴 목록) ---
const DONATION_ALERTS = [
  { id: 'text-alert', name: '텍스트 후원 알림', icon: Type, desc: '텍스트로 후원 메시지를 받으며 도네이터와 소통할 수 있습니다.' },
  { id: 'game-alert', name: '게임 후원', icon: Gamepad2, desc: '도네이터가 직접 크리에이터에게 게임 아이템을 선물 할 수 있습니다.' },
  { id: 'signature-alert', name: '시그니처 후원 알림', icon: Star, desc: '지정된 시그니처 리액션을 선택해서 후원할 수 있습니다.' },
  { id: 'voice-alert', name: '음성 후원 알림', icon: Mic, desc: '녹음한 음성 또는 파일등록을 통하여 후원 메시지를 받을 수 있습니다.' },
  { id: 'video-alert', name: '영상 후원 알림', icon: Video, desc: '후원과 함께 공유한 영상을 받아 볼 수 있습니다.' },
  { id: 'roulette-alert', name: '룰렛 후원 알림', icon: Target, desc: '여러가지 항목을 설정하여 룰렛을 돌릴 수 있습니다.' },
  { id: 'wishlist-alert', name: '위시리스트 알림', icon: Gift, desc: '원하는 것들을 방송을 통해 도네이터들에게 알려주세요.' },
  { id: 'vote-alert', name: '투표 알림', icon: HelpCircle, desc: '도네이터들의 의견을 투표를 통해 들을 수 있습니다.' },
  { id: 'quest-alert', name: '퀘스트 알림', icon: ListTodo, desc: '도네이터들의 요구를 퀘스트를 통해 듣고 수행해 나갈 수 있습니다.' },
  { id: 'drawing-alert', name: '그림 후원 알림', icon: Palette, desc: '도네이터가 직접 그린 그림을 통해 소통할 수 있습니다.' },
  { id: 'gift-alert', name: '기프트 후원 알림', icon: Package, desc: '도네이터가 선물을 보내면 선물 사진과 함께 알림을 확인할 수 있습니다.' },
  { id: 'luckybox-alert', name: '럭키박스 알림', icon: Box, desc: '도네이터들이 보내준 럭키박스를 통해 함께 즐기며 소통할 수 있습니다.' },
  { id: 'play-alert', name: '플레이 후원 알림', icon: Gamepad2, desc: '퀴즈와 같은 재미있고 다양한 방법으로 도네이터와 소통할 수 있습니다.' },
];

const YOUTUBE_ALERTS = [
  { id: 'yt-superchat', name: '슈퍼챗 알림', icon: MessageSquare, desc: '슈퍼챗으로 받은 후원을 알려줍니다.' },
  { id: 'yt-sponsor', name: '스폰서 알림', icon: DollarSign, desc: '새로운 스폰서를 알려줍니다.' },
];

const CHZZK_ALERTS = [
  { id: 'chzzk-sub', name: '치지직 구독 알림', icon: Zap, desc: '새로운 구독자를 알려줍니다' },
  { id: 'chzzk-cheese', name: '치즈 알림', icon: Coins, desc: '치즈로 받은 후원을 알림으로 받을 수 있습니다.' },
];

const TWITCH_ALERTS = [
  { id: 'twitch-sub', name: '구독 알림', icon: Star, desc: '새로운 구독자를 알려줍니다' },
  { id: 'twitch-follow', name: '팔로우 알림', icon: Heart, desc: '새로운 팔로워를 알려줍니다.' },
  { id: 'twitch-bit', name: '비트 알림', icon: Gem, desc: '비트로 받은 후원을 알림으로 받을 수 있습니다.' },
  { id: 'twitch-sub-gift', name: '구독선물 알림', icon: Gift, desc: '구독 선물을 알려 줍니다.' },
  { id: 'twitch-sub-gift-cnt', name: '구독선물개수 알림', icon: Gift, desc: '구독 선물 받은 개수를 알려줍니다.' },
  { id: 'twitch-raid', name: '레이드 알림', icon: UserPlus, desc: '레이드 알림을 받을 수 있습니다.' },
];

const ALERTS_DATA = {
  donation: DONATION_ALERTS,
  youtube: YOUTUBE_ALERTS,
  chzzk: CHZZK_ALERTS,
  twitch: TWITCH_ALERTS
};

const WIDGETS_MENU = [
  { id: 'chat', name: '채팅창', icon: MessageSquare },
  { id: 'qr', name: '후원 QR코드', icon: QrCode },
  { id: 'goal', name: '후원목표', icon: Target },
  { id: 'accumulated', name: '후원누적금액', icon: PiggyBank },
  { id: 'recent', name: '최근알림', icon: AlignLeft },
  { id: 'event', name: '이벤트', icon: Bell },
  { id: 'mini', name: '미니후원', icon: Coins },
  { id: 'ranking', name: '후원랭킹', icon: Trophy },
  { id: 'sound', name: '커스텀 사운드', icon: Volume2 },
  { id: 'wishlist-widget', name: '위시리스트', icon: Gift },
  { id: 'vote-widget', name: '투표', icon: HelpCircle },
  { id: 'quest-widget', name: '퀘스트', icon: ListTodo },
  { id: 'drawing-widget', name: '그림후원', icon: Palette },
  { id: 'luckybox-widget', name: '럭키박스', icon: Box },
  { id: 'play-widget', name: '플레이', icon: Gamepad2 },
  { id: 'gacha', name: '뽑기 후원', icon: Package },
  { id: 'wallpaper', name: '벽지', icon: ImageIcon },
  { id: 'crew', name: '크루 후원', icon: Users },
];

// 서버 데이터: 기본 프리셋과 저장된 위젯 배치. 모듈을 불러올 때 한 번만 받아 둔다 (예전 모듈 상수와 같은 시점·같은 값).
const DEFAULT_TEXT_PRESET = studioApi.defaultTextPreset();
const INITIAL_WIDGETS: Widget[] = studioApi.initialWidgets(WIDGETS_MENU);
const WIDGET_URLS = studioApi.widgetUrls();

// --- Components ---

const Accordion = ({ title, children, defaultOpen = true }: { title: string, children: React.ReactNode, defaultOpen?: boolean }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  return (
    <div className="border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-[#22252d] overflow-hidden shadow-sm">
      <button 
        className={`w-full flex items-center justify-between p-3 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors hover:bg-slate-100 dark:hover:bg-slate-700/50 ${isOpen ? 'bg-slate-50 dark:bg-[#2a2d36] border-b border-slate-200 dark:border-slate-700' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
      >
        {title}
        {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
      </button>
      {isOpen && <div className="p-4 space-y-4">{children}</div>}
    </div>
  );
};

// 라벨과 입력칸을 이어 주는 id. FormGroup이 만들어 내려 주고, 안쪽의 Input·Select가 받아 자기 id로 쓴다.
// 라벨에 htmlFor가 없어서 화면 낭독기가 입력칸 이름을 읽지 못했다 (보이는 모양은 그대로).
const FieldIdContext = React.createContext<string | undefined>(undefined);

const FormGroup = ({ label, children }: { label: string, children: React.ReactNode }) => {
  const id = React.useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">{label}</label>
      <FieldIdContext.Provider value={id}>{children}</FieldIdContext.Provider>
    </div>
  );
};

const Input = ({ value, onChange, onBlur, type = "text", className = "" }: any) => (
  <input 
    id={React.useContext(FieldIdContext)}
    type={type} 
    value={value} 
    onChange={onChange}
    onBlur={onBlur}
    className={`w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-sm text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all shadow-sm ${className}`}
  />
);

const Select = ({ value, onChange, options }: any) => (
  <select 
    id={React.useContext(FieldIdContext)}
    value={value} 
    onChange={onChange}
    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-sm text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 appearance-none shadow-sm transition-all"
  >
    {options.map((opt: any) => {
      const isObj = typeof opt === 'object';
      const val = isObj ? opt.value : opt;
      const label = isObj ? opt.label : opt;
      return <option key={val} value={val}>{label}</option>;
    })}
  </select>
);



export default function StudioPage() {
  const navigate = useNavigate();
  // 다크모드: 모든 화면이 같이 쓰는 테마 저장값을 따른다 (src/theme.ts — 저장값이 없으면 OS 설정).
  // 여기서 바꾸면 대시보드·크리에이터·시청 화면도 같이 바뀐다.
  const [isDarkMode, setDarkMode] = useDarkMode();
  const setIsDarkMode = (v: boolean) => setDarkMode(v);

  const [mobileMenuView, setMobileMenuView] = useState<'closed' | 'left' | 'right'>('closed');
  const [canvasMode, setCanvasMode] = useState<'pc' | 'mobile'>('pc');
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  // 화면을 떠날 때 남은 '복사됨' 타이머를 지운다 (언마운트 뒤 setState 방지).
  useEffect(() => () => {
    if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
  }, []);

  const canvasWidth = canvasMode === 'pc' ? 1920 : 1080;
  const canvasHeight = canvasMode === 'pc' ? 1080 : 1920;


  // 효과음 볼륨 슬라이더 값 — 옆의 % 표시가 슬라이더를 따라가도록 상태로 둔다 (목업이라 저장하지 않음).
  const [soundVolume, setSoundVolume] = useState(50);

  const [widgets, setWidgets] = useState<Widget[]>(INITIAL_WIDGETS);
  const [selectedId, setSelectedId] = useState<string | null>('w-1');
  const [leftTab, setLeftTab] = useState<'alerts' | 'widgets' | 'layers'>('alerts');
  const [alertCategory, setAlertCategory] = useState<'donation' | 'youtube' | 'chzzk' | 'twitch'>('donation');
  const [draggedWidgetId, setDraggedWidgetId] = useState<string | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const selectedWidget = widgets.find(w => w.id === selectedId);

  // [서버 연결] 실서버: PUT /studio/widgets (위젯 배치·알림 프리셋 전체 저장) — 지금은 알림창만 띄우고 아무것도 저장하지 않는다.
  const saveCurrentPreset = () => {
    alert('저장되었습니다.');
  };

  const handleAlertClick = (alertId: string) => {
    let alertWidget = widgets.find(w => w.type === 'integrated-alert');
    if (alertWidget) {
      updateSettings(alertWidget.id, { activeAlertTab: alertId });
      setSelectedId(alertWidget.id);
      setMobileMenuView('right');
    }
  };

  const handleWidgetClick = (widgetItem: any) => {
    const existing = widgets.find(w => w.type === widgetItem.id);
    if (existing) {
      setSelectedId(existing.id);
      setMobileMenuView('right');
    }
  };

  const updateWidgetLayout = (id: string, updates: Partial<WidgetLayout>) => {
    setWidgets(prev => prev.map(w => w.id === id ? { ...w, [canvasMode]: { ...w[canvasMode], ...updates } } : w));
  };

  const updateSettings = (id: string, settingUpdates: any) => {
    setWidgets(prev => prev.map(w => w.id === id ? { ...w, settings: { ...w.settings, ...settingUpdates } } : w));
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedWidgetId(id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  // 레이어 순서 바꾸기: 끌어온 위젯을 놓은 위젯의 자리로 옮긴다.
  // 배열을 뒤집었다 다시 뒤집지만 결과는 뒤집지 않고 옮긴 것과 같다 (레이어 목록은 widgets 순서 그대로 그린다).
  // 캔버스는 배열 뒤쪽 위젯일수록 zIndex가 커서 위에 그려진다.
  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    // 자기 자리에 놓아도 끌기 표시(반투명)가 남지 않게 먼저 초기화한다.
    if (!draggedWidgetId || draggedWidgetId === targetId) { setDraggedWidgetId(null); return; }

    setWidgets(prev => {
      const displayed = [...prev].reverse();
      const draggedIdx = displayed.findIndex(w => w.id === draggedWidgetId);
      const targetIdx = displayed.findIndex(w => w.id === targetId);
      
      if (draggedIdx === -1 || targetIdx === -1) return prev;
      
      const [draggedWidget] = displayed.splice(draggedIdx, 1);
      displayed.splice(targetIdx, 0, draggedWidget);
      
      return displayed.reverse();
    });
    setDraggedWidgetId(null);
  };

  // 캔버스 위 위젯 끌기(이동)와 모서리 손잡이(크기 조절). 화면에 보이는 크기와 실제 해상도(1920x1080 등)의
  // 비율(scaleX·scaleY)로 마우스 이동량을 캔버스 좌표로 바꾼다. 크기는 최소 20px.
  const handleMouseDown = (e: React.MouseEvent, id: string, handle?: string) => {
    e.stopPropagation();
    setSelectedId(id);
    
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    
    const scaleX = canvasWidth / rect.width;
    const scaleY = canvasHeight / rect.height;

    const startX = e.clientX;
    const startY = e.clientY;
    
    const widget = widgets.find(w => w.id === id);
    if (!widget) return;

    const initialX = widget[canvasMode].x;
    const initialY = widget[canvasMode].y;
    const initialWidth = widget[canvasMode].width;
    const initialHeight = widget[canvasMode].height;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = (moveEvent.clientX - startX) * scaleX;
      const deltaY = (moveEvent.clientY - startY) * scaleY;
      
      if (handle) {
        let newX = initialX;
        let newY = initialY;
        let newWidth = initialWidth;
        let newHeight = initialHeight;

        if (handle.includes('left')) {
          newX = Math.min(initialX + deltaX, initialX + initialWidth - 20);
          newWidth = Math.max(initialWidth - deltaX, 20);
        }
        if (handle.includes('right')) {
          newWidth = Math.max(initialWidth + deltaX, 20);
        }
        if (handle.includes('top')) {
          newY = Math.min(initialY + deltaY, initialY + initialHeight - 20);
          newHeight = Math.max(initialHeight - deltaY, 20);
        }
        if (handle.includes('bottom')) {
          newHeight = Math.max(initialHeight + deltaY, 20);
        }

        updateWidgetLayout(id, {
          x: Math.round(newX),
          y: Math.round(newY),
          width: Math.round(newWidth),
          height: Math.round(newHeight)
        });
      } else {
        updateWidgetLayout(id, {
          x: Math.round(initialX + deltaX),
          y: Math.round(initialY + deltaY)
        });
      }
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  // 통합 알림창에서 텍스트·시그니처 후원 탭만 프리셋 그룹(테마) + 금액 구간을 쓴다.
  // 그 외 탭·위젯은 settings 자체를 편집 대상으로 쓴다 (editingPreset이 selectedWidget.settings로 떨어짐).
  const isIntegratedAlert = selectedWidget?.type === 'integrated-alert';
  const activeAlertTab = isIntegratedAlert ? selectedWidget?.settings.activeAlertTab : null;
  const isPresetSupportedTab = isIntegratedAlert && (activeAlertTab === 'text-alert' || activeAlertTab === 'signature-alert');
  
  const alertSettingsKey = activeAlertTab === 'text-alert' ? 'textAlert' : 'signatureAlert';
  const currentAlertSettings = isPresetSupportedTab ? selectedWidget?.settings[alertSettingsKey] : null;
  const activeGroup = isPresetSupportedTab && currentAlertSettings ? currentAlertSettings.presetGroups?.find((g: any) => g.id === currentAlertSettings.activeGroupId) : null;
  const editingPreset = activeGroup ? activeGroup.presets.find((p: any) => p.id === currentAlertSettings.editingPresetId) : selectedWidget?.settings;

  const handleSettingChange = (updates: any) => {
    if (!selectedWidget) return;
    
    if (isPresetSupportedTab && currentAlertSettings) {
      const updatedGroups = currentAlertSettings.presetGroups.map((group: any) => {
        if (group.id === currentAlertSettings.activeGroupId) {
          return {
            ...group,
            presets: group.presets.map((preset: any) => 
              preset.id === currentAlertSettings.editingPresetId ? { ...preset, ...updates } : preset
            )
          };
        }
        return group;
      });
      updateSettings(selectedWidget.id, { 
        [alertSettingsKey]: {
          ...currentAlertSettings,
          presetGroups: updatedGroups 
        }
      });
    } else {
      updateSettings(selectedWidget.id, updates);
    }
  };

  // [서버 연결] 프리셋 그룹(테마) 추가·삭제·복사·이름 변경 — 실서버: POST·DELETE·PATCH /widgets/alertbox/preset-groups
  // (또는 '저장하기'에서 한꺼번에) — 지금은 화면 상태만 바꾼다. 새 id는 Date.now()로 만든다.
  const handleAddGroup = () => {
    if (!selectedWidget || !isPresetSupportedTab || !currentAlertSettings) return;
    const newGroupId = `g-${Date.now()}`;
    const newPresetId = `p-${Date.now()}`;
    const newGroup = {
      id: newGroupId,
      name: `새 프리셋 그룹 ${currentAlertSettings.presetGroups.length + 1}`,
      presets: [{ ...DEFAULT_TEXT_PRESET, id: newPresetId }]
    };
    updateSettings(selectedWidget.id, { 
      [alertSettingsKey]: {
        ...currentAlertSettings,
        presetGroups: [...currentAlertSettings.presetGroups, newGroup],
        activeGroupId: newGroupId,
        editingPresetId: newPresetId
      }
    });
  };

  const handleDeleteGroup = () => {
    // '최소 1개' 안내는 그룹이 하나뿐일 때만 띄우고, 편집 대상이 없을 때는 조용히 끝낸다.
    if (!selectedWidget || !isPresetSupportedTab || !currentAlertSettings) return;
    if (currentAlertSettings.presetGroups.length <= 1) {
      alert('최소 1개의 프리셋 그룹이 필요합니다.');
      return;
    }
    if (confirm('이 프리셋 그룹을 삭제하시겠습니까?')) {
      const updatedGroups = currentAlertSettings.presetGroups.filter((g: any) => g.id !== currentAlertSettings.activeGroupId);
      updateSettings(selectedWidget.id, { 
        [alertSettingsKey]: {
          ...currentAlertSettings,
          presetGroups: updatedGroups,
          activeGroupId: updatedGroups[0].id,
          editingPresetId: updatedGroups[0].presets[0].id
        }
      });
    }
  };

  const handleCopyGroup = () => {
    if (!selectedWidget || !isPresetSupportedTab || !currentAlertSettings || !activeGroup) return;
    const newGroupId = `g-${Date.now()}`;
    const newGroup = {
      ...activeGroup,
      id: newGroupId,
      name: `${activeGroup.name} (복사됨)`,
      presets: activeGroup.presets.map((p: any) => ({ ...p, id: `p-${Date.now()}-${Math.random().toString(36).substr(2, 9)}` }))
    };
    
    updateSettings(selectedWidget.id, { 
      [alertSettingsKey]: {
        ...currentAlertSettings,
        presetGroups: [...currentAlertSettings.presetGroups, newGroup],
        activeGroupId: newGroupId,
        editingPresetId: newGroup.presets[0].id
      }
    });
  };

  const handleEditGroupName = () => {
    if (!selectedWidget || !isPresetSupportedTab || !currentAlertSettings || !activeGroup) return;
    const newName = prompt('프리셋 그룹 이름을 입력하세요:', activeGroup.name);
    if (newName && newName.trim() !== '') {
      const updatedGroups = currentAlertSettings.presetGroups.map((group: any) => {
        if (group.id === currentAlertSettings.activeGroupId) {
          return { ...group, name: newName.trim() };
        }
        return group;
      });
      updateSettings(selectedWidget.id, { 
        [alertSettingsKey]: {
          ...currentAlertSettings,
          presetGroups: updatedGroups
        }
      });
    }
  };

  // [서버 연결] 금액 구간(프리셋) 추가·삭제 — 실서버: POST·DELETE /widgets/alertbox/presets (또는 '저장하기'에서 한꺼번에)
  // — 지금은 화면 상태만 바꾼다. 새 구간은 지금 편집 중인 구간을 복사해 최소 금액만 1,000 올린다.
  const handleAddPreset = () => {
    if (!selectedWidget || !isPresetSupportedTab || !activeGroup || !currentAlertSettings) return;
    const newPresetId = `p-${Date.now()}`;
    const newPreset = {
      ...editingPreset,
      id: newPresetId,
      minAmount: (editingPreset?.minAmount || 0) + 1000
    };
    
    const updatedGroups = currentAlertSettings.presetGroups.map((group: any) => {
      if (group.id === currentAlertSettings.activeGroupId) {
        return { ...group, presets: [...group.presets, newPreset] };
      }
      return group;
    });

    updateSettings(selectedWidget.id, { 
      [alertSettingsKey]: {
        ...currentAlertSettings,
        presetGroups: updatedGroups,
        editingPresetId: newPresetId
      }
    });
  };

  const handleDeletePreset = (presetId: string) => {
    // '최소 1개' 안내는 구간이 하나뿐일 때만 띄우고, 편집 대상이 없을 때는 조용히 끝낸다.
    if (!selectedWidget || !isPresetSupportedTab || !activeGroup || !currentAlertSettings) return;
    if (activeGroup.presets.length <= 1) {
      alert('최소 1개의 프리셋이 필요합니다.');
      return;
    }
    if (confirm('이 프리셋을 삭제하시겠습니까?')) {
      const updatedGroups = currentAlertSettings.presetGroups.map((group: any) => {
        if (group.id === currentAlertSettings.activeGroupId) {
          const filteredPresets = group.presets.filter((p: any) => p.id !== presetId);
          return { ...group, presets: filteredPresets };
        }
        return group;
      });

      const newEditingId = currentAlertSettings.editingPresetId === presetId 
        ? updatedGroups.find((g: any) => g.id === currentAlertSettings.activeGroupId).presets[0].id 
        : currentAlertSettings.editingPresetId;

      updateSettings(selectedWidget.id, { 
        [alertSettingsKey]: {
          ...currentAlertSettings,
          presetGroups: updatedGroups,
          editingPresetId: newEditingId
        }
      });
    }
  };

  // 캔버스 미리보기에 쓸 설정 (결정 2-1).
  // - 선택된 위젯이면 설정 패널에서 지금 편집 중인 금액 구간 → 패널에서 바꾼 값이 바로 캔버스에 보인다.
  // - 선택이 풀리면 지금 테마에서 가장 낮은 금액 구간 → 가장 흔히 뜨는(가장 작은 후원 금액의) 알림 모습.
  //   (예전에는 presets[0]이었는데, 구간을 추가·삭제하면 배열 첫 칸이 가장 낮은 구간이 아닐 수 있다.)
  const getWidgetPreviewSettings = (widget: Widget, isSelected: boolean) => {
    if (widget.type === 'integrated-alert') {
      const tab = widget.settings.activeAlertTab;
      if (tab === 'text-alert' || tab === 'signature-alert') {
        const settingsKey = tab === 'text-alert' ? 'textAlert' : 'signatureAlert';
        const currentSettings = widget.settings[settingsKey];
        if (!currentSettings) return widget.settings;
        
        const group = currentSettings.presetGroups?.find((g: any) => g.id === currentSettings.activeGroupId);
        if (isSelected) {
          return group?.presets.find((p: any) => p.id === currentSettings.editingPresetId) || widget.settings;
        } else {
          const lowest = group ? [...group.presets].sort((a: any, b: any) => a.minAmount - b.minAmount)[0] : null;
          return lowest || widget.settings;
        }
      }
    }
    return widget.settings;
  };

  // 캔버스에 텍스트 후원 알림 미리보기를 그릴지: 통합 알림창 위젯이고, 고른 알림 탭이 '텍스트 후원 알림'일 때만.
  // 시그니처 후원 탭도 금액 구간 프리셋을 쓰지만 실제 화면은 시그니처 이미지 중심이라 디자인이 정해질 때까지 자리 표시로 둔다.
  const showsTextAlertPreview = (widget: Widget) =>
    widget.type === 'integrated-alert' && widget.settings.activeAlertTab === 'text-alert';

  // 메시지 템플릿의 {닉네임}·{금액}을 예시 값으로 바꿔 그린다. 두 값은 '강조 컬러 (닉네임/금액)'로 칠한다.
  // 예시 금액은 그 구간의 최소 후원 캐시(그 금액부터 이 구간의 알림이 뜬다). 템플릿 값이 없으면 기본 템플릿을 쓴다.
  const renderAlertTemplate = (preset: any) => {
    const template: string = preset.template ?? DEFAULT_TEXT_PRESET.template;
    const amount = (preset.minAmount || 0).toLocaleString();
    return template.split(/(\{닉네임\}|\{금액\})/).map((part, i) => {
      if (part === '{닉네임}') return <span key={i} style={{ color: preset.highlightColor || '#18C9FF' }}>도네이터</span>;
      if (part === '{금액}') return <span key={i} style={{ color: preset.highlightColor || '#18C9FF' }}>{amount}</span>;
      return <React.Fragment key={i}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="flex flex-col h-screen bg-gray-100 dark:bg-[#0f1115] text-slate-800 dark:text-slate-200 font-sans overflow-hidden">
      {/* Top Navigation Bar */}
      <header className="h-14 bg-white dark:bg-[#181a20] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-2 sm:px-4 shrink-0 z-20">
        <div className="flex items-center gap-2 sm:gap-4">
          <button 
            className="md:hidden p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            onClick={() => setMobileMenuView(mobileMenuView === 'closed' ? (selectedId ? 'right' : 'left') : 'closed')}
            aria-label="메뉴" // 아이콘만 있는 버튼이라 화면 낭독용 이름을 붙인다
          >
            <Menu size={20} />
          </button>
          <button 
            onClick={() => navigate('/dashboard')}
            aria-label="대시보드로 이동" // 로고 그림만 있는 버튼
            className="hidden sm:flex items-center justify-center w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors"
          >
            <LogoMark className="w-7 h-auto" />
          </button>
          <div className="flex items-center gap-2 text-blue-500 font-bold text-base sm:text-lg tracking-tight">
            <Monitor size={18} className="sm:w-5 sm:h-5" />
            <span className="hidden sm:inline">Toonation Studio</span>
            <span className="sm:hidden">Studio</span>
          </div>
          <div className="h-4 w-px bg-slate-700 mx-1 sm:mx-2 hidden sm:block"></div>
          <div className="items-center gap-2 hidden sm:flex">
            <span className="text-sm font-medium text-slate-600 dark:text-slate-300">통합 전체화면 위젯</span>
            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-300 dark:border-slate-700">{canvasWidth}x{canvasHeight}</span>
          </div>
        </div>
        
        <div className="flex items-center gap-1 sm:gap-3">
          <button
            onClick={() => window.open('/desktop/broadcast', 'broadcastDesktop', 'width=1280,height=720')}
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-slate-400 dark:hover:border-slate-500 transition-colors"
          >
            <Video size={16} />
            <span>방송용 데스크탑</span>
          </button>
          <button
            onClick={() => window.open('/desktop/watch', 'watchDesktop', 'width=1280,height=720')}
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-slate-400 dark:hover:border-slate-500 transition-colors"
          >
            <Monitor size={16} />
            <span>시청용 데스크탑</span>
          </button>
          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="p-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 rounded-full transition-colors hover:bg-slate-200 dark:hover:bg-slate-800"
            title={isDarkMode ? "라이트 모드로 전환" : "다크 모드로 전환"}
          >
            {isDarkMode ? <Sun size={18} className="sm:w-5 sm:h-5" /> : <Moon size={18} className="sm:w-5 sm:h-5" />}
          </button>
          <button className="hidden sm:flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 rounded transition-colors">
            <Play size={16} />
            <span>시뮬레이션</span>
          </button>
          <button onClick={saveCurrentPreset} className="flex items-center gap-1 sm:gap-2 px-2 sm:px-4 py-1.5 text-xs sm:text-sm font-medium text-white bg-blue-600 hover:bg-blue-500 rounded transition-colors shadow-lg shadow-blue-900/20">
            <Save size={14} className="sm:w-4 sm:h-4" />
            <span className="hidden sm:inline">저장하기</span>
            <span className="sm:hidden">저장</span>
          </button>
          <div className="relative group hidden sm:block">
            <button className="flex items-center gap-2 px-4 py-1.5 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded transition-colors shadow-lg shadow-emerald-900/20">
              <span>URL 복사</span>
            </button>
            {/* Dropdown — 마우스 올림 또는 키보드 포커스(:focus-visible)로 열린다 */}
            <div className="absolute right-0 top-full mt-2 w-80 bg-white dark:bg-[#181a20] rounded-xl border border-slate-200 dark:border-slate-800 shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible group-has-[:focus-visible]:opacity-100 group-has-[:focus-visible]:visible transition-all duration-200 z-50 p-2 space-y-2">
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
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex flex-1 overflow-hidden relative">
        
        {/* Mobile Overlays */}
        {mobileMenuView !== 'closed' && (
          <div 
            className="fixed inset-0 bg-black/50 z-30 md:hidden"
            onClick={() => setMobileMenuView('closed')}
          />
        )}

        {/* Left Sidebar - Tools & Layers */}
        <aside className={`absolute md:relative inset-y-0 left-0 transform ${mobileMenuView === 'left' ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 transition duration-200 ease-in-out w-[280px] md:w-64 bg-white dark:bg-[#181a20] border-r border-slate-200 dark:border-slate-800 flex flex-col shrink-0 z-40 md:z-10`}>
          <div className="flex border-b border-slate-200 dark:border-slate-800">
            <button 
              className={`flex-1 py-3 text-xs font-bold transition-colors flex flex-col items-center gap-1 ${leftTab === 'alerts' ? 'text-blue-500 dark:text-blue-400 border-b-2 border-blue-500 dark:border-blue-400' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
              onClick={() => setLeftTab('alerts')}
            >
              <BellRing size={16} />
              통합 알림창
            </button>
            <button 
              className={`flex-1 py-3 text-xs font-bold transition-colors flex flex-col items-center gap-1 ${leftTab === 'widgets' ? 'text-blue-500 dark:text-blue-400 border-b-2 border-blue-500 dark:border-blue-400' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
              onClick={() => setLeftTab('widgets')}
            >
              <LayoutGrid size={16} />
              위젯
            </button>
            <button 
              className={`flex-1 py-3 text-xs font-bold transition-colors flex flex-col items-center gap-1 ${leftTab === 'layers' ? 'text-blue-500 dark:text-blue-400 border-b-2 border-blue-500 dark:border-blue-400' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
              onClick={() => setLeftTab('layers')}
            >
              <Layers size={16} />
              레이어
            </button>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar p-3">
            {leftTab === 'alerts' && (
              <div className="space-y-2">
                {/* Category Tabs */}
                <div className="flex p-1 bg-slate-200 dark:bg-[#22252d] rounded-lg mb-3 gap-1 overflow-x-auto custom-scrollbar">
                  {[
                    { id: 'donation', label: '후원' },
                    { id: 'youtube', label: '유튜브' },
                    { id: 'chzzk', label: '치지직' },
                    { id: 'twitch', label: '트위치' }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setAlertCategory(tab.id as any)}
                      className={`flex-1 px-2 py-1.5 text-[11px] font-medium rounded-md whitespace-nowrap transition-colors ${
                        alertCategory === tab.id 
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' 
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {ALERTS_DATA[alertCategory].map(alert => (
                  <button
                    key={alert.id}
                    className={`w-full flex items-center gap-3 p-3 rounded-lg border transition-all text-left group shadow-sm ${
                      activeAlertTab === alert.id 
                        ? 'bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/50' 
                        : 'bg-white dark:bg-[#22252d] border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-[#2a2d36] hover:border-slate-300 dark:hover:border-slate-500'
                    }`}
                    onClick={() => handleAlertClick(alert.id)}
                  >
                    <div className={`p-2 rounded-md transition-colors shrink-0 ${
                      activeAlertTab === alert.id 
                        ? 'bg-blue-500 text-white' 
                        : 'bg-slate-100 dark:bg-slate-800 text-blue-500 dark:text-blue-400 group-hover:bg-blue-500/20 group-hover:text-blue-300'
                    }`}>
                      <alert.icon size={18} />
                    </div>
                    <div className="overflow-hidden">
                      <div className={`text-sm font-medium truncate ${
                        activeAlertTab === alert.id ? 'text-blue-600 dark:text-blue-400' : 'text-slate-800 dark:text-slate-200'
                      }`}>{alert.name}</div>
                      <div className="text-[10px] text-slate-500 truncate">{alert.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
            {leftTab === 'widgets' && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  {WIDGETS_MENU.map(widget => {
                    const isSelected = selectedWidget?.type === widget.id;
                    return (
                      <button
                        key={widget.id}
                        className={`flex flex-col items-center justify-center gap-2 p-3 rounded-lg border transition-all group shadow-sm ${
                          isSelected 
                            ? 'bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/50' 
                            : 'bg-white dark:bg-[#22252d] border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-[#2a2d36] hover:border-slate-300 dark:hover:border-slate-500'
                        }`}
                        onClick={() => handleWidgetClick(widget)}
                      >
                        <widget.icon 
                          size={20} 
                          className={`transition-colors ${
                            isSelected ? 'text-blue-500 dark:text-blue-400' : 'text-slate-400 group-hover:text-blue-500 dark:group-hover:text-blue-400'
                          }`} 
                        />
                        <span className={`text-xs font-medium text-center ${
                          isSelected ? 'text-blue-500 dark:text-blue-400' : 'text-slate-600 dark:text-slate-300'
                        }`}>
                          {widget.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {leftTab === 'layers' && (
              <div className="space-y-1">
                {/* Render layers in widget order (통합 알림창 first/top, then 채팅창, ...) */}
                {widgets.map((widget) => (
                  <div 
                    key={widget.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, widget.id)}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, widget.id)}
                    onDragEnd={() => setDraggedWidgetId(null)} // 목록 밖에 놓거나 취소해도 반투명 표시를 지운다
                    className={`flex items-center justify-between p-2 rounded-lg border cursor-pointer transition-colors shadow-sm ${selectedId === widget.id ? 'bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/50 text-blue-600 dark:text-blue-400' : 'bg-white dark:bg-[#22252d] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-500 hover:bg-slate-50 dark:hover:bg-[#2a2d36]'} ${draggedWidgetId === widget.id ? 'opacity-50' : ''}`}
                    onClick={() => { setSelectedId(widget.id); setMobileMenuView('right'); }}
                  >
                    <div className="flex items-center gap-2 overflow-hidden">
                      <div className="cursor-grab active:cursor-grabbing text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300">
                        <GripVertical size={14} />
                      </div>
                      <Layout size={14} className="shrink-0 opacity-70" />
                      <span className="text-sm truncate">{widget.name}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button 
                        className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                        onClick={(e) => { e.stopPropagation(); updateWidgetLayout(widget.id, { visible: !widget[canvasMode].visible }); }}
                        aria-label={widget[canvasMode].visible ? '숨기기' : '보이기'} // 아이콘(눈)만 있는 버튼
                      >
                        {widget[canvasMode].visible ? <Eye size={14} /> : <EyeOff size={14} />}
                      </button>
                    </div>
                  </div>
                ))}
                {widgets.length === 0 && (
                  <div className="text-center py-8 text-sm text-slate-500">
                    추가된 위젯이 없습니다.
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>

        {/* Middle Sidebar - Properties */}
        <aside className={`absolute md:relative inset-y-0 left-0 transform ${mobileMenuView === 'right' ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 transition duration-200 ease-in-out w-[280px] md:w-80 bg-white dark:bg-[#181a20] border-r md:border-l md:border-r-0 border-slate-200 dark:border-slate-800 flex flex-col shrink-0 z-40 md:z-10`}>
          <div className="flex-1 overflow-y-auto custom-scrollbar">
          {/* Mobile Back Button */}
          <div className="md:hidden p-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 bg-slate-50 dark:bg-slate-800/50">
            <button onClick={() => setMobileMenuView('left')} aria-label="목록으로 돌아가기" className="p-1 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
              <ChevronLeft size={20} />
            </button>
            <span className="text-sm font-bold text-slate-700 dark:text-slate-200">목록으로 돌아가기</span>
          </div>
          {selectedWidget ? (
            <div className="pb-6">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-100 dark:bg-slate-800/20 mb-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-500/10 dark:bg-blue-500/20 rounded text-blue-500 dark:text-blue-400">
                    <Settings size={20} />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">{selectedWidget.name}</h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">ID: {selectedWidget.id}</p>
                  </div>
                </div>
                {selectedWidget.type === 'integrated-alert' && (
                  <label className="relative inline-flex items-center cursor-pointer shrink-0" title={`위젯 사용하기 (${canvasMode === 'pc' ? 'PC' : '모바일'})`}>
                    {/* 화면 낭독용 이름·스위치 역할과 키보드 포커스 표시(peer-focus-visible)를 붙인다 */}
                    <input type="checkbox" role="switch" aria-label={`위젯 사용하기 (${canvasMode === 'pc' ? 'PC' : '모바일'})`} className="sr-only peer" checked={selectedWidget[canvasMode].visible} onChange={() => updateWidgetLayout(selectedWidget.id, { visible: !selectedWidget[canvasMode].visible })} />
                    <div className="w-9 h-5 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-500"></div>
                  </label>
                )}
              </div>

              {selectedWidget.type !== 'integrated-alert' && (
                <div className="px-3 mb-4">
                  <div className="flex items-center justify-between p-3 bg-white dark:bg-[#22252d] border border-slate-200 dark:border-slate-700 rounded-lg shadow-sm">
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200">위젯 사용하기 ({canvasMode === 'pc' ? 'PC' : '모바일'})</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      {/* 화면 낭독용 이름·스위치 역할과 키보드 포커스 표시(peer-focus-visible)를 붙인다 */}
                      <input type="checkbox" role="switch" aria-label={`위젯 사용하기 (${canvasMode === 'pc' ? 'PC' : '모바일'})`} className="sr-only peer" checked={selectedWidget[canvasMode].visible} onChange={() => updateWidgetLayout(selectedWidget.id, { visible: !selectedWidget[canvasMode].visible })} />
                      <div className="w-9 h-5 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-500"></div>
                    </label>
                  </div>
                </div>
              )}

              <div className="px-3 space-y-3">
                <Accordion title="위치 및 크기 (Transform)" defaultOpen={false}>
                  <div className="grid grid-cols-2 gap-3">
                    <FormGroup label="X 위치">
                      <Input type="number" value={selectedWidget[canvasMode].x} onChange={(e: any) => updateWidgetLayout(selectedWidget.id, { x: Number(e.target.value) })} />
                    </FormGroup>
                    <FormGroup label="Y 위치">
                      <Input type="number" value={selectedWidget[canvasMode].y} onChange={(e: any) => updateWidgetLayout(selectedWidget.id, { y: Number(e.target.value) })} />
                    </FormGroup>
                    {/* 너비·높이: 지우고 다시 칠 수 있게 입력 중에는 그대로 받고(지운 동안은 0 대신 빈칸으로 보여 '0300'이 되지 않게), 입력을 마치면(blur) 끌어서 줄일 때와 같은 최소 20px로 맞춘다 (빈칸·0으로 위젯이 사라진 채 남던 문제) */}
                    <FormGroup label="너비 (Width)">
                      <Input type="number" value={selectedWidget[canvasMode].width || ''} onChange={(e: any) => updateWidgetLayout(selectedWidget.id, { width: Number(e.target.value) })} onBlur={() => updateWidgetLayout(selectedWidget.id, { width: Math.max(selectedWidget[canvasMode].width, 20) })} />
                    </FormGroup>
                    <FormGroup label="높이 (Height)">
                      <Input type="number" value={selectedWidget[canvasMode].height || ''} onChange={(e: any) => updateWidgetLayout(selectedWidget.id, { height: Number(e.target.value) })} onBlur={() => updateWidgetLayout(selectedWidget.id, { height: Math.max(selectedWidget[canvasMode].height, 20) })} />
                    </FormGroup>
                  </div>
                </Accordion>

              {isPresetSupportedTab && activeGroup && currentAlertSettings && (
                <Accordion title="테마 및 금액 설정 (Themes & Amounts)">
                  <div className="space-y-4">
                    {/* Theme Selection */}
                    <FormGroup label="방송 테마 (Preset Group)">
                      <div className="flex items-center gap-2">
                        <Select 
                          value={currentAlertSettings.activeGroupId} 
                          onChange={(e: any) => {
                            const group = currentAlertSettings.presetGroups.find((g: any) => g.id === e.target.value);
                            updateSettings(selectedWidget.id, { 
                              [alertSettingsKey]: {
                                ...currentAlertSettings,
                                activeGroupId: e.target.value, 
                                editingPresetId: group.presets[0].id 
                              }
                            });
                          }}
                          options={currentAlertSettings.presetGroups.map((g: any) => ({ label: g.name, value: g.id }))} 
                        />
                        <button onClick={handleEditGroupName} className="p-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 rounded text-slate-700 dark:text-slate-300 transition-colors" title="테마 이름 변경"><Edit2 size={16}/></button>
                        <button onClick={handleAddGroup} className="p-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 rounded text-slate-700 dark:text-slate-300 transition-colors" title="새 테마 추가"><Plus size={16}/></button>
                        <button onClick={handleCopyGroup} className="p-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 rounded text-slate-700 dark:text-slate-300 transition-colors" title="현재 테마 복사"><Copy size={16}/></button>
                        <button onClick={handleDeleteGroup} className="p-2 bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-500/30 rounded transition-colors" title="현재 테마 삭제"><Trash2 size={16}/></button>
                      </div>
                    </FormGroup>

                    {/* Amount Presets */}
                    <FormGroup label="금액별 설정 (Amount Presets)">
                      <div className="space-y-2">
                        {[...activeGroup.presets].sort((a,b) => a.minAmount - b.minAmount).map((preset: any) => (
                          <div 
                            key={preset.id} 
                            // 마우스로만 고를 수 있던 행 → Tab으로 가서 Enter·Space로도 고르게 한다 (모양은 그대로)
                            role="button" tabIndex={0} aria-pressed={currentAlertSettings.editingPresetId === preset.id} aria-label={`${preset.minAmount.toLocaleString()} 캐시 이상`}
                            onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.currentTarget.click(); } }}
                            className={`flex items-center justify-between p-2 rounded-lg border cursor-pointer transition-colors shadow-sm ${currentAlertSettings.editingPresetId === preset.id ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                            onClick={() => updateSettings(selectedWidget.id, { 
                              [alertSettingsKey]: {
                                ...currentAlertSettings,
                                editingPresetId: preset.id 
                              }
                            })}
                          >
                            <span className="text-sm font-medium">{preset.minAmount.toLocaleString()} 캐시 이상</span>
                            <button onClick={(e) => { e.stopPropagation(); handleDeletePreset(preset.id); }} aria-label="금액 구간 삭제" className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"><Trash2 size={14}/></button>
                          </div>
                        ))}
                        <button onClick={handleAddPreset} className="w-full py-2 border border-dashed border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:border-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-sm flex items-center justify-center gap-2 transition-all">
                          <Plus size={14} /> 새 금액 구간 추가
                        </button>
                      </div>
                    </FormGroup>
                  </div>
                </Accordion>
              )}

              {/* Dynamic Settings based on Widget Type (Mocking Text Alert settings from PDF) */}
              <Accordion title="기본 설정 (General)">
                <div className="space-y-4">
                  <FormGroup label="최소 후원 캐시">
                    <div className="flex items-center gap-2">
                      {/* 최소 후원 캐시는 음수가 될 수 없으므로 0 아래로는 0으로 맞춘다 */}
                      <Input type="number" value={editingPreset?.minAmount || 0} onChange={(e: any) => handleSettingChange({ minAmount: Math.max(0, Number(e.target.value)) })} />
                      <span className="text-sm text-slate-400 shrink-0">캐시</span>
                    </div>
                  </FormGroup>
                </div>
              </Accordion>

              <Accordion title="레이아웃 및 효과 (Layout & Effects)">
                <div className="space-y-4">
                  <FormGroup label="알림 레이아웃">
                    <div className="grid grid-cols-3 gap-2">
                      {['img-top', 'img-left', 'img-right'].map(layout => (
                        <button 
                          key={layout}
                          // 아이콘만 있는 버튼이라 이름과 선택 상태를 화면 낭독기에 알린다
                          aria-label={({ 'img-top': '이미지 위', 'img-left': '이미지 왼쪽', 'img-right': '이미지 오른쪽' } as Record<string, string>)[layout]}
                          aria-pressed={editingPreset?.layout === layout}
                          className={`h-12 border rounded-lg flex flex-col items-center justify-center gap-1 shadow-sm transition-colors ${editingPreset?.layout === layout ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/10 text-blue-500 dark:text-blue-400' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-400 dark:text-slate-500 hover:border-slate-300 dark:hover:border-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                          onClick={() => handleSettingChange({ layout })}
                        >
                          <ImageIcon size={14} />
                          <div className="w-6 h-1 bg-current rounded-full opacity-50"></div>
                        </button>
                      ))}
                    </div>
                  </FormGroup>
                  <div className="grid grid-cols-2 gap-3">
                    <FormGroup label="등장 효과 (In)">
                      <Select value={editingPreset?.animationIn || 'Fade In'} onChange={(e: any) => handleSettingChange({ animationIn: e.target.value })} options={['Fade In', 'Slide Up', 'Zoom In', 'Bounce']} />
                    </FormGroup>
                    <FormGroup label="퇴장 효과 (Out)">
                      <Select value={editingPreset?.animationOut || 'Fade Out'} onChange={(e: any) => handleSettingChange({ animationOut: e.target.value })} options={['Fade Out', 'Slide Down', 'Zoom Out']} />
                    </FormGroup>
                  </div>
                  <FormGroup label="텍스트 애니메이션">
                    {/* 값이 'Pulse'로 고정돼 고를 수 없던 것을 등장·퇴장 효과처럼 편집 중인 구간에 저장한다 (기본값 Pulse) */}
                    <Select value={editingPreset?.textAnimation || 'Pulse'} onChange={(e: any) => handleSettingChange({ textAnimation: e.target.value })} options={['None', 'Pulse', 'Wave', 'Wiggle']} />
                  </FormGroup>
                </div>
              </Accordion>

              <Accordion title="미디어 (Media)">
                <div className="space-y-4">
                  <FormGroup label="알림 이미지">
                    <div className="flex items-center gap-3">
                      <div className="w-16 h-16 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded flex items-center justify-center overflow-hidden">
                        <img src="https://picsum.photos/seed/toon/100/100" alt="preview" className="w-full h-full object-cover opacity-80" referrerPolicy="no-referrer" />
                      </div>
                      <button className="flex-1 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm py-2 rounded transition-colors">
                        이미지 변경
                      </button>
                    </div>
                  </FormGroup>
                  <FormGroup label="알림 효과음">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-3 py-2">
                        <Music size={14} className="text-slate-400 dark:text-slate-500" />
                        <span className="text-sm text-slate-600 dark:text-slate-300 truncate">default_alert.mp3</span>
                      </div>
                      <button aria-label="효과음 재생" className="p-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded transition-colors">
                        <Play size={16} className="text-slate-600 dark:text-slate-300" />
                      </button>
                    </div>
                  </FormGroup>
                  <FormGroup label="효과음 볼륨">
                    <div className="flex items-center gap-3">
                      <Volume2 size={16} className="text-slate-400 dark:text-slate-500" />
                      {/* 슬라이더를 움직이면 % 표시도 함께 바뀌도록 상태와 연결한다 */}
                      <input type="range" min="0" max="100" value={soundVolume} onChange={(e) => setSoundVolume(Number(e.target.value))} aria-label="효과음 볼륨" className="flex-1 accent-blue-500" />
                      <span className="text-xs text-slate-500 dark:text-slate-400 w-8 text-right">{soundVolume}%</span>
                    </div>
                  </FormGroup>
                </div>
              </Accordion>

              <Accordion title="메시지 설정 (Message)">
                <div className="space-y-4">
                  <FormGroup label="메시지 템플릿">
                    <textarea aria-label="메시지 템플릿" 
                      value={editingPreset?.template || ''}
                      onChange={(e) => handleSettingChange({ template: e.target.value })}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500 min-h-[80px] resize-none"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">사용 가능 변수: {'{닉네임}'}, {'{금액}'}</p>
                  </FormGroup>
                  
                  <FormGroup label="알림 노출 시간 (초)">
                    <Input type="number" value={editingPreset?.duration || 5} onChange={(e: any) => handleSettingChange({ duration: Number(e.target.value) })} />
                  </FormGroup>

                  <div className="h-px bg-slate-200 dark:bg-slate-800 my-2"></div>

                  <FormGroup label="폰트 설정">
                    <Select value={editingPreset?.fontFamily || 'Pretendard'} onChange={(e: any) => handleSettingChange({ fontFamily: e.target.value })} options={['Pretendard', 'Noto Sans KR', 'Gmarket Sans', 'Maplestory']} />
                  </FormGroup>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <FormGroup label="폰트 크기">
                      <div className="flex items-center gap-2">
                        <Input type="number" value={editingPreset?.fontSize || 36} onChange={(e: any) => handleSettingChange({ fontSize: Number(e.target.value) })} />
                        <span className="text-xs text-slate-500">px</span>
                      </div>
                    </FormGroup>
                    <FormGroup label="텍스트 정렬">
                      {/* 결정 2-1: 가운데로 고정돼 있던 정렬을 편집 중인 구간에 textAlign으로 저장한다 (기본값 가운데, 모양은 그대로) */}
                      <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg overflow-hidden shadow-sm">
                        {([['left', '왼쪽 정렬', AlignLeft], ['center', '가운데 정렬', AlignCenter], ['right', '오른쪽 정렬', AlignRight]] as const).map(([align, label, Icon]) => {
                          const isActive = (editingPreset?.textAlign || 'center') === align;
                          return (
                            <button
                              key={align}
                              aria-label={label}
                              aria-pressed={isActive}
                              onClick={() => handleSettingChange({ textAlign: align })}
                              className={`flex-1 py-1.5 flex justify-center transition-colors ${isActive ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                            >
                              <Icon size={16} />
                            </button>
                          );
                        })}
                      </div>
                    </FormGroup>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <FormGroup label="기본 컬러">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded border border-slate-300 dark:border-slate-600 shrink-0" style={{ backgroundColor: editingPreset?.fontColor || '#ffffff' }}></div>
                        <Input value={editingPreset?.fontColor || '#ffffff'} onChange={(e: any) => handleSettingChange({ fontColor: e.target.value })} className="uppercase font-mono text-xs" />
                      </div>
                    </FormGroup>
                    <FormGroup label="강조 컬러 (닉네임/금액)">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded border border-slate-300 dark:border-slate-600 shrink-0" style={{ backgroundColor: editingPreset?.highlightColor || '#18C9FF' }}></div>
                        <Input value={editingPreset?.highlightColor || '#18C9FF'} onChange={(e: any) => handleSettingChange({ highlightColor: e.target.value })} className="uppercase font-mono text-xs" />
                      </div>
                    </FormGroup>
                  </div>
                </div>
              </Accordion>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 p-8 text-center min-h-full">
              <MousePointer2 size={48} className="mb-4 opacity-20" />
              <p className="text-sm">캔버스에서 위젯을 선택하거나<br/>왼쪽 패널에서 위젯을 선택하세요.</p>
            </div>
          )}
          </div>
        </aside>

        {/* Right Canvas Area - Preview */}
        <main className="flex-1 relative bg-slate-200 dark:bg-[#0a0b0e] overflow-hidden flex items-center justify-center p-2 sm:p-8">
          {/* Dot Grid Background */}
          <div className="absolute inset-0 opacity-20 dark:opacity-20" style={{ backgroundImage: 'radial-gradient(#475569 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>
          
          {/* Canvas Container */}
          <div 
            ref={canvasRef}
            // @container: 위젯 미리보기 글자 크기를 캔버스 너비 비율(cqw)로 줄여 그리기 위한 기준 상자 (모양은 그대로)
            className={`@container relative bg-white dark:bg-black/40 border border-slate-300 dark:border-slate-700/50 shadow-2xl overflow-hidden ring-1 ring-black/5 dark:ring-white/5 transition-all duration-300 ${canvasMode === 'mobile' ? 'rounded-[2rem] ring-8 ring-slate-800 dark:ring-slate-700' : ''}`}
            style={{ width: '100%', maxWidth: canvasMode === 'pc' ? '1280px' : '360px', aspectRatio: canvasMode === 'pc' ? '16/9' : '9/16' }}
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) {
                setSelectedId(null);
              }
            }}
          >
            {/* Render Widgets */}
            {widgets.filter(w => w[canvasMode].visible).map((widget, index) => {
              const previewSettings = getWidgetPreviewSettings(widget, selectedId === widget.id);
              return (
              <div
                key={widget.id}
                // 텍스트 알림 미리보기는 라이트 모드에서도 어두운 배경(다크 모드와 같은 색)에 그린다 —
                // 기본 글자색이 흰색(#ffffff)이라 흰 배경에서는 보이지 않고, 실제 알림도 방송 화면 위에 뜬다.
                className={`absolute border-2 cursor-move flex flex-col items-center justify-center ${showsTextAlertPreview(widget) ? 'bg-slate-800/80' : 'bg-white/80 dark:bg-slate-800/80'} backdrop-blur-sm transition-colors ${selectedId === widget.id ? 'border-blue-500' : 'border-dashed border-slate-300 dark:border-slate-600 hover:border-slate-400'}`}
                style={{
                  left: `${(widget[canvasMode].x / canvasWidth) * 100}%`,
                  top: `${(widget[canvasMode].y / canvasHeight) * 100}%`,
                  width: `${(widget[canvasMode].width / canvasWidth) * 100}%`,
                  height: `${(widget[canvasMode].height / canvasHeight) * 100}%`,
                  zIndex: index + 10,
                }}
                onMouseDown={(e) => handleMouseDown(e, widget.id)}
              >
                {/* 종류별 미리보기 내용. 결정 2-1: 통합 알림창 위젯(type 'integrated-alert')에서 지금 고른 알림 탭이
                    '텍스트 후원 알림'이면 설정 패널의 값(폰트·색·크기·정렬·템플릿·레이아웃)을 그대로 그린다.
                    예전에는 'text-alert' 타입만 검사해 이 미리보기가 한 번도 보이지 않았다. 그 외 탭·위젯은 'OO 영역' 자리 표시 그대로. */}
                {showsTextAlertPreview(widget) ? (
                  <div
                    // 이미지·글 배치: 이미지 위 / 이미지 왼쪽 / 이미지 오른쪽 (설정 패널 '알림 레이아웃').
                    // 글이 길거나 크면 위젯 상자 밖으로 넘치지 않게 자른다 (실제 알림도 위젯 크기 안에서만 보인다).
                    className={`w-full h-full flex items-center justify-center overflow-hidden ${previewSettings.layout === 'img-left' ? 'flex-row' : previewSettings.layout === 'img-right' ? 'flex-row-reverse' : 'flex-col'}`}
                  >
                    <div className={`w-16 h-16 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center shrink-0 ${previewSettings.layout === 'img-left' ? 'ml-4' : previewSettings.layout === 'img-right' ? 'mr-4' : 'mb-4'}`}>
                      <ImageIcon size={24} className="text-slate-400 dark:text-slate-500" />
                    </div>
                    <div
                      data-testid="studio-alert-preview"
                      // 정렬이 눈에 보이도록 글 칸을 남은 너비만큼 넓힌다 (가운데로 줄어들면 왼쪽·오른쪽 정렬 차이가 안 보임).
                      className={`px-4 ${previewSettings.layout === 'img-top' || !previewSettings.layout ? 'w-full' : 'flex-1 min-w-0'}`}
                      style={{
                        fontFamily: `'${previewSettings.fontFamily || 'Pretendard'}', sans-serif`,
                        color: previewSettings.fontColor || '#fff',
                        // 폰트 크기는 1920x1080(모바일 1080x1920) 화면 기준 px라, 캔버스가 줄어든 비율만큼 줄여 그린다.
                        // cqw = 캔버스(container) 너비의 1% → (크기 ÷ 캔버스 기준 너비 × 100)cqw.
                        fontSize: `${((previewSettings.fontSize || 36) / canvasWidth) * 100}cqw`,
                        textAlign: previewSettings.textAlign || 'center',
                      }}
                    >
                      {renderAlertTemplate(previewSettings)}
                    </div>
                  </div>
                ) : (
                  <div className="text-slate-400 dark:text-slate-400 font-medium flex flex-col items-center gap-2">
                    <Layout size={32} className="opacity-50" />
                    {widget.name} 영역
                  </div>
                )}

                {/* Resize Handles */}
                {selectedId === widget.id && (
                  <>
                    <div 
                      className="absolute -top-1.5 -left-1.5 w-3 h-3 bg-white border border-blue-500 rounded-sm cursor-nwse-resize"
                      onMouseDown={(e) => handleMouseDown(e, widget.id, 'top-left')}
                    ></div>
                    <div 
                      className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-white border border-blue-500 rounded-sm cursor-nesw-resize"
                      onMouseDown={(e) => handleMouseDown(e, widget.id, 'top-right')}
                    ></div>
                    <div 
                      className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-white border border-blue-500 rounded-sm cursor-nesw-resize"
                      onMouseDown={(e) => handleMouseDown(e, widget.id, 'bottom-left')}
                    ></div>
                    <div 
                      className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-white border border-blue-500 rounded-sm cursor-nwse-resize"
                      onMouseDown={(e) => handleMouseDown(e, widget.id, 'bottom-right')}
                    ></div>
                  </>
                )}
              </div>
            )})}
          </div>

          {/* Canvas Controls */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-white dark:bg-[#181a20] border border-slate-200 dark:border-slate-800 rounded-full px-4 py-2 shadow-xl">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">해상도 기준: {canvasWidth} x {canvasHeight}</span>
            <div className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-2"></div>
            <div className="flex items-center gap-1">
              <button 
                onClick={() => setCanvasMode('pc')}
                className={`p-1.5 rounded-md transition-colors ${canvasMode === 'pc' ? 'bg-slate-200 dark:bg-slate-800 text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'}`}
                title="PC 화면"
              >
                <Monitor size={16} />
              </button>
              <button 
                onClick={() => setCanvasMode('mobile')}
                className={`p-1.5 rounded-md transition-colors ${canvasMode === 'mobile' ? 'bg-slate-200 dark:bg-slate-800 text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'}`}
                title="모바일 화면"
              >
                <Smartphone size={16} />
              </button>
            </div>
          </div>
        </main>
      </div>
      
      {/* Global CSS for custom scrollbar */}
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: #334155;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background-color: #475569;
        }
      `}} />
    </div>
  );
}
