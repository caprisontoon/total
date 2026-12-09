import { test, expect, type Page } from '@playwright/test';

// 방송용 데스크톱(/desktop/broadcast) · 시청용 데스크톱(/desktop/watch) 회귀 테스트.

async function blockExternal(page: Page) {
  await page.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), (route) => route.abort());
}

test.beforeEach(async ({ page }) => {
  await blockExternal(page);
});

test('방송용: 녹화 · 리플레이 버튼에 아이콘이 그려져야 한다', async ({ page }) => {
  await page.goto('/desktop/broadcast');
  await expect(page.getByRole('button', { name: '녹화' }).locator('svg')).toHaveCount(1);
  await expect(page.getByRole('button', { name: '리플레이' }).locator('svg')).toHaveCount(1);
});

test('방송용: 아이콘만 있는 버튼(전환 · 독 도구)에 이름이 있어야 한다', async ({ page }) => {
  await page.goto('/desktop/broadcast');
  await expect(page.getByRole('button', { name: '전환', exact: true })).toBeVisible();
  for (const name of ['추가', '제거', '위로 이동', '설정', '잠금', '삭제']) {
    await expect(page.locator(`button[aria-label="${name}"]`)).toHaveCount(2); // 장면 · 소스 독 ('설정'은 왼쪽 레일에도 있어 aria-label로 센다)
  }
});

test('시청용: 다른 방으로 바꾸면 랭킹 탭이 처음(방송)으로 돌아가야 한다', async ({ page }) => {
  await page.goto('/desktop/watch');
  await page.getByRole('button').filter({ hasText: '엑셀 방송 | 오늘 목표 300만원 가보자!' }).click();
  // 랭킹 탭 줄 ('방송'은 제목 줄의 앱 전환 버튼과 이름이 같아 '엑셀방송 랭킹' 칸 안에서 찾는다)
  const rankBox = page.locator('div.border-t').filter({ hasText: '엑셀방송 랭킹' });
  const rankTab = (t: string) => rankBox.getByRole('button', { name: t, exact: true });
  await rankTab('주').click();
  await expect(rankTab('주')).toHaveClass(/text-\[#062631\]/);
  // 다중 시청 칸에서 두 번째 방으로 바꾼다
  await page.getByRole('button', { name: '게임왕TV', exact: true }).click();
  await expect(page.getByText('롤 챌린저 랭크 올리기 🎮').first()).toBeVisible();
  await expect(rankTab('방송')).toHaveClass(/text-\[#062631\]/);
  await expect(rankTab('주')).not.toHaveClass(/text-\[#062631\]/);
});

test('시청용: 아이콘만 있는 버튼(알림 · 보내기 · 다중 시청 추가)에 이름이 있어야 한다', async ({ page }) => {
  await page.goto('/desktop/watch');
  await expect(page.getByRole('button', { name: '알림' })).toBeVisible();
  await page.getByRole('button').filter({ hasText: '엑셀 방송 | 오늘 목표 300만원 가보자!' }).click();
  await expect(page.getByRole('button', { name: '보내기' })).toBeVisible();
  await expect(page.getByRole('button', { name: '다중 시청 추가' })).toBeVisible();
});
