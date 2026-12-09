import { test, expect, type Page } from '@playwright/test';

// 크리에이터 채팅(방송 관리 채팅 패널 · 채팅 팝업 /broadcast-manage/chat) 회귀 테스트

test.beforeEach(async ({ page }) => {
  // 창끼리 동기화하므로 이전 저장값이 남지 않게 비운다(BroadcastChannel은 테스트마다 새 브라우저 컨텍스트라 섞이지 않는다)
  await page.addInitScript(() => { try { localStorage.clear(); sessionStorage.clear(); } catch { /* 무시 */ } });
});

const chatInput = (page: Page) => page.getByPlaceholder('채팅 입력 (c) · /명령어 · @멘션');
const say = async (page: Page, text: string) => { await chatInput(page).fill(text); await chatInput(page).press('Enter'); };
// 사용자 카드의 '적용 중인 조치' 상자
const activeBox = (page: Page) => page.getByText('적용 중인 조치').locator('..');

/* ── 채팅 팝업 ── */

test('팝업 주소의 status가 알 수 없는 값이면 라이브로 보고 시청자 수 1,204를 보여야 한다', async ({ page }) => {
  await page.goto('/broadcast-manage/chat?channel=ym&status=foo');
  await expect(page.getByText('1,204')).toBeVisible();
  await expect(page.getByText('연결이 끊긴 동안에도 채팅은 계속됩니다')).toHaveCount(0);
});

test('팝업의 시청자 수는 방송 상태를 따라야 한다(일시중단이면 1,180)', async ({ page }) => {
  await page.goto('/broadcast-manage/chat?channel=ym&status=suspended');
  await expect(page.getByText('1,180')).toBeVisible();
  await expect(page.getByText('1,204')).toHaveCount(0);
});

/* ── 메시지 · 입력 ── */

test('내가 보낸 메시지에는 creator가 아니라 내 채널 닉네임이 보여야 한다', async ({ page }) => {
  await page.goto('/broadcast-manage/chat');
  await say(page, '안녕하세요 여러분');
  const row = page.locator('div.group\\/msg', { hasText: '안녕하세요 여러분' });
  await expect(row.getByRole('button', { name: 'YM상사' })).toBeVisible();
  await expect(row.getByText('creator', { exact: true })).toHaveCount(0);
});

test('채팅 입력에서 한글 조합 중 Enter는 메시지를 보내지 않아야 한다', async ({ page }) => {
  await page.goto('/broadcast-manage/chat');
  const input = chatInput(page);
  await input.fill('조합중');
  await input.evaluate((el) => el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, isComposing: true })));
  await expect(input).toHaveValue('조합중');
  await input.press('Enter');
  await expect(input).toHaveValue('');
  await expect(page.locator('div.group\\/msg', { hasText: '조합중' })).toHaveCount(1);
});

test('/pin을 내용 없이 쓰면 아무 메시지도 고정하지 않아야 한다', async ({ page }) => {
  await page.goto('/broadcast-manage/chat');
  await say(page, '/pin');
  await expect(page.getByText('일치하는 메시지가 없습니다')).toBeVisible();
  await expect(page.getByTitle('고정 해제', { exact: true })).toHaveCount(0);
});

test('/timeout의 분이 숫자가 아니면 기본 5분 타임아웃이 되어야 한다(영구 · NaN분이 되면 안 된다)', async ({ page }) => {
  await page.goto('/broadcast-manage/chat');
  await say(page, '/timeout 밤샘러 abc');
  await expect(page.getByText('밤샘러 타임아웃 5분')).toBeVisible();
  await say(page, '/user 밤샘러');
  await expect(activeBox(page)).toContainText(/타임아웃 · .*까지/);
});

test('/unmod는 매니저가 아닌 사용자의 채팅금지를 해제하지 않아야 한다', async ({ page }) => {
  await page.goto('/broadcast-manage/chat');
  // 채팅 관리에서 채팅금지 적용
  await page.getByTitle('채팅 메뉴').click();
  await page.getByRole('button', { name: /채팅 관리/ }).click();
  await page.getByPlaceholder('아이디, 닉네임').fill('밤샘러');
  await page.getByRole('button', { name: '적용' }).click();
  await page.getByLabel('뒤로').click();
  await page.getByLabel('뒤로').click();
  await say(page, '/unmod 밤샘러');
  await say(page, '/user 밤샘러');
  await expect(activeBox(page)).toContainText('채팅금지');
});

test('같은 사용자에게 같은 제재를 연달아 걸어도 한 건만 남아야 한다', async ({ page }) => {
  await page.goto('/broadcast-manage/chat');
  await say(page, '/hide 밤샘러');
  await say(page, '/hide 밤샘러');
  await say(page, '/hide 밤샘러');
  await say(page, '/user 밤샘러');
  await expect(activeBox(page).getByRole('button', { name: '해제' })).toHaveCount(1);
});

