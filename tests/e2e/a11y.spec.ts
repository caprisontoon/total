import { test, expect, type Page } from '@playwright/test';

// 여러 화면 공통 접근성 회귀 테스트 — 2단계 QA(접근성 점검)에서 고친 것들이 다시 빠지지 않는지 본다.

// 화면에 보이는 입력칸(input · select · textarea) 중 화면 낭독기가 읽을 이름이 없는 것을 모은다.
// placeholder는 이름으로 치지 않는다 (글을 쓰면 사라지고, 낭독기마다 다르게 읽는다).
async function unnamedFields(page: Page) {
  return page.evaluate(() => {
    const out: string[] = [];
    for (const el of Array.from(document.querySelectorAll<HTMLElement>('input, select, textarea'))) {
      const type = el.getAttribute('type');
      if (type === 'hidden' || type === 'file') continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || getComputedStyle(el).visibility === 'hidden') continue;
      const field = el as HTMLInputElement;
      const named = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title')
        || (field.labels && Array.from(field.labels).some((l) => l.textContent?.trim()));
      if (!named) out.push(el.outerHTML.slice(0, 120));
    }
    return out;
  });
}

const PAGES = [
  '/', '/dashboard', '/broadcast-manage', '/broadcast-settings', '/creator', '/live', '/live/ym',
  '/desktop/broadcast', '/desktop/watch',
  ...['live', 'channel', 'session', 'report', 'chat', 'category', 'policy', 'notice', 'audit'].map((m) => `/admin?menu=${m}`),
];

for (const path of PAGES) {
  test(`${path} 화면의 입력칸에는 모두 화면 낭독용 이름이 있어야 한다`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect(await unnamedFields(page)).toEqual([]);
  });
}

test('스튜디오 설정 칸은 보이는 라벨 이름으로 읽혀야 한다', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByLabel('알림 노출 시간 (초)')).toBeVisible();
  await expect(page.getByLabel('폰트 크기')).toBeVisible();
  await expect(page.getByRole('button', { name: '이미지 위' })).toHaveAttribute('aria-pressed', /true|false/);
});

test('방송 관리에서 채팅을 끄면 슬로우 모드 버튼을 키보드로도 바꿀 수 없어야 한다', async ({ page }) => {
  await page.goto('/broadcast-manage');
  const before = page.getByRole('button', { name: '10초', exact: true });
  await expect(before).toBeEnabled();
  await page.getByRole('button', { name: '사용 안 함', exact: true }).first().click(); // 채팅 참여 → 사용 안 함
  await expect(before).toBeDisabled();
});

test('크리에이터 채팅의 ⋮ 메뉴 시트는 Esc로 닫혀야 한다', async ({ page }) => {
  await page.goto('/broadcast-manage');
  const menu = page.getByRole('button', { name: /^채팅 메뉴/ });
  await menu.click();
  await expect(menu).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-pressed', 'false');
});

test('크리에이터 페이지 영상 카드는 키보드로 열 수 있어야 한다', async ({ page }) => {
  await page.goto('/creator');
  await page.getByRole('button', { name: '채널 영상' }).click();
  const card = page.locator('[role="button"][tabindex="0"]').first();
  await card.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
});
