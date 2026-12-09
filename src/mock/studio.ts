/**
 * 스튜디오(/) · 통합 알림창(/dashboard) 목업 데이터.
 * 실서버가 생기면 이 값들은 서버가 내려준다 (저장된 위젯 배치, 알림 프리셋, 위젯 주소).
 * 화면은 이 파일을 직접 가져오지 않고 src/api/studio.ts 의 studioApi 를 거친다.
 * 위젯 메뉴(아이콘 포함)는 화면 설정값이라 StudioPage.tsx 에 남겨 두었다.
 */

// --- 스튜디오 위젯 ---
export type WidgetType = string;

export interface WidgetLayout {
  x: number;
  y: number;
  width: number;
  height: number;
  visible: boolean;
}

export interface Widget {
  id: string;
  type: WidgetType;
  name: string;
  pc: WidgetLayout;
  mobile: WidgetLayout;
  settings: any;
}

// 텍스트·시그니처 후원 알림의 기본 금액 구간(프리셋). 새 프리셋 그룹을 만들 때도 이 값을 복사해 쓴다.
export const DEFAULT_TEXT_PRESET = {
  id: 'p-1',
  minAmount: 1000,
  layout: 'img-top',
  animationIn: 'Fade In',
  animationOut: 'Fade Out',
  template: '{닉네임}님이 {금액}원을 후원해 주셨어요!',
  duration: 5,
  fontFamily: 'Pretendard',
  fontSize: 36,
  fontColor: '#ffffff',
  highlightColor: '#18C9FF'
};

// 처음 열었을 때의 위젯 배치. 1번은 통합 알림창(640x360), 나머지는 위젯 메뉴 순서대로 300x300 하나씩 —
// 모두 캔버스 가운데에 숨김(visible: false) 상태로 시작한다.
// 위젯 메뉴(id·이름)는 화면이 넘겨준다 (메뉴에 아이콘이 들어 있어 화면 파일에 있기 때문).
export const createInitialWidgets = (widgetMenu: { id: string; name: string }[]): Widget[] => [
  {
    id: 'w-1',
    type: 'integrated-alert',
    name: '통합 알림창',
    pc: {
      x: (1920 - 640) / 2,
      y: (1080 - 360) / 2,
      width: 640,
      height: 360,
      visible: false,
    },
    mobile: {
      x: (1080 - 640) / 2,
      y: (1920 - 360) / 2,
      width: 640,
      height: 360,
      visible: false,
    },
    settings: {
      activeAlertTab: 'text-alert',
      textAlert: {
        presetGroups: [
          {
            id: 'g-1',
            name: '기본 프리셋 그룹',
            presets: [DEFAULT_TEXT_PRESET]
          }
        ],
        activeGroupId: 'g-1',
        editingPresetId: 'p-1'
      },
      signatureAlert: {
        presetGroups: [
          {
            id: 'g-2',
            name: '기본 프리셋 그룹',
            presets: [{ ...DEFAULT_TEXT_PRESET, id: 'p-2' }]
          }
        ],
        activeGroupId: 'g-2',
        editingPresetId: 'p-2'
      }
    }
  },
  ...widgetMenu.map((w, i) => ({
    id: `w-${i+2}`,
    type: w.id,
    name: w.name,
    pc: {
      x: (1920 - 300) / 2,
      y: (1080 - 300) / 2,
      width: 300,
      height: 300,
      visible: false,
    },
    mobile: {
      x: (1080 - 300) / 2,
      y: (1920 - 300) / 2,
      width: 300,
      height: 300,
      visible: false,
    },
    settings: {}
  }))
];

// 통합 알림창 위젯 주소 (OBS 브라우저 소스에 넣는 URL). 스튜디오와 통합 알림창 화면이 같은 주소를 쓴다.
export const WIDGET_URLS = {
  pc: 'https://toon.at/widget/alertbox/pc/a1b2c3d4e5f6',
  mobile: 'https://toon.at/widget/alertbox/mobile/a1b2c3d4e5f6',
};

// --- 통합 알림창(/dashboard) 프리셋 그룹 ---
export interface AlertPreset {
  id: string;
  label: string;
  desc: string;
  isChecked: boolean;
}

export interface AlertPresetGroup {
  id: string;
  name: string;
  presets: AlertPreset[];
}

export const ALERT_PRESET_GROUPS: AlertPresetGroup[] = [
  {
    id: 'g1',
    name: '토크 방송',
    presets: []
  },
  {
    id: 'g2',
    name: '게임 방송',
    presets: []
  },
  {
    id: 'g3',
    name: '크루 후원 - A 그룹',
    presets: [
      { id: 'p1', label: '1번 프리셋', desc: '후원금액 1,000 cash 이상', isChecked: true },
      { id: 'p2', label: '2번 프리셋', desc: '후원금액 10,000 cash 이상', isChecked: true },
      { id: 'p3', label: '3번 프리셋', desc: '', isChecked: true },
    ]
  },
  {
    id: 'g4',
    name: '크루 후원 - B 그룹',
    presets: []
  }
];
