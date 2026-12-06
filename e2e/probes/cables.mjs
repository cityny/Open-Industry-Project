// Fork probe: build the first automation (it includes a PLC CPU part), and read the cables sent to the view.
export default async function (page, tools) {
  await page.getByRole('tab', { name: 'PLC', exact: true }).first().click().catch(() => page.getByText('PLC', { exact: true }).first().click())
  await tools.wait(2500)
  await page.evaluate(() => {
    const v = window.__oip.controller.view
    const orig = v.setCables.bind(v)
    window.__cableCalls = []
    v.setCables = (c) => { window.__cableCalls.push(c.length); return orig(c) }
  })
  await page.getByTestId('plc-act-assistant').click()
  await tools.wait(500)
  await page.getByTestId('plc-assistant-build').click()
  await tools.wait(3000)
  const calls = await page.evaluate(() => window.__cableCalls)
  const line = await page.getByTestId('plc-act-line').innerText()
  return { cableCalls: calls, line, cableGroupChildren: await page.evaluate(() => window.__oip.view.cables.root.children.length), visible: await page.evaluate(() => window.__oip.view.cables.root.visible) }
}
