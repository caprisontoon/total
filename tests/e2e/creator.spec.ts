import { test, expect, type Page } from '@playwright/test';

// 크리에이터 페이지(/creator) 회귀 테스트

test('영상 창은 Esc로 닫혀야 한다', async ({ page }) => {
  await page.goto('/creator');
  await page.getByRole('button', { name: '채널 영상' }).click();
  // 외부 썸네일이 안 불러와질 수 있어 제목을 눌러 연다
  await page.locator('h3').first().click();
  const close = page.getByRole('button', { name: '닫기' });
  await expect(close).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(close).toBeHidden();
});

test('프로필 메뉴는 키보드 포커스로도 열려야 한다', async ({ page }) => {
  await page.goto('/creator');
  const item = page.getByRole('button', { name: '크리에이터 스튜디오' });
  await expect(item).toBeHidden();
  await page.getByRole('button', { name: '크리에이터 님' }).focus();
  await expect(item).toBeVisible();
});

test('어두운 테마 스위치는 켜짐 상태를 화면 낭독기에 알려야 한다', async ({ page }) => {
  await page.goto('/creator');
  const sw = page.getByRole('switch', { name: '어두운 테마' });
  await expect(sw).toHaveAttribute('aria-checked', 'false');
  await sw.click();
  await expect(sw).toHaveAttribute('aria-checked', 'true');
});

test('아이콘만 있는 버튼과 스위치에는 화면 낭독용 이름이 있어야 한다', async ({ page }) => {
  await page.goto('/creator');
  await expect(page.getByRole('button', { name: '메뉴', exact: true })).toHaveCount(1);
  await expect(page.getByRole('switch', { name: '시청모드' })).toHaveCount(1);
  await expect(page.getByRole('switch', { name: '프로필 숨기기' })).toHaveCount(1);
});

test('어두운 테마에서 헤더의 크리에이터 님 글자가 배경에 묻히지 않아야 한다', async ({ page }) => {
  await page.goto('/creator');
  await page.getByRole('switch', { name: '어두운 테마' }).click();
  const color = await page.locator('header').getByText('크리에이터 님').evaluate((el) => getComputedStyle(el).color);
  // 검정(rgb(0, 0, 0))이면 어두운 배경(#181a20)에서 거의 안 보인다
  expect(color).not.toBe('rgb(0, 0, 0)');
});

/* ── 좁은 화면 (결정 11-1) ── */

const hasHScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

test('휴대폰 너비에서는 사이드바를 햄버거 서랍으로 열고 Esc·덮개로 닫을 수 있어야 한다', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/creator');
  const sidebar = page.getByRole('complementary', { name: '메뉴' });
  const opener = page.getByRole('button', { name: '메뉴 열기' });
  await expect(sidebar).toBeHidden();
  await opener.click();
  await expect(sidebar).toBeVisible();
  // 서랍 안에서도 테마를 바꿀 수 있다
  await expect(sidebar.getByRole('switch', { name: '어두운 테마' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sidebar).toBeHidden();
  await expect(opener).toBeFocused();
  await opener.click();
  await page.mouse.click(340, 400); // 덮개
  await expect(sidebar).toBeHidden();
});

test('휴대폰 너비에서 후원 폼과 채널 헤더가 화면 안에 들어가야 한다', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/creator');
  expect(await hasHScroll(page)).toBe(false);
  // 이름표가 입력칸 위로 올라가 입력칸이 넉넉하다 (예전에는 70px 남짓)
  expect((await page.getByLabel('후원금액').boundingBox())!.width).toBeGreaterThan(280);
  expect((await page.getByLabel('이름').boundingBox())!.width).toBeGreaterThan(150);
  const donate = (await page.getByRole('button', { name: 'YM상사님에게 후원하기' }).boundingBox())!;
  expect(donate.x + donate.width).toBeLessThanOrEqual(360);
  // 헤더 버튼은 화면 안에 있고, 채널 이름이 잘리지 않는다
  for (const name of ['LIVE 시청', '즐겨찾기', '크리에이터 님']) {
    const box = (await page.locator('header').getByRole('button', { name, exact: true }).boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(360);
  }
  await expect(page.getByRole('heading', { name: 'YM상사' })).toBeInViewport({ ratio: 1 });
});

test('넓은 화면(1280px)에서는 햄버거 없이 사이드바와 칭호·받은후원내역 버튼이 보여야 한다', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/creator');
  await expect(page.getByRole('complementary', { name: '메뉴' })).toBeVisible();
  await expect(page.getByRole('button', { name: '메뉴 열기' })).toBeHidden();
  await expect(page.getByRole('button', { name: '받은후원내역' })).toBeVisible();
  await expect(page.getByRole('button', { name: /칭호/ })).toBeVisible();
});
