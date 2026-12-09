import { defineConfig } from '@playwright/test';

// 회귀 테스트 설정. 빌드 결과(dist)를 vite preview(4173)로 띄워 실제 배포와 같은 화면을 검사한다.
// 이미 서버가 떠 있으면 그대로 쓰고(reuseExistingServer), 없으면 직접 빌드·실행한다.
// 다른 주소를 검사하려면 BASE_URL 환경 변수를 준다 (예: BASE_URL=http://localhost:3000 npm run test:e2e).
const BASE_URL = process.env.BASE_URL ?? 'http://localhost:4173';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: BASE_URL,
    trace: 'off',
  },
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'npm run build && npx vite preview --port 4173 --strictPort',
        url: 'http://localhost:4173',
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
