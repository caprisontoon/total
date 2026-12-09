// 앱 진입점 — index.html의 #root에 App(경로표)을 붙이고 전역 스타일(Tailwind, index.css)을 불러온다.
// StrictMode라 개발 모드에서는 컴포넌트·effect가 두 번씩 실행될 수 있다(배포 빌드에서는 한 번).
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './theme'; // 첫 화면이 그려지기 전에 저장된 테마(.dark)를 <html>에 맞춰 둔다

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
