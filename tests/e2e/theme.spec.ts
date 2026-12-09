import { test, expect } from '@playwright/test';

// 화면 테마(결정 1-1)와 PC 전용 화면 안내(결정 11-1) 회귀 테스트

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { try { if (!sessionStorage.getItem('__init')) { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem('__init', '1'); } } catch { /* 무시 */ } });
});

const isDark = (page: import('@playwright/test').Page) => page.evaluate(() => document.documentElement.classList.contains('dark'));

test('크리에이터 페이지에서 켠 어두운 테마가 시청 화면·대시보드에도 이어지고 새로고침해도 남아야 한다', async ({ page }) => {
  await page.goto('/creator');
  expect(await isDark(page)).toBe(false);
  await page.getByRole('switch', { name: '어두운 테마' }).click();
  expect(await isDark(page)).toBe(true);
  await page.goto('/live');
  expect(await isDark(page)).toBe(true);
  await expect(page.getByRole('switch', { name: '어두운 테마' })).toHaveAttribute('aria-checked', 'true');
  await page.reload();
  expect(await isDark(page)).toBe(true);
  await page.goto('/dashboard');
  expect(await isDark(page)).toBe(true);
});

test('대시보드 헤더의 다크 모드 버튼으로 테마를 바꿀 수 있어야 한다', async ({ page }) => {
  await page.goto('/dashboard');
  const btn = page.getByRole('button', { name: '다크 모드' });
  await btn.click();
  expect(await isDark(page)).toBe(true);
  await btn.click();
  expect(await isDark(page)).toBe(false);
});

test('관리자 화면은 다크 테마여도 라이트로 보이고, 나가면 다크로 돌아와야 한다', async ({ page }) => {
  await page.goto('/dashboard');
  await page.getByRole('button', { name: '다크 모드' }).click();
  await page.goto('/admin?menu=live');
  expect(await isDark(page)).toBe(false);
  await page.goBack();
  await expect.poll(() => isDark(page)).toBe(true);
});

test('저장한 테마가 없으면 OS 설정(어두운 모드)을 따라야 한다', async ({ browser }) => {
  const ctx = await browser.newContext({ colorScheme: 'dark' });
  const page = await ctx.newPage();
  await page.goto(test.info().project.use.baseURL + '/live');
  expect(await isDark(page)).toBe(true);
  await ctx.close();
});

test('PC 전용 화면은 좁은 창에서 안내 띠를 보이고, 닫으면 다른 화면으로 가도 다시 뜨지 않아야 한다', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 800 });
  await page.goto('/dashboard');
  const notice = page.getByRole('status').filter({ hasText: 'PC(1,024px 이상)' });
  await expect(notice).toBeVisible();
  await page.getByRole('button', { name: '안내 닫기' }).click();
  await expect(notice).toHaveCount(0);
  await page.goto('/broadcast-manage');
  await expect(page.getByText('PC(1,024px 이상)')).toHaveCount(0);
});

test('넓은 창과 시청 화면에서는 PC 안내 띠가 나오지 않아야 한다', async ({ page }) => {
  await page.goto('/dashboard'); // 기본 1280px
  await expect(page.getByText(/PC\(1,024px 이상\)/)).toHaveCount(0);
  await page.setViewportSize({ width: 400, height: 800 });
  await page.goto('/live');
  await expect(page.getByText(/PC\(/)).toHaveCount(0);
});
