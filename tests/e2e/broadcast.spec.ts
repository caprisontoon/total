import { test, expect } from '@playwright/test';

// 라이브 방송 — 방송 관리(/broadcast-manage) · 방송 설정(/broadcast-settings) · 방송 분석(/broadcast-analytics) 회귀 테스트

test.beforeEach(async ({ page }) => {
  // 크리에이터 채팅은 창끼리 동기화하므로 이전 저장값이 남지 않게 비운다
  await page.addInitScript(() => { try { localStorage.clear(); sessionStorage.clear(); } catch { /* 무시 */ } });
});

/* ── 방송 관리 ── */

test('채팅 참여를 사용 안 함으로 고르기만 하고 저장하지 않으면 채팅 피드는 계속 들어와야 한다', async ({ page }) => {
  await page.clock.install();
  await page.goto('/broadcast-manage');
  const rows = page.locator('[data-msg-more]');
  await expect(rows.first()).toBeAttached();
  // '채팅 참여' 칸의 '사용 안 함'(슬로우 모드에도 같은 이름 버튼이 있어 첫 번째를 고른다)
  await page.getByRole('button', { name: '사용 안 함' }).first().click();
  await expect(page.getByText('저장하지 않은 변경')).toBeVisible();
  const before = await page.locator('[data-msg-more]').count();
  await page.clock.runFor(30_000);
  await expect.poll(() => page.locator('[data-msg-more]').count()).toBeGreaterThan(before);
});

test('태그 입력에서 한글 조합 중 Enter는 태그를 추가하지 않고, 조합이 끝난 Enter만 한 번 추가해야 한다', async ({ page }) => {
  await page.goto('/broadcast-manage');
  const input = page.getByPlaceholder('태그 추가');
  await input.fill('먹방');
  // 조합 중 Enter (Chrome은 조합 확정용 keydown을 isComposing=true로 한 번 더 보낸다)
  await input.evaluate((el) => el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, isComposing: true })));
  await expect(page.getByText('#먹방', { exact: true })).toHaveCount(0);
  await expect(input).toHaveValue('먹방');
  await input.press('Enter');
  await expect(page.getByText('#먹방', { exact: true })).toHaveCount(1);
});

test('태그 삭제 버튼에는 어떤 태그를 지우는지 이름이 있어야 한다', async ({ page }) => {
  await page.goto('/broadcast-manage');
  await page.getByRole('button', { name: '#엑셀방송 태그 삭제' }).click();
  await expect(page.getByText('#엑셀방송', { exact: true })).toHaveCount(0);
});

test('썸네일 파일을 고른 뒤에는 파일 입력이 비워져 같은 파일을 다시 고를 수 있어야 한다', async ({ page }) => {
  await page.goto('/broadcast-manage');
  const file = page.locator('input[type="file"]');
  // 1×1 PNG
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
  await file.setInputFiles({ name: 'thumb.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByRole('button', { name: '썸네일 이미지 업로드' }).getByRole('img', { name: '썸네일' })).toBeVisible();
  await expect(file).toHaveValue('');
  await page.getByRole('button', { name: '자동 캡처로 되돌리기' }).click();
  await file.setInputFiles({ name: 'thumb.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByRole('button', { name: '썸네일 이미지 업로드' }).getByRole('img', { name: '썸네일' })).toBeVisible();
});

/* ── 방송 설정 ── */

test('서버 주소를 복사하고 1초 뒤 스트림키를 복사하면 키의 복사됨 표시가 1.5초 동안 유지되어야 한다', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.clock.install();
  await page.goto('/broadcast-settings');
  const server = page.getByRole('button', { name: '복사' }).nth(0);
  const key = page.getByRole('button', { name: '복사' }).nth(1);
  await server.click();
  await expect(page.getByRole('button', { name: '복사됨' })).toHaveCount(1);
  await page.clock.runFor(1000);
  await key.click();
  await expect(page.getByTitle('키를 화면에 노출하지 않고 복사합니다')).toHaveText(/복사됨/);
  await page.clock.runFor(700);
  await expect(page.getByTitle('키를 화면에 노출하지 않고 복사합니다')).toHaveText(/복사됨/);
  await page.clock.runFor(1000);
  await expect(page.getByTitle('키를 화면에 노출하지 않고 복사합니다')).toHaveText(/^\s*복사\s*$/);
});

test('스트림키를 표시한 채 재발급하면 자동 숨김 카운트다운이 10초부터 다시 시작해야 한다', async ({ page }) => {
  await page.clock.install();
  await page.goto('/broadcast-settings');
  await page.getByRole('button', { name: '오프라인', exact: true }).click();
  await page.getByRole('button', { name: '표시' }).click();
  await expect(page.getByText('10초 후 자동 숨김')).toBeVisible();
  await page.clock.runFor(4000);
  await expect(page.getByText('6초 후 자동 숨김')).toBeVisible();
  await page.getByTitle('기존 키는 즉시 무효화됩니다').click();
  await page.locator('div.fixed.inset-0').getByRole('button', { name: '재발급' }).click();
  await expect(page.getByText('10초 후 자동 숨김')).toBeVisible();
  await page.clock.runFor(10_000);
  await expect(page.getByText('기본 숨김')).toBeVisible();
});

test('스트림키 재발급 확인 창은 Esc로 닫혀야 한다', async ({ page }) => {
  await page.goto('/broadcast-settings');
  await page.getByRole('button', { name: '오프라인', exact: true }).click();
  await page.getByTitle('기존 키는 즉시 무효화됩니다').click();
  await expect(page.getByText('스트림키를 재발급할까요?')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByText('스트림키를 재발급할까요?')).toHaveCount(0);
});

/* ── 방송 분석 ── */

test('최근 7일을 골라 CSV를 내보내면 파일 이름에 그 기간이 들어가야 한다', async ({ page }) => {
  await page.goto('/broadcast-analytics');
  await page.getByRole('button', { name: '최근 7일' }).click();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'CSV 내보내기' }).click()]);
  expect(dl.suggestedFilename()).toBe('toonation-broadcast-analytics_2026-09-09_2026-09-16.csv');
});

