// Fork probe: bind an LED (BOOL) to an INT tag, a BOOL tag and an undeclared name, and read the Inspector's marks.
export default async function (page, tools) {
  const out = {}
  await page.getByRole('tab', { name: 'PLC', exact: true }).first().click().catch(() => page.getByText('PLC', { exact: true }).first().click())
  await tools.wait(2000)
  await page.getByTestId('plc-act-templates').click()
  await tools.wait(500)
  await page.getByText('Part counter', { exact: true }).first().click()
  await page.getByTestId('plc-template-text').check()
  await page.getByTestId('plc-template-add').click()
  await tools.wait(2500)
  const ids = await page.evaluate(() => {
    const c = window.__oip.controller
    const st = c.store
    const mk = (id, pkgId, x, tag) => {
      const pkg = st.getState().bundledPackages.find((p) => p.id === pkgId)
      return { id, type: 'part', packageId: pkgId, position: [x, 0, 0], rotationY: 0, params: Object.fromEntries(Object.entries(pkg.params).map(([k, v]) => [k, v.default])) , name: id }
    }
    const s = st.getState().scene
    const parts = [mk('ledA', 'oip.led-red', 0), mk('ledB', 'oip.led-green', 1), mk('ledC', 'oip.led-amber', 2)]
    parts[0].params.tag = 'PartCounter.Count'
    parts[1].params.tag = 'PartCounter.Full'
    parts[2].params.tag = 'Nope'
    const pk = st.getState().bundledPackages.filter((p) => ['oip.led-red', 'oip.led-green', 'oip.led-amber'].includes(p.id))
    st.commit('leds', { ...s, parts: [...s.parts, ...parts], packages: [...(s.packages ?? []), ...pk] })
    return parts.map((p) => p.id)
  })
  for (const id of ids) {
    await page.evaluate((i) => window.__oip.controller.store.select(i), id)
    await tools.wait(2500)
    out[id] = await page.getByTestId('tag-warn').evaluateAll((els) => els.map((e) => e.getAttribute('title'))).catch(() => [])
    out[id + '_ok'] = await page.getByTestId('tag-status').evaluateAll((els) => els.map((e) => e.getAttribute('title'))).catch(() => [])
  }
  return out
}
