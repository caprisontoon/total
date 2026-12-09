import { test, expect, type Page } from '@playwright/test';

// 시청 홈(/live) · 채널(/live/:channelId) · 시청 셸(ViewerShell) 회귀 테스트.
// 외부 이미지(picsum 등)는 테스트 환경에서 막혀 있을 수 있어 localhost 밖 요청은 모두 끊는다.

async function blockExternal(page: Page) {
  await page.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), (route) => route.abort());
}

test.beforeEach(async ({ page }) => {
  await blockExternal(page);
});

// 플레이어 위로 마우스를 올려야 컨트롤 바가 보인다.
async function hoverPlayer(page: Page) {
  await page.locator('.group\\/player').hover();
}

test('극장 모드에서 방송이 꺼지면(일시중단 90초 경과) 극장 모드가 풀려 화면을 빠져나올 수 있어야 한다', async ({ page }) => {
  await page.clock.install();
  await page.goto('/live/ym');
  await page.getByRole('button', { name: '일시중단', exact: true }).click();
  await hoverPlayer(page);
  await page.getByTitle('극장 모드').click();
  // 극장 모드: 뒤로가기 · 데모 버튼이 숨는다
  await expect(page.getByRole('button', { name: '전체 라이브', exact: true })).toHaveCount(0);

  await page.clock.runFor(91_000);
  await expect(page.getByText('지금은 방송 중이 아닙니다')).toBeVisible();
  // 극장 모드가 풀려 뒤로가기 · 데모 상태 전환 버튼이 다시 보인다
  await expect(page.getByRole('button', { name: '전체 라이브', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: '라이브', exact: true })).toBeVisible();
});

test('채팅을 숨긴 채 방송이 꺼지면 채팅이 다시 보여야 한다', async ({ page }) => {
  await page.goto('/live/ym');
  await page.getByTitle('채팅 숨기기').click();
  await expect(page.getByPlaceholder('채팅 입력 (c)')).toHaveCount(0);

  await page.getByRole('button', { name: '오프라인', exact: true }).click();
  // 꺼진 동안은 입력이 잠기고 안내 문구(placeholder)가 바뀌므로 이름으로 찾는다
  await expect(page.getByRole('textbox', { name: '채팅 입력' })).toBeVisible();
  // 다시 숨길 수 없게(숨기면 되돌릴 버튼이 없음) 꺼진 동안은 숨기기 버튼을 내놓지 않는다
  await expect(page.getByTitle('채팅 숨기기')).toHaveCount(0);

  // 방송이 다시 켜지면 원래 선택(숨김)으로 돌아간다
  await page.getByRole('button', { name: '라이브', exact: true }).click();
  await expect(page.getByPlaceholder('채팅 입력 (c)')).toHaveCount(0);
});

test('일시중단 상태는 90초가 지나면 오프라인으로 바뀌어야 한다', async ({ page }) => {
  await page.clock.install();
  await page.goto('/live/artlin'); // 처음부터 일시중단인 채널
  await expect(page.getByText('재접속 대기 90초')).toBeVisible();
  await page.clock.runFor(89_000);
  await expect(page.getByText('재접속 대기 1초')).toBeVisible();
  await page.clock.runFor(1_500);
  await expect(page.getByText('지금은 방송 중이 아닙니다')).toBeVisible();
});

test('방송 신고를 연달아 누르면 두 번째 토스트가 앞 타이머에 일찍 사라지지 않아야 한다', async ({ page }) => {
  await page.clock.install();
  await page.goto('/live/ym');
  const toast = page.getByRole('status').filter({ hasText: '신고가 접수되었습니다' });
  await page.getByTitle('방송 신고').click();
  await page.clock.runFor(1_000);
  await page.getByTitle('방송 신고').click();
  await page.clock.runFor(1_000); // 첫 토스트 기준 2초 — 예전에는 여기서 사라졌다
  await expect(toast).toBeVisible();
  await page.clock.runFor(900);
  await expect(toast).toHaveCount(0);
});

