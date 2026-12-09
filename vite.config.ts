import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

// 목업 프로토타입이라 서버·환경 변수가 필요 없다. 예전 AI Studio 템플릿의
// GEMINI_API_KEY 주입과 HMR 끄기 옵션은 쓰는 곳이 없어 뺐다.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
});