test('제재를 해제하면 운영 로그에 그 제재 종류로 한 번만 남아야 한다', async ({ page }) => {
  await page.goto('/broadcast-manage/chat');
  await say(page, '/hide 밤샘러');
  await say(page, '/user 밤샘러');
  await activeBox(page).getByRole('button', { name: '해제' }).click();
  await page.getByLabel('뒤로').click();
  await page.getByTitle('채팅 메뉴').click();
  await page.getByRole('button', { name: /운영 로그/ }).click();
  await expect(page.getByRole('button', { name: '채팅 모드', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: '숨기기', exact: true }).click();
  await expect(page.getByText('hide 해제')).toHaveCount(1);
  await expect(page.getByText('→ 밤샘러')).toHaveCount(2); // 숨기기 1건 + 해제 1건
});

test('투표를 종료하면 결과 공지가 한 번만 올라가야 한다', async ({ page }) => {
  await page.goto('/broadcast-manage/chat');
  await say(page, '/poll 오늘 뭐 할까 | 게임 | 토크');
  await say(page, '/polldelete');
  await expect(page.getByText(/투표 결과 — /)).toHaveCount(1);
});

test('한 창에서 해제한 제재가 다른 창의 동기화로 되살아나지 않아야 한다', async ({ page, context }) => {
  await page.goto('/broadcast-manage/chat');
  const other = await context.newPage();
  await other.goto('/broadcast-manage/chat');
  await say(page, '/hide 밤샘러');
  // 다른 창에도 제재가 전해졌는지 확인
  await say(other, '/user 밤샘러');
  await expect(activeBox(other)).toContainText('숨기기');
  await other.getByLabel('뒤로').click();
  // 첫 창에서 해제
  await say(page, '/user 밤샘러');
  await activeBox(page).getByRole('button', { name: '해제' }).click();
  await page.getByLabel('뒤로').click();
  // 다른 창이 행동해서 스냅샷을 보낸다
  await say(other, '다른 창에서 보낸 메시지');
  await expect(page.locator('div.group\\/msg', { hasText: '다른 창에서 보낸 메시지' })).toHaveCount(1);
  await say(page, '/user 밤샘러');
  await expect(page.getByText('적용 중인 조치')).toHaveCount(0);
  await say(other, '/user 밤샘러');
  await expect(other.getByText('적용 중인 조치')).toHaveCount(0);
});

/* ── 피드 ── */

test('계정 연령 제한이 걸려 있어도 구독자의 채팅은 들어와야 한다', async ({ page }) => {
  await page.clock.install();
  await page.goto('/broadcast-manage/chat');
  await page.getByTitle('전체 설정 열기').click();
  await page.getByRole('button', { name: /계정 연령 제한/ }).click();
  // 약 3.4년 — 구독자 방울토마토(2024-03 가입)는 이보다 짧다
  await page.getByPlaceholder('시간').fill('30000');
  await page.getByRole('button', { name: '확인' }).click();
  await page.getByLabel('뒤로').click();
  await say(page, '/clear');
  await page.clock.runFor(90_000);
  await expect(page.locator('div.group\\/msg').getByRole('button', { name: '방울토마토' }).first()).toBeVisible();
});

test('피드가 300개 상한에 닿은 뒤에도 위로 스크롤해 두면 새 메시지 개수가 보여야 한다', async ({ page }) => {
  await page.clock.install();
  await page.goto('/broadcast-manage/chat');
  await expect(chatInput(page)).toBeVisible();
  // 300슬롯 넘게 한 번에 지나가게 해 피드를 상한까지 채운다
  await page.clock.fastForward(1_000_000);
  await page.clock.runFor(1000);
  // 한꺼번에 들어온 묶음은 '새 메시지'로 쌓이므로 맨 아래로 내려 개수를 비운 뒤 시작한다
  await page.getByRole('button', { name: /새 메시지 \d+개|최신으로/ }).click();
  await expect(page.getByRole('button', { name: /새 메시지 \d+개|최신으로/ })).toHaveCount(0);
  const list = page.locator('div.overflow-y-auto.px-1\\.5');
  await list.evaluate((el) => { el.scrollTop = 0; el.dispatchEvent(new Event('scroll')); });
  // 상한에서는 오래된 것이 빠지는 만큼 들어와 목록 길이가 거의 그대로다 — 그래도 새로 들어온 만큼 세어야 한다
  for (let i = 0; i < 20; i++) await page.clock.runFor(3000);
  const label = await page.getByRole('button', { name: /새 메시지 \d+개/ }).textContent();
  expect(Number(label?.match(/\d+/)?.[0] ?? 0)).toBeGreaterThanOrEqual(10);
});

test('Q&A가 열린 동안 한꺼번에 들어온 메시지 속 질문도 모두 모여야 한다', async ({ page }) => {
  await page.clock.install();
  await page.goto('/broadcast-manage/chat');
  await say(page, '/qna on');
  await expect(page.getByText('Q&A 진행 중')).toBeVisible();
  // 탭이 잠시 멈췄다 돌아온 것처럼 28슬롯(풀 한 바퀴)을 한 번에 지나가게 한다
  await page.clock.fastForward(84_000);
  await page.clock.runFor(1000);
  await expect.poll(async () => Number((await page.getByText(/질문 \d+개 대기/).textContent())?.match(/\d+/)?.[0] ?? 0)).toBeGreaterThanOrEqual(3);
});

/* ── 메뉴 · 키보드 ── */

test('보기 메뉴는 Esc와 바깥 누르기로 닫혀야 한다', async ({ page }) => {
  await page.goto('/broadcast-manage/chat');
  const btn = page.getByRole('button', { name: '주요 채팅', exact: true });
  await btn.click();
  await expect(btn).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByText('모든 메시지가 표시됩니다.')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByText('모든 메시지가 표시됩니다.')).toHaveCount(0);
  await btn.click();
  await expect(page.getByText('모든 메시지가 표시됩니다.')).toBeVisible();
  await page.mouse.click(5, 400);
  await expect(page.getByText('모든 메시지가 표시됩니다.')).toHaveCount(0);
});

