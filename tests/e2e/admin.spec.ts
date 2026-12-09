import { test, expect } from '@playwright/test';

// 방송 관리자 페이지(/admin) 회귀 테스트 — 2단계 QA에서 고친 버그들이 다시 생기지 않는지 본다.

test.describe('관리자 페이지 공통', () => {
  for (const bad of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
    test(`?menu=${bad} 같은 이상한 값이면 화면이 깨지지 않고 라이브 모니터링이 떠야 한다`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(`/admin?menu=${bad}`);
      await expect(page.getByRole('heading', { level: 1, name: '라이브 모니터링' })).toBeVisible();
      await expect(page.locator('header b').first()).toHaveText('라이브 모니터링');
      expect(errors).toEqual([]);
    });
  }

  test('없는 menu 값으로 들어오면 주소도 ?menu=live로 바뀌어야 한다', async ({ page }) => {
    await page.goto('/admin?menu=xxx');
    await expect(page.getByRole('heading', { level: 1, name: '라이브 모니터링' })).toBeVisible();
    await expect(page).toHaveURL(/[?&]menu=live$/);
  });

  test('같은 토스트를 빠르게 두 번 띄우면 두 번째 기준으로 3.2초 동안 보여야 한다', async ({ page }) => {
    // 가짜 시계로 시간을 정확히 흘려서 부하에 따라 결과가 바뀌지 않게 한다
    await page.clock.install();
    await page.goto('/admin?menu=live');
    const extend = page.getByRole('button', { name: '연장', exact: true });
    const toast = page.getByRole('status').filter({ hasText: '접속 시간을 30분 연장했습니다.' });
    await extend.click();
    await expect(toast).toBeVisible();
    await page.clock.runFor(2000);
    await extend.click();
    // 첫 번째 타이머(3.2초)가 지난 시점에도 두 번째 토스트는 남아 있어야 한다
    await page.clock.runFor(1700);
    await expect(toast).toBeVisible();
    await page.clock.runFor(1600);
    await expect(toast).toBeHidden();
  });

  test('스트리밍 그룹을 접은 상태에서 메뉴를 검색하면 결과가 보여야 한다', async ({ page }) => {
    await page.goto('/admin?menu=live');
    const group = page.getByRole('button', { name: /스트리밍/ });
    await group.click();
    await expect(group).toHaveAttribute('aria-expanded', 'false');
    await page.getByLabel('메뉴 검색').fill('감사');
    await expect(page.locator('aside').getByRole('button', { name: '감사 로그' })).toBeVisible();
    await expect(group).toHaveAttribute('aria-expanded', 'true');
  });

  test('관리자 페이지에서 나가면 탭 제목이 관리자 제목으로 남지 않아야 한다', async ({ page }) => {
    await page.goto('/admin?menu=live');
    await expect(page).toHaveTitle('투네이션 관리자페이지');
    await page.getByRole('button', { name: '로그아웃' }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page).not.toHaveTitle('투네이션 관리자페이지');
  });

  test('모달은 Esc로 닫히고 ✕ 버튼에 이름이 있어야 한다', async ({ page }) => {
    await page.goto('/admin?menu=live');
    await page.getByRole('button', { name: '상세' }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: '닫기' }).first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('페이지네이션 이전/다음 버튼에 이름이 있고 현재 쪽이 표시되어야 한다', async ({ page }) => {
    await page.goto('/admin?menu=live');
    await expect(page.getByRole('button', { name: '이전 쪽' })).toBeVisible();
    await page.getByRole('button', { name: '다음 쪽' }).click();
    await expect(page.locator('button[aria-current="page"]', { hasText: '2' })).toBeVisible();
  });

  test('같은 묶음의 라디오는 한 그룹이라 Tab 한 번에 묶음을 건너뛰고, 방향키로 선택이 옮겨져야 한다', async ({ page }) => {
    await page.goto('/admin?menu=report');
    // 묶음 이름(name)이 없으면 라디오마다 따로 Tab이 멈춰 '방송'으로 갔다
    await page.getByRole('radio', { name: '전체' }).focus();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('checkbox', { name: '미처리' })).toBeFocused();

    const first = page.getByRole('radio', { name: '우선순위' });
    await first.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('radio', { name: '접수 시각' })).toBeChecked();
    await expect(first).not.toBeChecked();
  });

  test('토스트는 화면 낭독기가 읽도록 role=status 여야 한다', async ({ page }) => {
    await page.goto('/admin?menu=live');
    await page.getByRole('button', { name: '새로고침' }).click();
    await expect(page.getByRole('status')).toHaveText('목록을 새로 불러왔습니다.');
  });
});

