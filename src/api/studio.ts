/**
 * 스튜디오(/) · 통합 알림창(/dashboard) 서버 연결 지점.
 * 지금은 src/mock/studio.ts 의 값을 그대로(같은 참조로) 돌려준다. 실서버가 생기면 함수 몸통만 요청으로 바꾼다.
 * 화면 동작이 바뀌지 않도록 모두 동기 함수로 둔다.
 */
import {
  DEFAULT_TEXT_PRESET,
  createInitialWidgets,
  WIDGET_URLS,
  ALERT_PRESET_GROUPS,
} from '../mock/studio';

export type { WidgetType, WidgetLayout, Widget, AlertPreset, AlertPresetGroup } from '../mock/studio';

export const studioApi = {
  /** 텍스트·시그니처 후원 알림의 기본 금액 구간 값. 실서버: GET /widgets/alertbox/presets/default */
  defaultTextPreset: () => DEFAULT_TEXT_PRESET,
  /** 저장된 전체 화면 위젯 배치. 실서버: GET /studio/widgets — 지금은 화면의 위젯 메뉴(id·이름)로 기본 배치를 만든다. */
  initialWidgets: (widgetMenu: { id: string; name: string }[]) => createInitialWidgets(widgetMenu),
  /** 통합 알림창 위젯 주소(PC·모바일). 실서버: GET /widgets/alertbox/url */
  widgetUrls: () => WIDGET_URLS,
  /** 통합 알림창 프리셋 그룹 목록. 실서버: GET /widgets/alertbox/preset-groups */
  alertPresetGroups: () => ALERT_PRESET_GROUPS,
};
