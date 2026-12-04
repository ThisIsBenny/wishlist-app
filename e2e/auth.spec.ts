import { test, expect } from '@playwright/test'

const TEST_PASSWORD = 'TestPass123!'
// Tests run fullyParallel — each registers its own account (register
// throttling and duplicate-email 409s otherwise).
const makeEmail = (): string =>
  `test-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}@example.com`

// ButtonBase renders <button> w/o a type attribute: [type="submit"]
// selectors never match — use role-based selectors instead. Tests are
// fullyParallel, so each registers its own user and never relies on
// another test having run first.

test.describe('Authentication', () => {
  test('should load login page', async ({ page }) => {
    await page.goto('/login')
    await expect(page.locator('h1')).toContainText(/login/i, { timeout: 10000 })
  })

  test('should register a new user and redirect to home', async ({ page }) => {
    await page.goto('/register')
    await page.waitForSelector('input[type="email"]', { timeout: 10000 })

    await page.locator('input[type="email"]').fill(makeEmail())
    await page.locator('input[type="password"]').fill(TEST_PASSWORD)
    await page
      .getByRole('button', { name: /create account|konto erstellen/i })
      .click()

    await page.waitForURL('/', { timeout: 10000 })
    const cookies = await page.context().cookies()
    const accessTokenCookie = cookies.find((c) => c.name === 'access_token')
    expect(accessTokenCookie).toBeTruthy()
  })

  test('should login with credentials and redirect to home', async ({
    page,
  }) => {
    // Register first so the login below has a valid account (tests are
    // isolated per worker).
    const email = makeEmail()
    await page.goto('/register')
    await page.locator('input[type="email"]').fill(email)
    await page.locator('input[type="password"]').fill(TEST_PASSWORD)
    await page
      .getByRole('button', { name: /create account|konto erstellen/i })
      .click()
    await page.waitForURL('/', { timeout: 10000 })
    await page.context().clearCookies()

    await page.goto('/login')
    await page.waitForSelector('input[type="email"]', { timeout: 10000 })
    await page.locator('input[type="email"]').fill(email)
    await page.locator('input[type="password"]').fill(TEST_PASSWORD)
    await page.getByRole('button', { name: /login|anmelden/i }).click()

    await page.waitForURL('/', { timeout: 10000 })
    const cookies = await page.context().cookies()
    const accessTokenCookie = cookies.find((c) => c.name === 'access_token')
    expect(accessTokenCookie).toBeTruthy()
  })

  test('should redirect to login for protected route', async ({ page }) => {
    await page.goto('/create-wishlist')
    await expect(page).toHaveURL(/login/, { timeout: 10000 })
  })

  test('should logout and clear cookies', async ({ page }) => {
    await page.goto('/register')
    await page.locator('input[type="email"]').fill(makeEmail())
    await page.locator('input[type="password"]').fill(TEST_PASSWORD)
    await page
      .getByRole('button', { name: /create account|konto erstellen/i })
      .click()
    await page.waitForURL('/', { timeout: 10000 })
    // The header renders the logout action only once /api/auth/me resolved.
    await page.waitForSelector('[data-testid="logout-button"]', {
      timeout: 10000,
    })

    await page.locator('[data-testid="logout-button"]').click()

    const cookies = await page.context().cookies()
    const accessTokenCookie = cookies.find((c) => c.name === 'access_token')
    // The server clears the cookie (maxAge 0); browsers may either drop it
    // or keep it with an empty value — both must result in no token.
    expect(accessTokenCookie?.value ?? '').toBe('')
  })
})
