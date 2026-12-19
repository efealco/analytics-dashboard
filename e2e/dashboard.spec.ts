import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

/** Collects console errors and failed requests to our own origin. */
function trackProblems(page: import('@playwright/test').Page) {
  const problems: string[] = []
  page.on('console', msg => {
    if (msg.type() === 'error') problems.push(`console: ${msg.text()}`)
  })
  page.on('pageerror', err => problems.push(`pageerror: ${err.message}`))
  page.on('requestfailed', req => {
    if (req.url().startsWith('http://localhost')) problems.push(`request failed: ${req.url()}`)
  })
  return problems
}

test.describe('dashboard (demo mode)', () => {
  test('loads with data and charts', async ({ page }) => {
    const problems = trackProblems(page)
    await page.goto('/')

    await expect(page.getByRole('heading', { name: 'Overview', level: 1 })).toBeVisible()
    await expect(page.getByText('Total visitors')).toBeVisible()
    await expect(page.getByRole('img', { name: /Revenue/ }).first()).toBeVisible()
    await expect(page.getByText('View data table').first()).toBeVisible()
    expect(problems).toEqual([])
  })

  test('Ask your data renders a chart from a suggested question', async ({ page }) => {
    const problems = trackProblems(page)
    await page.goto('/')

    await page.getByRole('button', { name: 'Which channel converts best?' }).click()
    await expect(page.getByText('Why this chart:')).toBeVisible({ timeout: 10_000 })
    await expect(page.getByRole('img', { name: /Conversion rate by channel/i })).toBeVisible()

    await page.getByRole('button', { name: 'Pin to dashboard' }).click()
    await expect(page.getByRole('heading', { name: 'Pinned charts' })).toBeVisible()
    expect(problems).toEqual([])
  })

  test('insights stream into the panel', async ({ page }) => {
    const problems = trackProblems(page)
    await page.goto('/')

    await page.getByRole('button', { name: 'Generate insights' }).click()
    const output = page.getByLabel('Generated insights')
    await expect(output).toContainText('Trends', { timeout: 15_000 })
    await expect(output).toContainText('Suggested actions', { timeout: 15_000 })
    expect(problems).toEqual([])
  })

  test('theme toggle switches the document theme', async ({ page }) => {
    await page.goto('/')
    const toggle = page.getByRole('button', { name: /^Theme: / })
    await toggle.click() // auto -> light
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await toggle.click() // light -> dark
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  })

  test('is usable on a phone-sized viewport without horizontal scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Overview', level: 1 })).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)
  })

  test('has no serious or critical accessibility violations', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('img', { name: /Revenue/ }).first()).toBeVisible()
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
    const serious = results.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')
    expect(serious.map(v => `${v.id}: ${v.help}`)).toEqual([])
  })

  test('dark theme also passes the accessibility check', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('analytics-theme', JSON.stringify({ state: { preference: 'dark' }, version: 0 }))
    })
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(page.getByRole('img', { name: /Revenue/ }).first()).toBeVisible()
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
    const serious = results.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')
    expect(serious.map(v => `${v.id}: ${v.help}`)).toEqual([])
  })
})
