import { test, expect, type Page } from '@playwright/test';

// 채팅 위젯(public/chat-widget-app.html) 회귀 테스트.
// 단독 화면(/chat-widget-app.html)에서 확인한다. 이전 설정이 남지 않게 시작할 때 localStorage를 비운다.
const KEY = 'tn-chat-widget-lab-v1';

async function openFresh(page: Page) {
  await page.goto('/chat-widget-app.html');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator('#chatList .cw-msg').first()).toBeVisible();
}

// save()가 300ms 모아서 저장하므로 조금 기다린 뒤 읽는다
async function savedSettings(page: Page) {
  await page.waitForTimeout(450);
  return page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
}

test('채팅 최대 표시 줄에 0이나 빈칸을 넣어도 저장값이 바뀌지 않고 미리보기 채팅이 남아 있어야 한다', async ({ page }) => {
  await openFresh(page);
  const inp = page.locator('[data-k="layout.maxLines"]');
  await inp.fill('0');
  await inp.fill('');
  await inp.blur();
  await expect(inp).toHaveValue('12');
  const s = await savedSettings(page);
  expect(s === null || s.layout.maxLines === 12).toBe(true);
  // 입력 뒤에 새로 그린 미리보기에도 채팅이 그대로 보인다 (0이면 새 채팅이 바로 사라짐)
  await page.locator('#tabs [data-tab="test"]').click();
  await page.locator('#tSend').click();
  await page.waitForTimeout(600);
  expect(await page.locator('#chatList .cw-msg:not(.cw-exit)').count()).toBeGreaterThan(0);
});

test('글자 크기 칸을 비우거나 최소값보다 작게 넣어도 미리보기 글자 크기가 그대로여야 한다', async ({ page }) => {
  await openFresh(page);
  await page.locator('.acc-h', { hasText: '폰트 설정' }).click();
  const inp = page.locator('[data-k="font.size"]');
  await inp.fill('');
  await inp.fill('0');
  await inp.blur();
  await expect(inp).toHaveValue('20');
  const fs = await page.locator('#scope').evaluate((el) => (el as HTMLElement).style.getPropertyValue('--fs'));
  expect(fs).toBe('20px');
  // 올바른 값은 그대로 반영된다
  await inp.fill('24');
  const fs2 = await page.locator('#scope').evaluate((el) => (el as HTMLElement).style.getPropertyValue('--fs'));
  expect(fs2).toBe('24px');
});

test('예전에 0으로 저장된 최대 줄·글자 크기·감추기 시간은 기본값으로 불러와야 한다', async ({ page }) => {
  await page.goto('/chat-widget-app.html');
  await page.evaluate((k) => {
    localStorage.clear();
    localStorage.setItem(k, JSON.stringify({ layout: { maxLines: 0 }, font: { size: 0 }, fx: { autoHide: true, hideSec: 0 } }));
  }, KEY);
  await page.reload();
  await expect(page.locator('[data-k="layout.maxLines"]')).toHaveValue('12');
  const fs = await page.locator('#scope').evaluate((el) => (el as HTMLElement).style.getPropertyValue('--fs'));
  expect(fs).toBe('20px');
  // 감추기 시간이 0이면 켜자마자 모든 채팅이 사라졌다 → 기본 20초라 샘플 채팅이 남아 있어야 한다
  await page.waitForTimeout(600);
  expect(await page.locator('#chatList .cw-msg:not(.cw-exit)').count()).toBeGreaterThan(0);
});

test('숨길 닉네임은 대소문자만 다른 이름을 중복으로 추가하지 않아야 한다', async ({ page }) => {
  await openFresh(page);
  await page.locator('.acc-h', { hasText: '채팅 필터' }).click();
  const box = page.locator('.tags[data-k="filter.nicks"]');
  const inp = box.locator('input');
  await inp.fill('Nightbot');
  await box.locator('[data-add]').click();
  await inp.fill('nightbot');
  await box.locator('[data-add]').click();
  await expect(box.locator('.tg-item')).toHaveCount(1);
  const s = await savedSettings(page);
  expect(s.filter.nicks).toEqual(['Nightbot']);
});

test('채팅 비우기를 누르면 필터로 숨김 수가 0으로 돌아가야 한다', async ({ page }) => {
  await openFresh(page);
  await page.locator('#tabs [data-tab="test"]').click();
  await page.locator('[data-scn="filter"]').click();   // 첫 메시지는 봇 채팅이라 바로 숨겨진다
  await expect(page.locator('#hiddenCount')).not.toHaveText('필터로 숨김 0');
  await page.locator('[data-scn="badge"]').click();   // 필터 시나리오의 남은 봇 메시지를 취소
  await page.locator('#clearBtn').click();
  await expect(page.locator('#hiddenCount')).toHaveText('필터로 숨김 0');
});

test('설정 초기화 뒤에는 배경 이미지 파일 이름 안내가 남지 않아야 한다', async ({ page }) => {
  await openFresh(page);
  // 1×1 PNG
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  await page.locator('#bgFile').setInputFiles({ name: 'my-bg.png', mimeType: 'image/png', buffer: png });
  await expect(page.locator('#bgMsg')).toContainText('my-bg.png');
  await page.locator('#resetBtn').click();
  await page.locator('#resetBtn').click();
  await expect(page.locator('#bgMsg')).toHaveText('PNG, JPG, WEBP, GIF');
});

test('테스트 후원 금액에 음수를 넣어도 음수 금액으로 표시되지 않아야 한다', async ({ page }) => {
  await openFresh(page);
  await page.locator('#pauseBtn').click();   // 목업 후원이 섞이지 않게 멈춘다
  await page.locator('#tabs [data-tab="test"]').click();
  await page.locator('#tKind').selectOption('text');
  await page.locator('#tAmount').fill('-5000');
  await page.locator('#tSend').click();
  // 넣은 메시지는 선택 상태(cw-sel)가 된다
  const chip = page.locator('#chatList .cw-sel .cw-tnchip');
  await expect(chip).toBeVisible();
  await expect(chip).not.toContainText('-');
  await expect(chip).toContainText('텍스트');
});

test('리모컨 채팅을 새 창으로 연 뒤 바꾼 커스텀 CSS도 새 창에 반영되어야 한다', async ({ page, context }) => {
  // 헤드리스에서 Document PiP 대신 팝업 창으로 열리게 한다
  await page.addInitScript(() => {
    try { delete (Window.prototype as unknown as Record<string, unknown>).documentPictureInPicture; } catch { /* 없음 */ }
    try { delete (window as unknown as Record<string, unknown>).documentPictureInPicture; } catch { /* 없음 */ }
  });
  await openFresh(page);
  await page.locator('#tabs [data-tab="remote"]').click();
  const [popup] = await Promise.all([context.waitForEvent('page'), page.locator('#rcPop').click()]);
  await expect(popup.locator('#rcList')).toBeAttached();
  await page.locator('#tabs [data-tab="settings"]').click();
  await page.locator('.acc-h', { hasText: '고급 설정' }).click();
  await page.locator('[data-k="customCss"]').fill('.cw-msg { letter-spacing: 3px }');
  await expect.poll(() => popup.locator('#customCss').evaluate((el) => el.textContent)).toBe('.cw-msg { letter-spacing: 3px }');
});
