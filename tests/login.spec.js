const { test, expect } = require('@playwright/test');

test.describe('Авторизация', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('https://pre.pasdel.ru/');
    await page.waitForSelector('#loginForm');
  });

  test('Успешная авторизация с валидными данными', async ({ page }, testInfo) => {
    testInfo.annotations.push({ type: 'feature', description: 'Авторизация' });
    testInfo.annotations.push({ type: 'severity', description: 'critical' });

    await page.fill('#loginEmail', 'test@example.com');
    await page.fill('#loginPassword', 'password123');
    
    await page.click('#authBtn');
    
    await page.waitForTimeout(2000);
    
    const errorVisible = await page.isVisible('#loginError:has-text("неверный")');
    expect(errorVisible).toBeFalsy();
    
    const screenshot = await page.screenshot();
    await testInfo.attach('after-login', {
      body: screenshot,
      contentType: 'image/png'
    });
  });

  test('Авторизация с неверным паролем', async ({ page }, testInfo) => {
    testInfo.annotations.push({ type: 'feature', description: 'Авторизация' });
    testInfo.annotations.push({ type: 'severity', description: 'normal' });

    await page.fill('#loginEmail', 'test@example.com');
    await page.fill('#loginPassword', 'wrongpassword');
    
    await page.click('#authBtn');
    
    await page.waitForSelector('#loginError:not(:empty)', { timeout: 5000 });
    
    const errorText = await page.textContent('#loginError');
    expect(errorText).toMatch(/неверный|Неверный/i);
    
    await testInfo.attach('error-message', {
      body: errorText,
      contentType: 'text/plain'
    });
  });

  test('Авторизация с несуществующим email', async ({ page }) => {
    await page.fill('#loginEmail', `nonexistent${Date.now()}@example.com`);
    await page.fill('#loginPassword', 'password123');
    
    await page.click('#authBtn');
    
    await page.waitForSelector('#loginError:not(:empty)', { timeout: 5000 });
    const errorText = await page.textContent('#loginError');
    expect(errorText).toBeTruthy();
  });

  test('Проверка валидации пустых полей', async ({ page }) => {
    await page.click('#authBtn');
    
    const emailValid = await page.evaluate(() => {
      const email = document.querySelector('#loginEmail');
      return email.checkValidity();
    });
    expect(emailValid).toBeFalsy();
  });

  test('Проверка формата email', async ({ page }) => {
    await page.fill('#loginEmail', 'invalid-email');
    await page.fill('#loginPassword', 'password123');
    
    const isEmailValid = await page.evaluate(() => {
      const email = document.querySelector('#loginEmail');
      return email.checkValidity();
    });
    expect(isEmailValid).toBeFalsy();
  });
});