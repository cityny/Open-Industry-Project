export default async function (page, tools) {
  await page.getByRole('tab', { name: 'PLC', exact: true }).first().click().catch(() => page.getByText('PLC', { exact: true }).first().click())
  await tools.wait(2000)
  await page.getByTestId('plc-act-assistant').click()
  await tools.wait(500)
  await page.getByTestId('plc-assistant-build').click()
  await tools.wait(2500)
  await page.evaluate(() => {
    const st = window.__oip.controller.store
    const ids = st.getState().scene.parts.filter((p) => p.type === 'part').map((p) => p.id)
    st.setState({ selectedIds: ids })
  })
  await tools.wait(500)
  await page.mouse.move(700, 300)
  await page.keyboard.press('f')
  await tools.wait(3000)
  await page.evaluate(() => window.__oip.controller.store.setState({ selectedIds: [] }))
  await tools.wait(1500)
  return 'ok'
}
