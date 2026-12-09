import { test, expect } from '@playwright/test';

// 전체 화면 위젯 스튜디오(/) 회귀 테스트

test('레이어를 끌어 목록 밖이나 자기 자리에 놓아도 반투명 표시가 남지 않아야 한다', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '레이어' }).click();
  const row = page.locator('div[draggable="true"]').filter({ hasText: '채팅창' });
  // 목록 밖(캔버스 영역)에 놓기
  await row.dragTo(page.locator('main'));
  await expect(row).not.toHaveClass(/opacity-50/);
  // 자기 자리에 놓기
  await row.dragTo(row);
  await expect(row).not.toHaveClass(/opacity-50/);
});

test('스튜디오를 떠나면 <html>의 다크 클래스가 다른 화면에 남지 않아야 한다', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('theme', 'dark'));
  await page.goto('/');
  await expect(page.locator('html')).toHaveClass(/dark/);
  // 로고 버튼 → /dashboard (같은 탭 SPA 이동)
  await page.getByRole('button', { name: '투네이션' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.locator('html')).not.toHaveClass(/dark/);
});

test('효과음 볼륨 슬라이더를 움직이면 % 표시도 바뀌어야 한다', async ({ page }) => {
  await page.goto('/');
  const slider = page.getByRole('slider', { name: '효과음 볼륨' });
  await expect(page.getByText('50%', { exact: true })).toBeVisible();
  await slider.fill('80');
  await expect(page.getByText('80%', { exact: true })).toBeVisible();
});

test('텍스트 애니메이션을 다른 값으로 고를 수 있어야 한다', async ({ page }) => {
  await page.goto('/');
  const select = page.locator('select').filter({ has: page.locator('option[value="Wiggle"]') });
  await expect(select).toHaveValue('Pulse');
  await select.selectOption('Wave');
  await expect(select).toHaveValue('Wave');
});

test('너비를 비우거나 20보다 작게 넣으면 입력을 마칠 때 최소 20으로 맞춰져야 한다', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '위치 및 크기 (Transform)' }).click();
  const width = page.locator('label:has-text("너비 (Width)") + input');
  await expect(width).toHaveValue('640');
  // 빈칸은 무시 → 입력을 마치면 원래 값이 돌아온다
  await width.fill('');
  await width.blur();
  await expect(width).toHaveValue('640');
  // 0·음수·20 미만은 입력을 마치면 20
  await width.fill('-5');
  await width.blur();
  await expect(width).toHaveValue('20');
});

test('최소 후원 캐시에는 음수가 들어가지 않아야 한다', async ({ page }) => {
  await page.goto('/');
  const amount = page.locator('label:has-text("최소 후원 캐시") + div input');
  await amount.fill('-500');
  await expect(amount).toHaveValue('0');
});

test('클립보드를 쓸 수 없는 환경에서 URL 복사를 눌러도 오류가 나지 않아야 한다', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
  });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.getByRole('button', { name: 'URL 복사' }).hover();
  await page.getByRole('button', { name: '복사', exact: true }).first().click();
  await expect(page.getByRole('button', { name: '복사됨' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('URL 복사를 연달아 누르면 마지막으로 누른 때부터 2초 동안 복사됨이 보여야 한다', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('button', { name: 'URL 복사' }).hover();
  const pcCopy = page.getByRole('button', { name: /^(복사|복사됨)$/ }).first();
  await pcCopy.click();
  await page.clock.runFor(1500);
  await pcCopy.click();
  await page.clock.runFor(1000); // 첫 클릭 기준 2.5초 — 앞 타이머가 지우면 안 된다
  await expect(pcCopy).toHaveText('복사됨');
  await page.clock.runFor(1100); // 두 번째 클릭 기준 2.1초
  await expect(pcCopy).toHaveText('복사');
});

test('URL 복사 패널은 키보드 포커스로도 열려야 한다', async ({ page }) => {
  await page.goto('/');
  const copy = page.getByRole('button', { name: '복사', exact: true }).first();
  await expect(copy).toBeHidden();
  await page.getByRole('button', { name: 'URL 복사' }).focus();
  await expect(copy).toBeVisible();
});

test('프리셋 그룹이 하나뿐이면 삭제할 때 최소 1개 안내가 떠야 한다', async ({ page }) => {
  await page.goto('/');
  let message = '';
  page.once('dialog', (d) => { message = d.message(); d.dismiss(); });
  await page.getByTitle('현재 테마 삭제').click();
  await expect.poll(() => message).toBe('최소 1개의 프리셋 그룹이 필요합니다.');
});

test('아이콘만 있는 버튼과 스위치에는 화면 낭독용 이름이 있어야 한다', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: '금액 구간 삭제' })).toHaveCount(1);
  await expect(page.getByRole('button', { name: '효과음 재생' })).toHaveCount(1);
  await expect(page.getByRole('button', { name: '왼쪽 정렬' })).toHaveCount(1);
  await expect(page.getByRole('button', { name: '가운데 정렬' })).toHaveCount(1);
  await expect(page.getByRole('button', { name: '오른쪽 정렬' })).toHaveCount(1);
  await expect(page.getByRole('switch', { name: '위젯 사용하기 (PC)' })).toHaveCount(1);
  await page.getByRole('button', { name: '레이어' }).click();
  await expect(page.getByRole('button', { name: '보이기' })).toHaveCount(19);
});