test('메시지 더보기 메뉴는 Esc로 닫혀야 한다', async ({ page }) => {
  await page.goto('/broadcast-manage/chat');
  const row = page.locator('div.group\\/msg', { has: page.locator('[data-msg-more]') }).last();
  await row.hover();
  await row.locator('[data-msg-more]').click();
  await expect(page.getByRole('button', { name: '사용자 카드' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: '사용자 카드' })).toHaveCount(0);
});

test('버튼을 누른 뒤에도 c 키로 입력칸에 가고, 입력칸에서 친 c는 글자로 들어가야 한다', async ({ page }) => {
  await page.goto('/broadcast-manage/chat');
  // 마우스로 누른 버튼에는 포커스가 남는다 → 그래도 c 키는 시청자 채팅처럼 입력칸으로 간다
  await page.getByTitle('참가자', { exact: true }).focus();
  await page.keyboard.press('Escape');
  await page.getByTitle('참가자', { exact: true }).focus();
  await page.keyboard.press('c');
  await expect(chatInput(page)).toBeFocused();
  await page.keyboard.press('c');
  await expect(chatInput(page)).toHaveValue('c');
});

test('답장 취소 버튼에는 이름이 있어야 한다', async ({ page }) => {
  await page.goto('/broadcast-manage/chat');
  const row = page.locator('div.group\\/msg', { has: page.locator('[data-msg-more]') }).last();
  await row.hover();
  await row.locator('[data-msg-more]').click();
  await page.getByRole('button', { name: '답장', exact: true }).click();
  await page.getByRole('button', { name: '답장 취소' }).click();
  await expect(page.getByText('↩ 답장')).toHaveCount(0);
});

/* ── 시트 ── */

test('짧은 공지의 미리보기에는 말줄임표가 붙지 않아야 한다', async ({ page }) => {
  await page.goto('/broadcast-manage/chat');
  await say(page, '/notice 짧은 공지');
  await page.getByTitle('시청자와 소통하기 — 투표 · Q&A · 공지').click();
  await expect(page.getByText('"짧은 공지"', { exact: true })).toBeVisible();
});

test('/notice를 내용 없이 쓰면 빈 공지를 켜지 않고 공지 편집을 열어야 한다', async ({ page }) => {
  await page.goto('/broadcast-manage/chat');
  await say(page, '/notice');
  await expect(page.getByText('스트리머 공지')).toBeVisible();
  await expect(page.getByPlaceholder('공지 내용을 입력해 주세요.')).toBeVisible();
});

test('제재 내역 CSV는 사유에 쉼표가 있어도 열이 깨지지 않아야 한다', async ({ page }) => {
  await page.goto('/broadcast-manage/chat');
  await say(page, '/user 밤샘러');
  await page.getByPlaceholder('사유 (선택) — 로그에 남습니다').fill('도배, 광고');
  await page.getByRole('button', { name: '숨기기', exact: true }).click();
  await page.getByTitle('채팅 메뉴').click();
  await page.getByRole('button', { name: /채팅 관리/ }).click();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByTitle('제재 내역 CSV').click()]);
  const text = (await (await import('node:fs/promises')).readFile(await dl.path())).toString('utf8');
  const line = text.split('\n').find((l) => l.startsWith('hide,'))!;
  expect(line.endsWith('"도배, 광고"')).toBe(true);
});

test('방송 관리 화면의 채팅 토스트는 채팅 패널 안에 떠야 한다', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.goto('/broadcast-manage');
  const input = chatInput(page);
  await input.scrollIntoViewIfNeeded();
  await input.fill('/unpin');
  await input.press('Enter');
  const toast = page.getByText('고정을 해제했습니다');
  await expect(toast).toBeVisible();
  const tb = (await toast.boundingBox())!;
  const ib = (await input.locator('xpath=ancestor::div[contains(@class,"flex-col")][1]').boundingBox())!;
  // 토스트 가운데가 채팅 패널 안에 있어야 한다(예전에는 화면 밖 위쪽에 떴다)
  const cx = tb.x + tb.width / 2, cy = tb.y + tb.height / 2;
  expect(cx).toBeGreaterThan(ib.x);
  expect(cx).toBeLessThan(ib.x + ib.width);
  expect(cy).toBeGreaterThan(ib.y);
  expect(cy).toBeLessThan(ib.y + ib.height);
});
