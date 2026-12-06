// Fork probe: build two first-automation programs in one project, then read the Problems panel and use its filters.
export default async function (page, tools) {
  const out = {}
  await page.getByRole('tab', { name: 'PLC', exact: true }).first().click().catch(() => page.getByText('PLC', { exact: true }).first().click())
  await tools.wait(2000)
  for (const title of ['Blinking lamp', 'Traffic light']) {
    await page.getByTestId('plc-act-assistant').click()
    await tools.wait(500)
    await page.getByText(title, { exact: true }).first().click()
    await page.getByTestId('plc-assistant-build').click()
    await tools.wait(2500)
  }
  await page.getByRole('tab', { name: 'Problems', exact: true }).first().click().catch(() => page.getByText('Problems', { exact: true }).first().click())
  await tools.wait(3000)
  out.head = await page.locator('.problems-head').innerText()
  out.rows = await page.locator('.problems-row').evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ')))
  await page.getByTestId('problems-filter-all').click()
  await tools.wait(500)
  out.allRows = await page.locator('.problems-row').count()
  await page.getByTestId('problems-filter-error').click()
  await tools.wait(500)
  out.errorRows = await page.locator('.problems-row').count()
  await page.getByTestId('problems-filter-note').click()
  await tools.wait(500)
  out.noteLines = await page.locator('.problems-note').count()
  await page.evaluate(() => { window.__copied = null; navigator.clipboard.writeText = (t) => { window.__copied = t; return Promise.resolve() } })
  await page.evaluate(() => { const st = window.__oip.controller.store; const s = st.getState().scene; st.commit('break', { ...s, parts: s.parts.map((p) => (p.name === 'Enable' ? { ...p, params: { ...p.params, tag: 'Nope' } } : p)) }) })
  await tools.wait(2500)
  out.afterBreak = await page.locator('.problems-head').innerText()
  await page.getByTestId('problems-filter-all').click()
  await page.getByTestId('problems-copy').click()
  await tools.wait(500)
  out.copied = await page.evaluate(() => window.__copied)
  return out
}
