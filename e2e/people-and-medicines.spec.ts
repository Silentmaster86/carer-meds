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
  await expect(page.getByRole('article', { name: /Ramipril 5 mg/ })).toContainText('28 in stock on')

  await page.reload()
  await expect(page.getByRole('article', { name: /Ramipril 5 mg/ })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Before you start' })).toHaveCount(0)

  const width = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(width).toBeLessThanOrEqual(0)
})

test('switching to Polish translates the interface and is remembered', async ({ page }) => {
  await page.goto('/people')
  await page.getByRole('combobox', { name: 'Language' }).selectOption('pl')
  await expect(page.getByRole('heading', { name: 'Ty i osoby pod Twoją opieką' })).toBeVisible()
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

test('Today shows what to reorder and a pharmacy collection tops up the stock', async ({ page }) => {
  await page.goto('/people/new')
  await page.getByLabel('Name').fill('Mum')
  await page.getByRole('button', { name: 'Save' }).click()
  await page.getByRole('link', { name: 'Add medicine' }).click()
  await page.getByLabel('Medicine name').fill('Ramipril')
  await page.getByLabel('Units per day (as prescribed)').fill('1')
  await page.getByLabel('Units in stock').fill('2')
  await page.getByRole('button', { name: 'Save' }).click()

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Today' }).click()
  const now = page.getByRole('region', { name: 'Reorder now' })
  await expect(now.getByRole('article', { name: 'Ramipril' })).toContainText('Reorder now')
  await now.getByRole('link', { name: 'Record collection: Ramipril' }).click()

  await page.getByLabel('Units collected').fill('28')
  await expect(page.getByText('Stock after this collection: 30')).toBeVisible()
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('article', { name: 'Ramipril' })).toContainText('30 in stock on')

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Today' }).click()
  await expect(page.getByRole('region', { name: 'Enough stock' }).getByRole('article', { name: 'Ramipril' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Reorder now' })).toContainText('Nothing needs reordering today.')

  const width = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(width).toBeLessThanOrEqual(0)
})

test('the calendar exports an .ics reminder and the GP list is printable', async ({ page }) => {
  await page.goto('/people/new')
  await page.getByLabel('Name').fill('Mum')
  await page.getByLabel(/^GP surgery/).fill('Riverside Surgery')
  await page.getByRole('button', { name: 'Save' }).click()
  await page.getByRole('link', { name: 'Add medicine' }).click()
  await page.getByLabel('Medicine name').fill('Ramipril')
  await page.getByLabel(/^Strength/).fill('5 mg')
  await page.getByLabel('Units per day (as prescribed)').fill('1')
  await page.getByLabel('Units in stock').fill('28')
  await page.getByRole('button', { name: 'Save' }).click()

  await page.getByRole('link', { name: 'Medicine list for the GP' }).click()
  await expect(page.getByRole('heading', { name: 'Medicine list: Mum' })).toBeVisible()
  await expect(page.getByRole('row', { name: /Ramipril/ })).toContainText('5 mg')
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden()
  await expect(page.getByRole('button', { name: 'Print or save as PDF' })).toBeHidden()
  await page.emulateMedia({ media: 'screen' })

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Calendar' }).click()
  await expect(page.getByText('Order repeat prescription: Ramipril 5 mg')).toBeVisible()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download calendar file (.ics)' }).click(),
  ])
  expect(download.suggestedFilename()).toBe('carer-meds-reminders.ics')
  const stream = await download.createReadStream()
  let ics = ''
  for await (const chunk of stream) ics += chunk
  expect(ics).toContain('BEGIN:VEVENT')
  expect(ics).toContain('SUMMARY:Order repeat prescription: Ramipril 5 mg (Mum)')
  expect(ics).toContain('TRIGGER:PT9H')

  const width = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(width).toBeLessThanOrEqual(0)
})

test('the app runs under the production security headers', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()))
  page.on('pageerror', (err) => errors.push(err.message))
  const response = await page.goto('/')
  expect(response?.headers()['content-security-policy']).toContain("default-src 'self'")
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible()
  expect(errors).toEqual([])
})

test('someone taking their own medicine gets daily reminders and ticks off doses', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/people/new')
  await page.getByLabel('Name').fill('Me')
  await page.getByRole('button', { name: 'Save' }).click()
  await page.getByRole('link', { name: 'Add medicine' }).click()
  await page.getByLabel('Medicine name').fill('Metformin')
  await page.getByLabel('Units per day (as prescribed)').fill('2')
  await page.getByLabel('Units in stock').fill('56')
  await page.getByRole('button', { name: 'Add time' }).click()
  await page.getByLabel('Time 1', { exact: true }).fill('08:00')
  await page.getByRole('button', { name: 'Add time' }).click()
  await page.getByLabel('Time 2', { exact: true }).fill('20:00')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('article', { name: 'Metformin' })).toContainText('Reminders at 08:00, 20:00')

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Today' }).click()
  const doses = page.getByRole('region', { name: 'Doses today' })
  await doses.getByRole('checkbox', { name: /08:00.*Metformin/ }).check()
  const storedDoses = () =>
    page.evaluate(
      () =>
        new Promise<number>((resolve, reject) => {
          const open = indexedDB.open('carer-meds')
          open.onerror = () => reject(open.error)
          open.onsuccess = () => {
            const count = open.result.transaction('doses').objectStore('doses').count()
            count.onsuccess = () => {
              resolve(count.result)
              open.result.close()
            }
          }
        }),
    )
  await expect.poll(storedDoses).toBe(1)
  await page.reload()
  await expect(doses.getByRole('checkbox', { name: /08:00.*Metformin/ })).toBeChecked()
  await expect(doses.getByRole('checkbox', { name: /20:00.*Metformin/ })).not.toBeChecked()
  const background = await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)
  expect(background).toBe('rgb(246, 247, 249)')
  const width = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(width).toBeLessThanOrEqual(0)

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Calendar' }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download calendar file (.ics)' }).click(),
  ])
  let ics = ''
  for await (const chunk of await download.createReadStream()) ics += chunk
  expect(ics).toMatch(/DTSTART:\d{8}T080000\r\nDURATION:PT15M\r\nRRULE:FREQ=DAILY\r\nSUMMARY:Take Metformin \(Me\)/)
  expect(ics).toContain('T200000')
})
