import { test, expect } from '@playwright/test';

// 대시보드 셸 · 통합 알림창(/dashboard) 회귀 테스트

test('모바일에서 사이드바 메뉴로 화면을 옮기면 사이드바가 닫혀야 한다', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/dashboard');
  await page.getByRole('button', { name: '메뉴 열기' }).click();
  const overlay = page.locator('div.fixed.inset-0.z-20');
  await expect(overlay).toHaveCount(1);
  await page.getByRole('button', { name: '방송 관리' }).click();
  await expect(page).toHaveURL(/\/broadcast-manage$/);
  await expect(overlay).toHaveCount(0);
});

test('프리셋 사용 스위치를 끄면 그룹을 바꿨다 돌아와도 꺼진 채로 남아야 한다', async ({ page }) => {
  await page.goto('/dashboard');
  const sw = page.getByRole('switch', { name: '1번 프리셋 사용' });
  await expect(sw).toBeChecked();
  await sw.locator('xpath=..').click(); // 눈에 보이는 스위치(label)를 누른다
  await expect(sw).not.toBeChecked();
  // 다른 그룹으로 갔다가 돌아오기
  await page.getByRole('button', { name: '크루 후원 - A 그룹' }).click();
  await page.getByText('토크 방송').click();
  await page.getByRole('button', { name: '토크 방송' }).click();
  await page.getByText('크루 후원 - A 그룹').click();
  await expect(page.getByRole('switch', { name: '1번 프리셋 사용' })).not.toBeChecked();
});

test('중간 프리셋을 지우고 추가해도 프리셋 이름이 겹치지 않아야 한다', async ({ page }) => {
  await page.goto('/dashboard');
  await page.getByTitle('프리셋 삭제').nth(1).click(); // 2번 프리셋 삭제
  await page.getByRole('button', { name: '프리셋 추가' }).click();
  await expect(page.getByText('3번 프리셋', { exact: true })).toHaveCount(1);
  await expect(page.getByText('4번 프리셋', { exact: true })).toHaveCount(1);
});

test('그룹 드롭다운은 Esc나 바깥 클릭으로 닫혀야 한다', async ({ page }) => {
  await page.goto('/dashboard');
  const trigger = page.getByRole('button', { name: '크루 후원 - A 그룹' });
  const choose = page.getByRole('button', { name: '선택', exact: true });
  await trigger.click();
  await expect(choose).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(choose).toBeHidden();
  await trigger.click();
  await expect(choose).toBeVisible();
  await page.getByRole('heading', { name: '기본 설정' }).click();
  await expect(choose).toBeHidden();
});

test('그룹 관리 창은 Esc로 닫혀야 한다', async ({ page }) => {
  await page.goto('/dashboard');
  await page.getByRole('button', { name: '그룹 관리' }).click();
  const title = page.getByRole('heading', { name: '프리셋 그룹 관리' });
  await expect(title).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(title).toBeHidden();
});

test('그룹 이름을 고칠 때 한글 조합 중 Enter로는 저장되지 않아야 한다', async ({ page }) => {
  await page.goto('/dashboard');
  await page.getByRole('button', { name: '그룹 관리' }).click();
  await page.getByRole('button', { name: '그룹 이름 수정' }).first().click();
  const input = page.locator('input[type="text"][class*="border-b"]');
  await input.fill('토크 방송 새이름');
  await input.dispatchEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true });
  await expect(input).toBeVisible(); // 조합 중 Enter → 아직 편집 중
  await input.press('Enter');
  await expect(input).toBeHidden();
  await expect(page.getByText('토크 방송 새이름')).toBeVisible();
});

test('통합 알림 URL은 키보드 포커스로도 보여야 한다', async ({ page }) => {
  await page.goto('/dashboard');
  const cover = page.getByText('마우스 오버하여 URL 확인').locator('xpath=..');
  await expect(cover).toHaveCSS('opacity', '1');
  await page.getByRole('button', { name: '복사', exact: true }).first().focus();
  await expect(cover).toHaveCSS('opacity', '0');
});

