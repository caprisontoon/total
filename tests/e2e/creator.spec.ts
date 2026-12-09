import { test, expect } from '@playwright/test';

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
