import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Radio } from 'lucide-react';
import CreatorChat, { type ChatStatus } from './creatorchat/CreatorChat';
import { useCreatorChat } from './creatorchat/store';

// 방송 관리 화면에서 '새 창으로 분리'한 크리에이터 채팅 전용 창.
// 정책 · 제재 · 고정 · 로그는 본창과 BroadcastChannel 스냅샷으로 동기화된다.
// (서버가 없어서 같은 브라우저의 창끼리 직접 주고받는다. 실서버에서는 두 창이 각자 채팅 서버에 붙으면 된다.)
// 방송 상태는 본창이 창을 열 때 주소(?channel=&status=)로 한 번만 넘겨준다.
export default function ChatPopupPage() {
  const [params] = useSearchParams();
  const channelId = params.get('channel') || 'ym'; // [서버 연결] 기본값 'ym'은 데모 채널 — 실서버에서는 로그인한 채널 ID
  // 주소의 status가 알려진 값이 아니면(빈 값 · 오타) 기본값 'live'로 본다.
  const rawStatus = params.get('status');
  const status: ChatStatus = rawStatus === 'offline' || rawStatus === 'preparing' || rawStatus === 'live' || rawStatus === 'suspended' ? rawStatus : 'live';
  // 시청자 수는 본창(방송 관리)과 같은 상태별 목업 값 — 라이브 1204 · 일시중단 1180 · 그 밖 0
  const viewers = status === 'live' ? 1204 : status === 'suspended' ? 1180 : 0;
  // ?chat=off — 본창에서 채팅을 '사용 안 함'으로 저장한 채 연 경우. 본창처럼 피드를 멈추고 '채팅 꺼짐'으로 보인다.
  // (창을 연 뒤 본창에서 바꾼 값은 따라오지 않는다 — 방송 상태와 같은 방식. [서버 연결] 실서버에서는 채팅 서버의 채널 설정을 구독)
  const chatOff = params.get('chat') === 'off';
  useEffect(() => { document.title = '실시간 채팅 — 투네이션 방송 관리'; }, []);
  const chat = useCreatorChat(channelId, status !== 'offline' && !chatOff);

  return (
    <div className="h-screen flex flex-col bg-white dark:bg-[#181a20] text-slate-800 dark:text-slate-200">
      <div className="flex items-center gap-2 px-3.5 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#1f222a] shrink-0">
        <Radio size={14} className="text-blue-500" />
        <span className="text-xs font-bold">투네이션 방송 관리 · 채팅 창</span>
        <span className="ml-auto text-[10px] text-slate-400">본창과 실시간 동기화</span>
      </div>
      {/* [서버 연결] 시청자 수는 상태별 고정값 — 실서버: 실시간 시청자 수 구독 */}
      <div className="flex-1 min-h-0">
        <CreatorChat chat={chat} status={status} viewers={viewers} variant="popup" chatOff={chatOff} />
      </div>
    </div>
  );
}
