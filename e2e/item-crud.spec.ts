import { test, expect } from '@playwright/test'

const TEST_PASSWORD = 'TestPass123!'
// Tests run fullyParallel — each registers its own account (register
// throttling and duplicate-email 409s otherwise).
const makeEmail = (): string =>
  `item-test-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}@example.com`

test.describe('Item CRUD', () => {
  test('should display wishlist detail page after login', async ({ page }) => {
    await page.goto('/register')
    await page.waitForSelector('input[type="email"]', { timeout: 10000 })
    await page.locator('input[type="email"]').fill(makeEmail())
    await page.locator('input[type="password"]').fill(TEST_PASSWORD)
    // ButtonBase renders <button> w/o a type attribute: [type="submit"]
    // selectors never match — use role-based selectors instead.
    await page
      .getByRole('button', { name: /create account|konto erstellen/i })
      .click()
    await page.waitForURL('/', { timeout: 10000 })

    // Seed the wishlist via the authenticated API context, then verify the
    // homepage tile navigates to the detail page.
    const slug = `item-crud-${Date.now()}`
    const create = await page.request.post('/api/wishlist', {
      data: { title: 'Item CRUD Wishlist', slugUrlText: slug, public: true },
    })
    expect(create.status()).toBe(201)

    await page.goto('/')
    const wishlistLink = page.locator(`a[href="/${slug}"]`)
    await expect(wishlistLink).toBeVisible({ timeout: 10000 })
    await wishlistLink.click()
    await expect(page).toHaveURL(new RegExp(`/${slug}$`), { timeout: 10000 })
    // DetailView renders the wishlist title as an h1 heading.
    await expect(
      page.getByRole('heading', { name: /Item CRUD Wishlist/i })
    ).toBeVisible({ timeout: 10000 })
  })
})