test('그리드 설치 안내 창은 Esc로 닫혀야 하고 닫기 버튼에 이름이 있어야 한다', async ({ page }) => {
  await page.goto('/live/ym');
  await page.getByRole('button', { name: '설치하기', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '그리드로 고화질 시청하기' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: '닫기' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});

test('화질 메뉴는 Esc로 닫혀야 한다', async ({ page }) => {
  await page.goto('/live/ym');
  await hoverPlayer(page);
  await page.getByRole('button', { name: '자동 480p' }).click();
  await expect(page.getByText('미설치 시 480p까지 시청 가능 (임시 상한)')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByText('미설치 시 480p까지 시청 가능 (임시 상한)')).toHaveCount(0);
});

test('재생 통계 닫기 버튼에 이름이 있어야 한다', async ({ page }) => {
  await page.goto('/live/ym');
  await hoverPlayer(page);
  await page.getByTitle('설정').click();
  await page.getByRole('button', { name: '재생 통계' }).click();
  await page.getByRole('button', { name: '재생 통계 닫기' }).click();
  await expect(page.getByText('수신 지연')).toHaveCount(0);
});

test('그리드 안내 창이 열려 있으면 c 키가 뒤의 채팅 입력창으로 포커스를 옮기지 않아야 한다', async ({ page }) => {
  await page.goto('/live/ym');
  await page.getByRole('button', { name: '설치하기', exact: true }).click();
  await page.getByRole('button', { name: '나중에 · 480p로 계속 시청' }).focus();
  await page.keyboard.press('c');
  await expect(page.getByPlaceholder('채팅 입력 (c)')).not.toBeFocused();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('키보드로 볼륨 칸에 가면 볼륨 슬라이더가 보여야 한다', async ({ page }) => {
  await page.goto('/live/ym');
  await page.getByTitle('음소거', { exact: true }).focus();
  const slider = page.getByRole('slider', { name: '볼륨' });
  await expect.poll(async () => (await slider.boundingBox())?.width ?? 0).toBeGreaterThan(40);
});

test('헤더 프로필 메뉴는 키보드 포커스로도 열려야 한다', async ({ page }) => {
  await page.goto('/live');
  await expect(page.getByRole('button', { name: '크리에이터 스튜디오' })).toBeHidden();
  await page.getByRole('button', { name: '크리에이터 님' }).focus();
  await expect(page.getByRole('button', { name: '크리에이터 스튜디오' })).toBeVisible();
});

test('헤더 프로필 메뉴는 마우스로 누른 뒤 마우스를 치우면 닫혀야 한다', async ({ page }) => {
  await page.goto('/live');
  const item = page.getByRole('button', { name: '크리에이터 스튜디오' });
  await page.getByRole('button', { name: '크리에이터 님' }).click();
  await page.mouse.move(5, 400);
  await expect(item).toBeHidden();
});

test('어두운 테마 토글은 스위치로 켜짐 상태를 알려야 하고 알림 버튼에 이름이 있어야 한다', async ({ page }) => {
  await page.goto('/live');
  const sw = page.getByRole('switch', { name: '어두운 테마' });
  await expect(sw).toHaveAttribute('aria-checked', 'false');
  await sw.click();
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('button', { name: '알림' })).toBeVisible();
});

test('제목이 없는 화면(시청 홈)에는 빈 제목(h1)이 없어야 한다', async ({ page }) => {
  await page.goto('/live');
  await expect(page.getByRole('heading', { name: '전체 라이브' })).toBeVisible();
  await expect(page.locator('header h1')).toHaveCount(0);
});

/* ── 좁은 화면 (결정 11-1 · 11-2) ── */

// 문서 전체가 가로로 넘치는지 (가로 스크롤 생김)
const hasHScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

test('휴대폰 너비에서는 사이드바가 숨고 햄버거로 서랍을 열고 닫을 수 있어야 한다', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/live/ym');
  const sidebar = page.getByRole('complementary', { name: '메뉴' });
  const opener = page.getByRole('button', { name: '메뉴 열기' });
  await expect(sidebar).toBeHidden();
  expect(await hasHScroll(page)).toBe(false);

  // Esc로 닫으면 햄버거로 포커스가 돌아온다
  await opener.click();
  await expect(sidebar).toBeVisible();
  await expect(opener).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('button', { name: '메뉴 닫기' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(sidebar).toBeHidden();
  await expect(opener).toBeFocused();

  // 어두운 덮개(서랍 바깥)를 누르면 닫힌다
  await opener.click();
  await expect(sidebar).toBeVisible();
  await page.mouse.click(340, 400);
  await expect(sidebar).toBeHidden();

  // 서랍 안 ✕로 닫힌다 (덮개가 헤더를 덮어도 닫을 길이 있다)
  await opener.click();
  await page.getByRole('button', { name: '메뉴 닫기' }).click();
  await expect(sidebar).toBeHidden();

  // 메뉴로 화면을 옮기면 닫힌다
  await opener.click();
  await sidebar.getByRole('button', { name: /전체 라이브/ }).click();
  await expect(page).toHaveURL(/\/live$/);
  await expect(sidebar).toBeHidden();
});

test('넓은 화면(1024px 이상)에서는 햄버거 없이 사이드바가 늘 보여야 한다', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.goto('/live');
  await expect(page.getByRole('complementary', { name: '메뉴' })).toBeVisible();
  await expect(page.getByRole('button', { name: '메뉴 열기' })).toBeHidden();
});

test('1280px 미만 채널 화면에서는 채팅이 방송 정보 아래로 가서 후원 버튼이 가려지지 않아야 한다', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.goto('/live/ym');
  const donate = page.getByRole('button', { name: 'YM상사님에게 후원하기' });
  const chat = page.getByRole('textbox', { name: '채팅 입력' }).locator('xpath=ancestor::aside');
  const d = (await donate.boundingBox())!;
  const c = (await chat.boundingBox())!;
  expect(c.y).toBeGreaterThan(d.y + d.height); // 채팅은 후원 버튼 줄보다 아래
  // 제목이 한 글자씩 세로로 쌓이지 않는다 (제목 칸이 넉넉히 넓다)
  const title = (await page.getByRole('heading', { name: /엑셀 방송/ }).boundingBox())!;
  expect(title.width).toBeGreaterThan(300);
  expect(await hasHScroll(page)).toBe(false);
});

test('1280px 채널 화면에서도 방송 제목이 한 글자씩 쌓이지 않아야 한다 (채팅은 옆에 그대로)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/live/ym');
  const title = (await page.getByRole('heading', { name: /엑셀 방송/ }).boundingBox())!;
  expect(title.width).toBeGreaterThan(300);
  const chat = (await page.getByRole('textbox', { name: '채팅 입력' }).locator('xpath=ancestor::aside').boundingBox())!;
  expect(chat.x).toBeGreaterThan(title.x + title.width); // 채팅은 오른쪽
});

