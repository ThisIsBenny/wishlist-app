import { test, expect } from '@playwright/test'

// Tests run fullyParallel — each needs its own account (register throttling
// and duplicate-email 409s otherwise).
const makeEmail = (): string =>
  `upload-test-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}@example.com`
const TEST_PASSWORD = 'TestPass123!'

test.describe('Profile image upload', () => {
  test('downscales a large upload into an inline data URL that passes validation', async ({
    page,
  }) => {
    await page.goto('/register')
    await page.locator('input[type="email"]').fill(makeEmail())
    await page.locator('input[type="password"]').fill(TEST_PASSWORD)
    // Note: ButtonBase renders <button> without a type attribute, so
    // [type="submit"] selectors never match — scope by form instead.
    await page.getByRole('button', { name: /create account/i }).click()
    await page.waitForURL('/', { timeout: 10000 })

    await page.goto('/create-wishlist')

    const slug = `upload-${Date.now()}`
    await page.locator('input[name="title"]').fill('Upload Test')
    await page.locator('input[name="slugUrlText"]').fill(slug)
    // The required-native text field gets a placeholder value; the picked
    // file overrides it on submit (values.imageFile || values.imageSrc).
    await page
      .locator('input[name="imageSrc"]')
      .fill('https://example.com/img.jpg')

    // Real high-entropy PNG far above the pixel and byte limits: the form
    // must downscale + re-encode it client-side instead of sending an
    // oversized data URL that the backend transport would reject.
    const screenshot = await page.screenshot()
    await page
      .locator('input[type="file"]')
      .setInputFiles([
        { name: 'big.png', mimeType: 'image/png', buffer: screenshot },
      ])

    // Two buttons live inside the form (InputFile's "click here" + Save).
    await page.getByRole('button', { name: /save/i }).click()
    await page.waitForURL(new RegExp(`/${slug}$`), { timeout: 10000 })

    const response = await page.request.get(`/api/wishlist/${slug}`)
    expect(response.status()).toBe(200)
    const wishlist = await response.json()
    expect(wishlist.imageSrc).toMatch(/^data:image\/jpeg;base64,/)
    expect((wishlist.imageSrc as string).length).toBeLessThan(100_000)
  })

  test('creates a wishlist from a file upload alone (no image URL)', async ({
    page,
  }) => {
    await page.goto('/register')
    await page.locator('input[type="email"]').fill(makeEmail())
    await page.locator('input[type="password"]').fill(TEST_PASSWORD)
    await page.getByRole('button', { name: /create account/i }).click()
    await page.waitForURL('/', { timeout: 10000 })

    await page.goto('/create-wishlist')

    const slug = `upload-only-${Date.now()}`
    await page.locator('input[name="title"]').fill('Upload Only Test')
    await page.locator('input[name="slugUrlText"]').fill(slug)
    // Deliberately leave the Image-URL field empty: the file must be enough.

    const screenshot = await page.screenshot()
    await page
      .locator('input[type="file"]')
      .setInputFiles([
        { name: 'big.png', mimeType: 'image/png', buffer: screenshot },
      ])

    await page.getByRole('button', { name: /save/i }).click()
    await page.waitForURL(new RegExp(`/${slug}$`), { timeout: 10000 })

    const response = await page.request.get(`/api/wishlist/${slug}`)
    expect(response.status()).toBe(200)
    const wishlist = await response.json()
    expect(wishlist.imageSrc).toMatch(/^data:image\/jpeg;base64,/)
  })
})
