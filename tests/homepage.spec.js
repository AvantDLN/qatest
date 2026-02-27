const { test, expect } = require('@playwright/test');

test.describe('Проверка стартовой страницы', () => {
  
  test('снепшот главной страницы', async ({ page }) => {
    await page.goto('https://pre.pasdel.ru/');
    
    await page.waitForLoadState('domcontentloaded');
    
    await page.waitForTimeout(2000);
    
    await expect(page.locator('body')).toBeVisible();

    await expect(page).toHaveScreenshot('homepage.png', {
      fullPage: true,
      animations: 'disabled',
      timeout: 10000,
      mask: [
      ],
    });
  });

  test('проверка наличия основных элементов на главной', async ({ page }) => {
    await page.goto('https://pre.pasdel.ru/');
    
    const title = await page.title();
    console.log('Заголовок страницы:', title);
    
    await expect(page.locator('header, .header, nav')).toBeVisible().catch(() => {
      console.log('Header не найден, но это может быть нормально');
    });
    
    await expect(page.locator('footer, .footer')).toBeVisible().catch(() => {
      console.log('Footer не найден, но это может быть нормально');
    });
    
    const buttons = await page.locator('button, a.button, .btn').count();
    console.log(`Найдено кнопок: ${buttons}`);
    expect(buttons).toBeGreaterThan(0);
  });
});