test('휴대폰 너비에서 플레이어는 화면 폭을 꽉 채워야 한다', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/live/ym');
  const player = (await page.locator('.group\\/player').boundingBox())!;
  expect(Math.round(player.x)).toBe(0);
  expect(Math.round(player.width)).toBe(360);
  expect(await hasHScroll(page)).toBe(false);
});

/* ── 시청 채팅의 방송 상태 연동 (사라진 기능 #25 복원, 결정 9-2 1단계) ── */

test('오프라인 채널에서는 채팅 입력이 잠기고 안내 문구가 보여야 한다', async ({ page }) => {
  await page.goto('/live/runner'); // 처음부터 오프라인인 채널
  await expect(page.getByText('방송이 꺼져 있어요. 방송이 시작되면 채팅할 수 있어요.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: '채팅 입력' })).toBeDisabled();
  await expect(page.getByRole('textbox', { name: '채팅 입력' })).toHaveAttribute('placeholder', '방송 중에만 채팅할 수 있어요');
  await expect(page.getByTitle('이모티콘')).toBeDisabled();
  await expect(page.getByTitle('캐시 후원')).toBeDisabled();
});

test('방송 상태를 바꾸면 채팅 잠금도 따라 바뀌어야 한다 (일시중단은 채팅 가능)', async ({ page }) => {
  await page.goto('/live/ym');
  const input = page.getByRole('textbox', { name: '채팅 입력' });
  await expect(input).toBeEnabled();

  await page.getByRole('button', { name: '일시중단', exact: true }).click();
  await expect(page.getByText('끊긴 동안에도 채팅은 계속 이용할 수 있어요')).toBeVisible();
  await expect(input).toBeEnabled();

  await page.getByRole('button', { name: '오프라인', exact: true }).click();
  await expect(input).toBeDisabled();
  await expect(page.getByText('방송이 꺼져 있어요. 방송이 시작되면 채팅할 수 있어요.')).toBeVisible();

  await page.getByRole('button', { name: '라이브', exact: true }).click();
  await expect(input).toBeEnabled();
  await expect(page.getByText('방송이 꺼져 있어요.', { exact: false })).toHaveCount(0);
  await input.fill('다시 켜졌다');
  await input.press('Enter');
  await expect(page.locator('aside').getByText('다시 켜졌다')).toHaveCount(1);
});
