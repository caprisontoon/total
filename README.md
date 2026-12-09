# 투네이션 크리에이터 스튜디오 목업

투네이션 크리에이터 스튜디오 · 위젯 · 라이브 방송 · 관리자 · 시청 화면을 **기획 검증용으로 만든 목업(프로토타입)** 이다.
실제 서버 없이 목업 데이터로 화면과 동작을 보여준다.

- production: https://total-mu.vercel.app (main 병합 시 Vercel 자동 배포)
- 기술: React 19 · TypeScript · Vite 6 · Tailwind CSS v4 · react-router-dom · lucide-react

## 실행

```bash
npm install
npm run dev        # http://localhost:3000
npm run lint       # 타입 검사
npm run build      # dist/ 로 빌드
npx vite preview   # 빌드 결과 미리보기 (http://localhost:4173)
npm run test:e2e   # Playwright 회귀 테스트
```

환경 변수나 API 키는 필요 없다.

## 화면

| 경로 | 화면 |
|---|---|
| `/` | 전체 화면 위젯 (스튜디오) |
| `/dashboard` | 위젯 관리 > 통합 알림창 |
| `/chat-widget.html` | 위젯 관리 > 채팅 위젯 (단독: `/chat-widget-app.html`) |
| `/broadcast-manage` · `/broadcast-settings` · `/broadcast-analytics` | 라이브 방송 > 방송 관리 · 방송 설정 · 방송 분석 |
| `/broadcast-manage/chat` | 방송 관리 채팅 팝업 |
| `/admin` | 방송 관리자 페이지 |
| `/creator` | 크리에이터 후원 페이지 |
| `/live`, `/live/:channelId` | 시청 홈 · 채널 시청 |
| `/desktop/broadcast`, `/desktop/watch` | 데스크톱 방송 · 시청 프로그램 목업 |

## 문서

- [개발자 안내](docs/개발자-안내.md) — 구조, 목업을 실서버로 바꾸는 법, 화면 추가, 테스트, 배포, 주의할 점
- [기능 목록](docs/기능-목록.md) — 화면별 기능 948개와 사라진 기능 기록
- [실기 점검표](docs/실기-점검표.md) — 실제 브라우저·휴대폰·OBS에서 확인할 것
- [결정 필요 목록](docs/결정-필요-목록.md) — 고치면 기능·디자인이 바뀌어 기획 결정을 기다리는 항목
- [CLAUDE.md](CLAUDE.md) — 작업 규칙(브랜치·배포·채팅 위젯 수정사항 전달서 처리)
