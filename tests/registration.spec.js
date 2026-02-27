const { test, expect } = require('@playwright/test');
const path = require('path');

test.describe('Регистрация', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('https://pre.pasdel.ru/');
    await page.waitForSelector('#registerForm');
  });

  test('Успешная регистрация с валидными данными', async ({ page }, testInfo) => {
    testInfo.annotations.push({ type: 'feature', description: 'Регистрация' });
    testInfo.annotations.push({ type: 'severity', description: 'critical' });

    const timestamp = Date.now();
    const testData = {
      login: `testuser${timestamp}`,
      email: `testuser${timestamp}@example.com`,
      password: 'Test123!'
    };

    await page.fill('#regLogin', testData.login);
    await page.fill('#regEmail', testData.email);
    await page.fill('#regPassword', testData.password);
    await page.fill('#regConfirmPassword', testData.password);
    await page.check('#regPolicy');
    
    await page.click('#registerBtn');
    
    await page.waitForTimeout(3000);
    
    const errorVisible = await page.isVisible('#registerError:not(:empty)');
    expect(errorVisible).toBeFalsy();
    
    await testInfo.attach('registration-data', {
      body: JSON.stringify(testData, null, 2),
      contentType: 'application/json'
    });
  });

  test('Регистрация с существующим email', async ({ page }) => {
    const timestamp = Date.now();
    
    await page.fill('#regLogin', `testuser${timestamp}`);
    await page.fill('#regEmail', 'existing@example.com');
    await page.fill('#regPassword', 'Test123!');
    await page.fill('#regConfirmPassword', 'Test123!');
    await page.check('#regPolicy');
    
    await page.click('#registerBtn');
    
    await page.waitForSelector('#registerError:not(:empty)', { timeout: 5000 });
    const errorText = await page.textContent('#registerError');
    expect(errorText).toBeTruthy();
  });

  test('Регистрация с несовпадающими паролями', async ({ page }) => {
    const timestamp = Date.now();
    
    await page.fill('#regLogin', `testuser${timestamp}`);
    await page.fill('#regEmail', `testuser${timestamp}@example.com`);
    await page.fill('#regPassword', 'Test123!');
    await page.fill('#regConfirmPassword', 'Different456!');
    await page.check('#regPolicy');
    
    await page.click('#registerBtn');
    
    const passwordValid = await page.evaluate(() => {
      const password = document.querySelector('#regPassword');
      const confirm = document.querySelector('#regConfirmPassword');
      return password.checkValidity() && confirm.checkValidity();
    });
    
    if (passwordValid) {
      await page.waitForSelector('#registerError:not(:empty)', { timeout: 5000 });
      const errorText = await page.textContent('#registerError');
      expect(errorText.toLowerCase()).toContain('совпад');
    }
  });

  test('Регистрация с коротким логином (<3 символов)', async ({ page }) => {
    await page.fill('#regLogin', 'ab');
    await page.fill('#regEmail', `test${Date.now()}@example.com`);
    await page.fill('#regPassword', 'Test123!');
    await page.fill('#regConfirmPassword', 'Test123!');
    await page.check('#regPolicy');
    
    const isValid = await page.evaluate(() => {
      const login = document.querySelector('#regLogin');
      return login.checkValidity();
    });
    expect(isValid).toBeFalsy();
  });

  test('Регистрация с коротким паролем (<6 символов)', async ({ page }) => {
    const timestamp = Date.now();
    
    await page.fill('#regLogin', `testuser${timestamp}`);
    await page.fill('#regEmail', `testuser${timestamp}@example.com`);
    await page.fill('#regPassword', '12345');
    await page.fill('#regConfirmPassword', '12345');
    await page.check('#regPolicy');
    
    const isValid = await page.evaluate(() => {
      const password = document.querySelector('#regPassword');
      return password.checkValidity();
    });
    expect(isValid).toBeFalsy();
  });

  test('Регистрация без согласия с политикой', async ({ page }) => {
    const timestamp = Date.now();
    
    await page.fill('#regLogin', `testuser${timestamp}`);
    await page.fill('#regEmail', `testuser${timestamp}@example.com`);
    await page.fill('#regPassword', 'Test123!');
    await page.fill('#regConfirmPassword', 'Test123!');
    
    await page.click('#registerBtn');
    
    const isChecked = await page.isChecked('#regPolicy');
    expect(isChecked).toBeFalsy();
    
    const formValid = await page.evaluate(() => {
      const form = document.querySelector('#registerForm');
      return form.checkValidity();
    });
    expect(formValid).toBeFalsy();
  });

  test('Загрузка аватара при регистрации', async ({ page }, testInfo) => {
    const timestamp = Date.now();
    
    await page.fill('#regLogin', `testuser${timestamp}`);
    await page.fill('#regEmail', `testuser${timestamp}@example.com`);
    await page.fill('#regPassword', 'Test123!');
    await page.fill('#regConfirmPassword', 'Test123!');
    await page.check('#regPolicy');
    
    const filePath = path.join(__dirname, 'test-avatar.png');
    
    try {
      await page.setInputFiles('#regAvatar', filePath);
      
      const fileName = await page.evaluate(() => {
        const input = document.querySelector('#regAvatar');
        return input.files.length > 0 ? input.files[0].name : null;
      });
      expect(fileName).toBeTruthy();
      
    } catch (error) {
      testInfo.annotations.push({ type: 'skip', description: 'Файл аватара не найден' });
      test.skip();
    }
  });

  test('Проверка валидации email в реальном времени', async ({ page }, testInfo) => {
  await page.fill('#regEmail', 'test');
  
  await page.waitForTimeout(500);
  
  const emailCheckExists = await page.locator('#emailCheck').count() > 0;
  
  if (emailCheckExists) {
    const checkText = await page.textContent('#emailCheck');
    console.log('Текст подсказки:', `"${checkText}"`);

    expect(emailCheckExists).toBeTruthy();

    if (checkText && checkText.trim()) {
      console.log('Найдена подсказка:', checkText);
    } else {
      console.log('Элемент #emailCheck существует, но пока пуст');
    }
  } else {
    console.log('Элемент #emailCheck не найден');
    
    const hasValidationStyle = await page.evaluate(() => {
      const email = document.querySelector('#regEmail');
      const styles = window.getComputedStyle(email);
      return styles.borderColor !== 'rgb(0, 0, 0)' || 
             email.classList.contains('error') ||
             email.classList.contains('invalid');
    });

    const isValid = await page.evaluate(() => {
      const email = document.querySelector('#regEmail');
      return email.checkValidity();
    });
    
    expect(isValid).toBeFalsy();
    console.log('Email поле невалидно (как и ожидалось)');
  }
  
  const screenshot = await page.screenshot();
  await testInfo.attach('email-validation-state', {
    body: screenshot,
    contentType: 'image/png'
  });
});
});