test('고른 회차가 기간 필터로 목록에서 빠지면 상세에는 목록의 첫 회차가 보여야 한다', async ({ page }) => {
  await page.goto('/broadcast-analytics');
  await page.getByRole('button', { name: '최근 90일' }).click();
  await page.locator('tbody tr', { hasText: '심야 토크' }).click();
  await expect(page.getByRole('heading', { level: 3, name: '심야 토크' })).toBeVisible();
  await page.getByRole('button', { name: '최근 7일' }).click();
  await expect(page.getByRole('heading', { level: 3, name: '심야 토크' })).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 3, name: '오늘도 겜방 ㅎㅎ' })).toBeVisible();
});

test('토스트를 연달아 띄우면 뒤 토스트가 2초 동안 유지되어야 한다', async ({ page }) => {
  await page.clock.install();
  await page.goto('/broadcast-analytics');
  await page.getByRole('link', { name: '지표 용어집' }).click();
  await page.clock.runFor(1500);
  await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'CSV 내보내기' }).click()]);
  await expect(page.getByText(/CSV로 내보냈습니다/)).toBeVisible();
  await page.clock.runFor(1000);
  await expect(page.getByText(/CSV로 내보냈습니다/)).toBeVisible();
  await page.clock.runFor(1200);
  await expect(page.getByText(/CSV로 내보냈습니다/)).toHaveCount(0);
});

test('정렬 중인 열 머리에는 정렬 방향(aria-sort)이 있어야 한다', async ({ page }) => {
  await page.goto('/broadcast-analytics');
  const dateTh = page.getByRole('columnheader', { name: /방송 일시/ });
  await expect(dateTh).toHaveAttribute('aria-sort', 'descending');
  await dateTh.getByRole('button').click();
  await expect(dateTh).toHaveAttribute('aria-sort', 'ascending');
  await expect(page.getByRole('columnheader', { name: /최고/ })).toHaveAttribute('aria-sort', 'none');
});

test('채팅 참여를 사용 안 함으로 저장하면 채팅 패널에 채팅 꺼짐 표시가 나오고 입력이 잠겨야 한다', async ({ page }) => {
  await page.goto('/broadcast-manage');
  await page.getByRole('button', { name: '사용 안 함', exact: true }).first().click();
  await page.getByRole('button', { name: '저장', exact: true }).click();
  await expect(page.getByText('채팅 꺼짐', { exact: true })).toBeVisible();
  await expect(page.getByText('채팅 사용 안 함 — 시청자는 채팅할 수 없어요')).toBeVisible();
  const input = page.getByRole('textbox', { name: '채팅 입력' });
  await expect(input).toBeDisabled();
  await expect(input).toHaveAttribute('placeholder', '채팅이 꺼져 있어요');
});

test('채팅을 끈 채 연 채팅 팝업도 채팅 꺼짐으로 보여야 한다', async ({ page }) => {
  await page.goto('/broadcast-manage/chat?channel=ym&status=live&chat=off');
  await expect(page.getByText('채팅 꺼짐', { exact: true })).toBeVisible();
  await expect(page.getByRole('textbox', { name: '채팅 입력' })).toBeDisabled();
});
