export default async function (page, tools) {
  await page.getByRole('tab', { name: 'PLC', exact: true }).first().click().catch(() => page.getByText('PLC', { exact: true }).first().click())
  await tools.wait(2000)
  await page.getByTestId('plc-act-assistant').click()
  await tools.wait(500)
  await page.getByTestId('plc-assistant-build').click()
  await tools.wait(2500)
  await page.evaluate(() => {
    const st = window.__oip.controller.store
    const belt = st.getState().scene.parts.find((p) => p.packageId === 'oip.belt-conveyor')
    st.select(belt.id)
  })
  await tools.wait(2000)
  const mode = await page.getByTestId('inspector-viewmode').innerText()
  const heads = await page.locator('.inspector-group-head').evaluateAll((els) => els.map((e) => e.textContent + ':' + e.getAttribute('aria-expanded')))
  return { mode, heads }
}