test.describe('라이브 모니터링', () => {
  test("상세 모달에서 '준비' 방송은 강제 종료가 비활성이고 상태 · 경과가 표와 같게 보여야 한다", async ({ page }) => {
    await page.goto('/admin?menu=live');
    await page.getByRole('checkbox', { name: '라이브' }).uncheck();
    await page.getByRole('checkbox', { name: '일시중단' }).uncheck();
    await page.getByRole('button', { name: '검색', exact: true }).click();
    await page.getByRole('button', { name: '상세' }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('준비', { exact: true })).toHaveClass(/bg-slate-100/);
    await expect(dialog.getByRole('button', { name: '강제 종료' })).toBeDisabled();
    await expect(dialog.getByRole('row', { name: /시작 · 경과/ })).toContainText('· —');
  });

  test('상세 모달에서 강제 종료를 열면 이전에 고른 사유 · 체크가 초기화되어야 한다', async ({ page }) => {
    await page.goto('/admin?menu=live');
    await page.getByRole('button', { name: '강제 종료' }).first().click();
    let dialog = page.getByRole('dialog');
    await dialog.getByRole('radio', { name: '부정 사용' }).check();
    await dialog.getByRole('checkbox', { name: /스트림키도 함께 무효화/ }).check();
    await dialog.getByRole('button', { name: '취소' }).click();

    await page.getByRole('button', { name: '상세' }).first().click();
    await page.getByRole('dialog').getByRole('button', { name: '강제 종료' }).click();
    dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: '방송 강제 종료' })).toBeVisible();
    await expect(dialog.getByRole('radio', { name: '정책 위반' })).toBeChecked();
    await expect(dialog.getByRole('checkbox', { name: /스트림키도 함께 무효화/ })).not.toBeChecked();
  });

  test('상세 모달 신고 내역은 목록과 "접수된 신고가 없습니다."가 함께 나오거나 둘 다 빠지면 안 된다', async ({ page }) => {
    await page.goto('/admin?menu=live');
    for (let p = 1; p <= 3; p++) {
      await page.getByRole('button', { name: String(p), exact: true }).click();
      const n = await page.getByRole('button', { name: '상세' }).count();
      for (let i = 0; i < n; i++) {
        await page.getByRole('button', { name: '상세' }).nth(i).click();
        const box = page.getByRole('dialog').locator('h4', { hasText: '신고 내역' }).locator('xpath=following-sibling::div[1]');
        const items = await box.locator(':scope > div:not(:has-text("접수된 신고가 없습니다."))').count();
        const empty = await box.getByText('접수된 신고가 없습니다.').count();
        expect(items > 0 ? empty : 1 - empty, `쪽 ${p} · ${i + 1}번째 행`).toBe(0);
        await page.keyboard.press('Escape');
      }
    }
  });

  test('잘리는 방송 제목 칸은 마우스를 올리면 전체 제목을 볼 수 있어야 한다', async ({ page }) => {
    await page.goto('/admin?menu=live');
    const cell = page.locator('td.truncate').first();
    const text = (await cell.textContent()) ?? '';
    await expect(cell).toHaveAttribute('title', text);
  });
});