test('프로필 메뉴는 키보드 포커스로도 열려야 한다', async ({ page }) => {
  await page.goto('/dashboard');
  const item = page.getByRole('button', { name: '도네이터 후원페이지' });
  await expect(item).toBeHidden();
  await page.getByRole('button', { name: '크리에이터 님' }).focus();
  await expect(item).toBeVisible();
});

test('클립보드를 쓸 수 없는 환경에서 URL 복사를 눌러도 오류가 나지 않고 복사됨으로 바뀌지 않아야 한다', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
  });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/dashboard');
  await page.locator('div.group').filter({ has: page.getByText('마우스 오버하여 URL 확인') }).hover();
  await page.getByRole('button', { name: '복사', exact: true }).first().click();
  // 복사하지 못했으므로 '복사됨'으로 바뀌지 않는다
  await expect(page.getByRole('button', { name: '복사', exact: true }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: '복사됨' })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('URL 복사를 연달아 누르면 마지막으로 누른 때부터 2초 동안 복사됨이 보여야 한다', async ({ page }) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.clock.install();
  await page.goto('/dashboard');
  await page.locator('div.group').filter({ has: page.getByText('마우스 오버하여 URL 확인') }).hover();
  const pcCopy = page.getByRole('button', { name: /^(복사|복사됨)$/ }).first();
  await pcCopy.click();
  await page.clock.runFor(1500);
  await pcCopy.click();
  await page.clock.runFor(1000);
  await expect(pcCopy).toHaveText('복사됨');
  await page.clock.runFor(1100);
  await expect(pcCopy).toHaveText('복사');
});

test('lg에서 미리보기를 닫은 뒤 창을 좁히면 미리보기가 다시 보여야 한다', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/dashboard');
  const testBtn = page.getByRole('button', { name: '후원 테스트' });
  await page.getByTitle('미리보기 닫기').click();
  await expect(testBtn).toBeHidden();
  await page.setViewportSize({ width: 800, height: 900 });
  await expect(testBtn).toBeVisible();
});

test('아이콘만 있는 버튼과 이미지에는 화면 낭독용 이름이 있어야 한다', async ({ page }) => {
  await page.goto('/dashboard');
  for (const name of ['사이드바 접기', '다크 모드', '알림', '이미지 삭제', '이미지 추가', '효과음 삭제', '효과음 재생', '효과음 추가']) {
    await expect(page.getByRole('button', { name, exact: true })).toHaveCount(1);
  }
  await expect(page.getByRole('textbox', { name: '검색' })).toHaveCount(1);
  await expect(page.getByRole('img', { name: '알림 이미지' })).toHaveCount(1);
  await expect(page.getByRole('img', { name: '미리보기 캐릭터' })).toHaveCount(1);
  await expect(page.getByRole('switch', { name: '알림 표시' })).toHaveCount(1);
  await page.getByRole('button', { name: '그룹 관리' }).click();
  await expect(page.getByRole('button', { name: '닫기', exact: true })).toHaveCount(1);
  await expect(page.getByRole('button', { name: '그룹 삭제' })).toHaveCount(4);
});

test('태블릿 너비(1024)에서도 방송 화면 제목이 한 줄로 보이고 관리자 버튼이 검색칸에 가리지 않아야 한다', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  for (const [path, title] of [['/broadcast-manage', '방송 관리'], ['/broadcast-settings', '방송 설정'], ['/broadcast-analytics', '방송 분석']]) {
    await page.goto(path);
    const h1 = page.getByRole('heading', { level: 1, name: title });
    const box = (await h1.boundingBox())!;
    expect(box.height).toBeLessThan(40); // 한 글자씩 세로로 꺾이면 몇 배로 높아진다
    const btn = (await page.getByRole('button', { name: /방송 관리자 페이지/ }).boundingBox())!;
    const search = (await page.getByRole('textbox', { name: '검색', exact: true }).boundingBox())!;
    expect(btn.x + btn.width).toBeLessThanOrEqual(search.x);
  }
});
