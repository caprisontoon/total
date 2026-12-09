import { test, expect, type Page } from '@playwright/test';

// 시청자 채팅 패널(src/viewerchat, 채널 화면 오른쪽) 회귀 테스트.
// 가짜 채팅이 1.1초마다 생기므로, 순서가 중요한 테스트는 page.clock으로 시간을 멈추고 직접 흘린다.

async function blockExternal(page: Page) {
  await page.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), (route) => route.abort());
}

test.beforeEach(async ({ page }) => {
  await blockExternal(page);
});

const input = (page: Page) => page.getByPlaceholder('채팅 입력 (c)');
// 메시지 목록(채팅 패널에서 유일하게 스크롤되는 칸)
const messageList = (page: Page) => page.locator('aside .overflow-y-auto.space-y-1');

test('어두운 테마에서 채팅 모달이 어둡게 나와야 한다', async ({ page }) => {
  await page.clock.install();
  await page.goto('/live/ym');
  await page.getByRole('switch', { name: '어두운 테마' }).click();
  await page.getByRole('button', { name: '차단', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '차단 목록' });
  await expect(dialog).toBeVisible();
  // .dark의 --chat-panel = #161923
  await expect(dialog).toHaveCSS('background-color', 'rgb(22, 25, 35)');
});

test('채팅 모달은 Esc로 닫혀야 하고 ✕ 버튼에 이름이 있어야 한다', async ({ page }) => {
  await page.goto('/live/ym');
  await page.getByRole('button', { name: '차단', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '차단 목록' });
  await expect(dialog.getByRole('button', { name: '닫기' })).toHaveCount(2); // ✕ + 아래 '닫기'
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});

test('채팅 모달이 열려 있으면 c 키가 입력창으로 포커스를 옮기지 않아야 한다', async ({ page }) => {
  await page.goto('/live/ym');
  await page.getByRole('button', { name: '차단', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: '닫기' }).last().focus();
  await page.keyboard.press('c');
  await expect(input(page)).not.toBeFocused();
});

test('한글 자판(ㅊ)으로 c 키를 눌러도 입력창에 포커스가 가야 한다', async ({ page }) => {
  await page.goto('/live/ym');
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ㅊ', code: 'KeyC', bubbles: true })));
  await expect(input(page)).toBeFocused();
});

test('이모티콘을 눌러도 입력이 100자를 넘지 않아야 한다', async ({ page }) => {
  await page.goto('/live/ym');
  await input(page).fill('가'.repeat(97));
  await page.getByTitle('이모티콘').click();
  await page.getByTitle(':와아:').click(); // ':와아:' 4자 → 101자가 되므로 붙지 않는다
  await expect(input(page)).toHaveValue('가'.repeat(97));
  await input(page).fill('가'.repeat(96));
  await page.getByTitle(':와아:').click(); // 딱 100자는 붙는다
  await expect(input(page)).toHaveValue(`${'가'.repeat(96)}:와아:`);
  await expect(page.getByText('100/100')).toBeVisible();
});

test('한글 조합 중 Enter는 메시지를 보내지 않아야 한다', async ({ page }) => {
  await page.clock.install();
  await page.goto('/live/ym');
  await input(page).fill('조합중테스트');
  await input(page).evaluate((el) => el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true })));
  await expect(input(page)).toHaveValue('조합중테스트');
  await input(page).press('Enter');
  await expect(input(page)).toHaveValue('');
  await expect(messageList(page).getByText('조합중테스트')).toHaveCount(1);
});

test('같은 문구 토스트를 연달아 띄우면 두 번째 토스트가 끝까지 보여야 한다', async ({ page }) => {
  await page.clock.install();
  await page.goto('/live/ym');
  await page.getByRole('button', { name: '매니저', exact: true }).click();
  const toast = page.getByRole('status').filter({ hasText: '메시지를 삭제했습니다' });
  const firstMsg = () => messageList(page).locator('.group\\/msg').first();
  await firstMsg().hover();
  await firstMsg().getByRole('button', { name: '삭제' }).click();
  await page.clock.runFor(1_500);
  await firstMsg().hover();
  await firstMsg().getByRole('button', { name: '삭제' }).click();
  await page.clock.runFor(1_500); // 첫 토스트 기준 3초 — 예전에는 2.2초에 사라졌다
  await expect(toast).toBeVisible();
  await page.clock.runFor(800);
  await expect(toast).toHaveCount(0);
});

