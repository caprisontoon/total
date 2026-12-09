// PC 전용 화면 안내 (결정 11-1).
// 크리에이터용 화면(대시보드·방송 관리·스튜디오)은 1024px, 관리자·데스크톱 프로그램 화면은 1280px 이상에 맞춰 만들었다.
// 그보다 좁은 창에서는 배치가 깨질 수 있어서 아래쪽에 안내 띠를 띄운다. 화면을 막지는 않는다 (좁은 창에서도 지금처럼 쓸 수 있음).
// 닫으면 이 탭(sessionStorage)에서는 다시 띄우지 않는다 — 화면을 옮길 때마다 다시 뜨면 귀찮다.
import { useEffect, useState } from 'react';
import { Monitor, X } from 'lucide-react';

const DISMISS_KEY = 'pcNoticeDismissed';

export function PcOnlyNotice({ minWidth }: { minWidth: 1024 | 1280 }) {
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.innerWidth < minWidth);
  const [dismissed, setDismissed] = useState(() => typeof window !== 'undefined' && sessionStorage.getItem(DISMISS_KEY) === '1');

  useEffect(() => {
    const onResize = () => setNarrow(window.innerWidth < minWidth);
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [minWidth]);

  if (!narrow || dismissed) return null;
  return (
    <div role="status" className="fixed bottom-3 left-3 right-3 z-[60] mx-auto max-w-md flex items-start gap-2.5 rounded-xl bg-slate-900/95 text-white text-[13px] px-4 py-3 shadow-xl">
      <Monitor size={16} className="shrink-0 mt-0.5 text-blue-300" aria-hidden="true" />
      <p className="flex-1 leading-relaxed">이 화면은 PC({minWidth.toLocaleString()}px 이상)에 맞춰져 있어요. 창을 넓히거나 PC에서 이용하면 더 잘 보여요.</p>
      <button
        onClick={() => { sessionStorage.setItem(DISMISS_KEY, '1'); setDismissed(true); }}
        aria-label="안내 닫기"
        className="shrink-0 -mr-1 p-1 rounded text-white/70 hover:text-white hover:bg-white/10"
      >
        <X size={15} />
      </button>
    </div>
  );
}
