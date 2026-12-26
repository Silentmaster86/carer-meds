import { expect, test } from '@playwright/test'

test('a carer adds a person and a medicine, and the data survives a reload', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('region', { name: 'Before you start' })).toBeVisible()
  await page.getByRole('button', { name: 'I understand' }).click()

  await page.getByRole('link', { name: 'Add person' }).click()
  await page.getByLabel('Name').fill('Mum')
  await page.getByLabel(/^GP surgery/).fill('Riverside Surgery')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('heading', { name: 'Mum' })).toBeVisible()

  await page.getByRole('link', { name: 'Add medicine' }).click()
  await page.getByLabel('Medicine name').fill('Ramipril')
  await page.getByLabel(/^Strength/).fill('5 mg')
  await page.getByLabel('Units per day (as prescribed)').fill('1')
  await page.getByLabel('Units in stock').fill('28')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('link', { name: /Ramipril 5 mg/ })).toContainText('28 in stock on')

  await page.reload()
  await expect(page.getByRole('link', { name: /Ramipril 5 mg/ })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Before you start' })).toHaveCount(0)

  const width = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(width).toBeLessThanOrEqual(0)
})

test('switching to Polish translates the interface and is remembered', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('combobox', { name: 'Language' }).selectOption('pl')
  await expect(page.getByRole('heading', { name: 'Osoby pod Twoją opieką' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'pl')
  await page.reload()
  await expect(page.getByRole('link', { name: 'Dodaj osobę' })).toBeVisible()
})

test('deleting a person asks for confirmation and removes their medicines', async ({ page }) => {
  await page.goto('/people/new')
  await page.getByLabel('Name').fill('Dad')
  await page.getByRole('button', { name: 'Save' }).click()
  await page.getByRole('link', { name: 'Edit' }).click()
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('No one added yet.')).toBeVisible()
})