test('공지 수정 중에 매니저를 끄거나 탭을 바꾸면 수정 칸이 닫혀야 한다', async ({ page }) => {
  await page.goto('/live/ym');
  const manager = page.getByRole('button', { name: '매니저', exact: true });
  await manager.click();
  await page.getByTitle('공지 수정').click();
  await expect(page.getByRole('button', { name: '저장' })).toBeVisible();
  await manager.click(); // 매니저 OFF
  await expect(page.getByRole('button', { name: '저장' })).toHaveCount(0);

  await manager.click(); // 다시 ON — 수정 칸은 닫힌 채여야 한다
  await expect(page.getByRole('button', { name: '저장' })).toHaveCount(0);
  await page.getByTitle('공지 수정').click();
  await page.getByRole('button', { name: /^치지직/ }).click();
  await expect(page.getByRole('button', { name: '저장' })).toHaveCount(0);
  await expect(page.getByText('오늘 코스: 해방촌 → 경리단길. 추천 맛집 댓글로!')).toBeVisible();
});

test('공지를 빈 칸으로 저장하면 기존 공지가 그대로 남아야 한다', async ({ page }) => {
  await page.goto('/live/ym');
  await page.getByRole('button', { name: '매니저', exact: true }).click();
  await page.getByTitle('공지 수정').click();
  await page.locator('aside input[autofocus], aside input').first().fill('   ');
  await page.getByRole('button', { name: '저장' }).click();
  await expect(page.getByText('오늘 방송은 11시까지! 코디 추천 사연은 채팅으로 남겨주세요.')).toBeVisible();
});

test('위로 스크롤한 상태에서 메시지를 지워도 새 메시지 수(+N)가 늘지 않아야 한다', async ({ page }) => {
  await page.clock.install();
  await page.goto('/live/ym');
  await page.clock.runFor(40_000); // 목록이 스크롤될 만큼 쌓는다
  const list = messageList(page);
  await list.evaluate((el) => { el.scrollTop = 0; el.dispatchEvent(new Event('scroll')); });
  const anchor = page.locator('aside button').filter({ hasText: '▼' });
  for (let i = 0; i < 30 && !(await anchor.isVisible()); i++) await page.clock.runFor(1_100);
  await expect(anchor).toBeVisible();
  const before = await anchor.locator('span').first().innerText();

  await page.getByRole('button', { name: '매니저', exact: true }).click();
  const firstMsg = list.locator('.group\\/msg').first();
  await firstMsg.hover();
  await firstMsg.getByRole('button', { name: '삭제' }).click();
  await expect(page.getByRole('status')).toHaveText('메시지를 삭제했습니다');
  await expect(anchor.locator('span').first()).toHaveText(before);
});

test('저속모드로 보낸 뒤 쿨다운이 끝나면 입력창에 다시 포커스가 가야 한다', async ({ page }) => {
  await page.clock.install();
  await page.goto('/live/ym');
  await page.getByRole('button', { name: '저속모드', exact: true }).click();
  await input(page).fill('저속 테스트');
  await input(page).press('Enter');
  await expect(input(page)).toBeDisabled();
  await page.clock.runFor(6_000);
  await expect(input(page)).toBeEnabled();
  await expect(input(page)).toBeFocused();
});

test('저속모드 쿨다운이 끝날 때 모달이 열려 있으면 입력창이 포커스를 가져가지 않아야 한다', async ({ page }) => {
  await page.clock.install();
  await page.goto('/live/ym');
  await page.getByRole('button', { name: '저속모드', exact: true }).click();
  await input(page).fill('저속 테스트');
  await input(page).press('Enter');
  await page.getByRole('button', { name: '차단', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '차단 목록' });
  await expect(dialog).toBeVisible();
  await page.clock.runFor(6_000);
  await expect(input(page)).toBeEnabled();
  await expect(input(page)).not.toBeFocused();
});

test('클린봇은 예외 단어 옆의 욕설을 가려야 한다', async ({ page }) => {
  await page.clock.install();
  await page.goto('/live/ym');
  const blinded = page.getByText('클린봇이 가린 메시지 (욕설/비속어)');
  const before = await blinded.count();
  await input(page).fill('씨발');
  await input(page).press('Enter');
  await expect(blinded).toHaveCount(before + 1);
  await input(page).fill('시바견 씨발');
  await input(page).press('Enter');
  await expect(blinded).toHaveCount(before + 2);
  // 예외 단어만 있으면 통과
  await input(page).fill('시바견 귀여워');
  await input(page).press('Enter');
  await expect(messageList(page).getByText('시바견 귀여워')).toHaveCount(1);
  await expect(blinded).toHaveCount(before + 2);
});

test('채팅 팝업 창의 ✕ 버튼에 이름이 있어야 한다', async ({ page }) => {
  await page.goto('/live/ym');
  await page.getByRole('button', { name: '채팅 팝업' }).click();
  await expect(page.getByRole('button', { name: '원위치로 복귀' })).toHaveCount(2); // 원래 자리 버튼 + 팝업 ✕
});
