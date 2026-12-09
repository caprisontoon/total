// 화면 테마(라이트/다크)를 모든 화면이 같이 쓰도록 한 곳에 모은 것.
// 예전에는 스튜디오·크리에이터·시청 화면이 저마다 다크 상태를 따로 들고 있어서,
// 한 화면에서 바꾼 테마가 다른 화면에서는 다르게 보이거나 새로고침하면 풀렸다 (결정 1-1).
//
// 규칙
// - 저장값: localStorage 'theme' = 'dark' | 'light'. 저장값이 없으면 OS 설정(prefers-color-scheme)을 따른다.
// - 적용: <html>에 'dark' 클래스를 붙인다 (Tailwind `dark:`는 .dark 클래스 전략, src/index.css).
// - 어느 화면에서 바꿔도 같은 탭의 다른 화면, 다른 탭(storage 이벤트)까지 같이 바뀐다.
// - 관리자 화면은 라이트 고정이라 useForceLight()로 머무는 동안만 .dark를 뗀다.
// - 채팅 위젯(public/chat-widget-app.html)은 React 밖의 정적 파일이라 이 규칙을 따르지 않는다 (단독은 OS, 대시보드 안은 라이트).
import { useEffect, useSyncExternalStore } from 'react';

const KEY = 'theme';
const listeners = new Set<() => void>();
let forceLight = 0; // 라이트 고정 화면이 몇 개 떠 있는지

function readDark(): boolean {
  if (typeof window === 'undefined') return false;
  const saved = localStorage.getItem(KEY);
  if (saved === 'dark') return true;
  if (saved === 'light') return false;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
}

function apply() {
  document.documentElement.classList.toggle('dark', readDark() && forceLight === 0);
}

function notify() {
  apply();
  listeners.forEach((l) => l());
}

if (typeof window !== 'undefined') {
  apply(); // 첫 화면이 그려지기 전에 맞춰 둔다 (번쩍임 방지)
  window.addEventListener('storage', (e) => { if (e.key === KEY) notify(); }); // 다른 탭에서 바꾼 경우
  // 저장값이 없을 때는 OS 설정이 바뀌면 따라간다
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => { if (!localStorage.getItem(KEY)) notify(); });
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => { listeners.delete(l); };
}

export function setDarkMode(dark: boolean) {
  localStorage.setItem(KEY, dark ? 'dark' : 'light');
  notify();
}

/** 지금 테마와 바꾸는 함수. 테마 토글이 있는 화면에서 쓴다. */
export function useDarkMode(): [boolean, (dark: boolean) => void] {
  const dark = useSyncExternalStore(subscribe, readDark, () => false);
  return [dark, setDarkMode];
}

/** 이 화면이 떠 있는 동안 라이트로 고정한다 (관리자). 떠나면 저장된 테마로 돌아간다. */
export function useForceLight() {
  useEffect(() => {
    forceLight += 1;
    apply();
    return () => { forceLight -= 1; apply(); };
  }, []);
}