test.describe('방송 회차 관리', () => {
  test('종료일 칸을 비우고 검색해도 결과가 0건이 되면 안 된다', async ({ page }) => {
    await page.goto('/admin?menu=session');
    await page.locator('input[type="date"]').nth(1).fill('');
    await page.getByRole('button', { name: '검색', exact: true }).click();
    await expect(page.getByText('조회된 데이터가 없습니다.')).toHaveCount(0);
    await expect(page.locator('main').getByText(/총 \d+건/)).not.toHaveText('총 0건');
  });

  test('회차 상세의 시각 라벨(품질 이력 · 일시중단)은 24시를 넘지 않아야 한다', async ({ page }) => {
    await page.goto('/admin?menu=session');
    for (let p = 1; p <= 4; p++) {
      await page.getByRole('button', { name: String(p), exact: true }).click();
      const n = await page.getByRole('button', { name: '상세' }).count();
      for (let i = 0; i < n; i++) {
        await page.getByRole('button', { name: '상세' }).nth(i).click();
        const dialog = page.getByRole('dialog');
        const labels = await dialog.locator('[title]').evaluateAll((els) => els.map((e) => e.getAttribute('title') ?? ''));
        const cells = await dialog.locator('td').allTextContents();
        for (const t of [...labels, ...cells]) {
          const m = t.match(/^(\d{2}):\d{2}/);
          if (m) expect(Number(m[1]), `쪽 ${p} · ${i + 1}번째 회차: ${t}`).toBeLessThan(24);
        }
        await page.keyboard.press('Escape');
      }
    }
  });
});

test.describe('채팅 관리', () => {
  test("'삭제된 메시지 포함'을 끄면 방금 삭제한 메시지도 목록에서 빠져야 한다", async ({ page }) => {
    await page.goto('/admin?menu=chat');
    await page.getByRole('checkbox', { name: '삭제된 메시지 포함' }).uncheck();
    await page.getByRole('button', { name: '검색', exact: true }).click();
    const total = page.locator('main').getByText(/^총 \d+건$/);
    const before = Number((await total.textContent())!.match(/\d+/)![0]);
    await page.getByRole('button', { name: '삭제', exact: true }).first().click();
    await expect(total).toHaveText(`총 ${before - 1}건`);
    await expect(page.getByText('삭제됨', { exact: true })).toHaveCount(0);
  });

  test('같은 금칙어는 두 번 등록되지 않고, 모두 지우면 빈 안내가 보여야 한다', async ({ page }) => {
    const warnings: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') warnings.push(m.text()); });
    await page.goto('/admin?menu=chat');
    await page.getByRole('button', { name: '금칙어 사전' }).click();
    const input = page.getByPlaceholder('금칙어 입력');
    await input.fill('테스트어');
    await page.getByRole('button', { name: '등록' }).click();
    await input.fill('테스트어');
    await page.getByRole('button', { name: '등록' }).click();
    await expect(page.getByRole('cell', { name: '테스트어', exact: true })).toHaveCount(1);
    expect(warnings.filter((w) => w.includes('same key'))).toEqual([]);

    const del = page.getByRole('button', { name: '삭제', exact: true });
    while (await del.count()) await del.first().click();
    await expect(page.getByText('조회된 데이터가 없습니다.')).toBeVisible();
  });
});

test.describe('운영 정책 설정', () => {
  test('숫자 정책값에 문자나 빈칸을 넣으면 변경 · 일괄 저장이 되지 않아야 한다', async ({ page }) => {
    await page.goto('/admin?menu=policy');
    const row = page.getByRole('row', { name: /재접속 허용 시간/ });
    const input = row.getByRole('textbox');
    await input.fill('abc');
    await expect(row.getByRole('button', { name: '변경' })).toBeDisabled();
    await input.fill('');
    await expect(row.getByRole('button', { name: '변경' })).toBeDisabled();
    await page.getByRole('button', { name: '일괄 저장' }).click();
    await expect(row.locator('td').nth(1)).toHaveText('90');

    // 올바른 숫자는 그대로 저장된다
    await input.fill('120');
    await row.getByRole('button', { name: '변경' }).click();
    await page.getByRole('dialog').getByRole('button', { name: '변경 적용' }).click();
    await expect(row.locator('td').nth(1)).toHaveText('120');
  });
});

test.describe('감사 로그', () => {
  test('종료일 칸을 비우고 검색해도 결과가 0건이 되면 안 된다', async ({ page }) => {
    await page.goto('/admin?menu=audit');
    await page.locator('input[type="date"]').nth(1).fill('');
    await page.getByRole('button', { name: '검색', exact: true }).click();
    await expect(page.getByText('조회된 데이터가 없습니다.')).toHaveCount(0);
  });
});
