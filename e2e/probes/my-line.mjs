// Fork probe: build the first automation, open My line, break one connection, and read the summary each time.
export default async function (page, tools) {
  const out = []
  await page.getByRole('tab', { name: 'PLC', exact: true }).first().click().catch(() => page.getByText('PLC', { exact: true }).first().click())
  await tools.wait(2500)
  await page.getByTestId('plc-act-assistant').click()
  await tools.wait(500)
  await page.getByTestId('plc-assistant-build').click()
  await tools.wait(2500)
  await page.getByTestId('plc-act-line').click()
  await tools.wait(800)
  out.push({ summary: await page.getByTestId('line-summary').innerText() })
  // point the Stop button at a name the program does not declare
  const sel = page.getByTestId('line-field')
  const n = await sel.count()
  out.push({ fields: n })
  await page.screenshot({ path: '/tmp/claude-1000/-home-debian/abf8e3c2-6018-4e11-9255-93b8271dfb31/scratchpad/pb/line1.png', timeout: 150000 })
  await page.evaluate(() => {
    const st = window.__oip.controller.store
    const s = st.getState().scene
    st.commit('break', { ...s, parts: s.parts.map((p) => (p.name === 'Stop' ? { ...p, params: { ...p.params, tag: 'Nope' } } : p)) })
  })
  await tools.wait(1000)
  out.push({ afterBreak: await page.getByTestId('line-summary').innerText() })
  return out
}
