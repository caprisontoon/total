// 앱 경로표 — 화면(URL)과 컴포넌트를 잇는다. 라우팅은 react-router-dom(BrowserRouter).
// 배포(Vercel)는 vercel.json이 모든 경로를 index.html로 돌려 이 표가 처리하게 한다.
// 단, public/ 에 실제로 있는 파일(예: /chat-widget-app.html)은 이 표보다 먼저 정적 파일로 서빙된다.
// 크리에이터 스튜디오 메뉴 화면(통합 알림창·방송 관리/설정/분석·채팅 위젯)은 모두 같은 DashboardPage를 쓰고,
// DashboardPage가 경로를 보고 내용을 고른다 → 각자 경로가 있어 새로고침해도 같은 화면이 유지된다.
// 한 화면에 경로가 둘인 곳은 주로 예전 주소(공유된 링크·열려 있던 팝업)가 깨지지 않게 남겨 둔 것이다 (아래 주석 참고).
import type { ReactNode } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import StudioPage from './StudioPage';
import DashboardPage from './DashboardPage';
import CreatorPage from './CreatorPage';
import BroadcastDesktopPage from './BroadcastDesktopPage';
import WatchDesktopPage from './WatchDesktopPage';
import LivePage from './LivePage';
import ChannelPage from './ChannelPage';
import ChatPopupPage from './ChatPopupPage';
import AdminPage from './AdminPage';
import { PcOnlyNotice } from './PcOnlyNotice';

// 화면별 지원 너비 (결정 11-1): 크리에이터용 화면은 1024px, 관리자·데스크톱 프로그램 화면은 1280px 이상.
// 그보다 좁으면 PcOnlyNotice가 안내 띠를 띄운다. 시청·크리에이터 후원 페이지는 휴대폰까지 지원한다.
const pc1024 = (el: ReactNode) => <>{el}<PcOnlyNotice minWidth={1024} /></>;
const pc1280 = (el: ReactNode) => <>{el}<PcOnlyNotice minWidth={1280} /></>;

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={pc1024(<StudioPage />)} />
        <Route path="/dashboard" element={pc1024(<DashboardPage />)} />
        {/* 라이브 방송 — 방송 관리(관제) · 방송 설정(사전 설정) · 방송 분석. 각자 경로가 있어 새로고침해도 유지 */}
        <Route path="/broadcast-manage" element={pc1024(<DashboardPage />)} />
        <Route path="/broadcast-settings" element={pc1024(<DashboardPage />)} />
        <Route path="/broadcast-analytics" element={pc1024(<DashboardPage />)} />
        {/* 위젯 관리 > 채팅 위젯 — 대시보드 셸 안에 채팅 위젯 설정(public/chat-widget-app.html)을 띄운다.
            /chat-widget.html 은 예전에 정적 파일(public/chat-widget.html)이던 시절의 주소라 그대로 유지한다.
            이 경로가 React로 오려면 public/ 에 같은 이름의 파일이 없어야 한다. */}
        <Route path="/chat-widget" element={pc1024(<DashboardPage />)} />
        <Route path="/chat-widget.html" element={pc1024(<DashboardPage />)} />
        {/* 방송 관리 채팅을 별도 창으로 분리한 팝업. /broadcast-settings/chat 은 방송 관리가 방송 설정에서 분리되기 전의 옛 경로 */}
        <Route path="/broadcast-manage/chat" element={<ChatPopupPage />} />
        <Route path="/broadcast-settings/chat" element={<ChatPopupPage />} />
        {/* ⑨ 관리자 페이지 — 새 창/팝업으로 열린다 */}
        <Route path="/admin" element={pc1280(<AdminPage />)} />
        {/* 크리에이터 후원 페이지 — 시청 화면(ViewerShell 홈 · 채널 화면 버튼)에서 들어온다 */}
        <Route path="/creator" element={<CreatorPage />} />
        {/* 시청 · 채널 화면 (⑦) — 전체 라이브 목록 → 카드 클릭 → 채널 시청 */}
        <Route path="/live" element={<LivePage />} />
        <Route path="/live/:channelId" element={<ChannelPage />} />
        {/* 방송용 · 시청용 데스크톱 프로그램 화면 — 스튜디오(/) 상단 버튼이 새 창(window.open)으로 연다 */}
        <Route path="/desktop/broadcast" element={pc1280(<BroadcastDesktopPage />)} />
        <Route path="/desktop/watch" element={pc1280(<WatchDesktopPage />)} />
      </Routes>
    </BrowserRouter>
  );
}
