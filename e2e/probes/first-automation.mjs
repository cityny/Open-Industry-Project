// Fork probe: build "Start and stop a conveyor" with the assistant, press Play, click Start, and read the signals.
export default async function (page, tools) {
  await page.getByRole('tab', { name: 'PLC', exact: true }).first().click().catch(() => page.getByText('PLC', { exact: true }).first().click())
  await tools.wait(2500)
  await page.getByTestId('plc-act-assistant').click()
  await tools.wait(800)
  await page.getByTestId('plc-assistant-build').click()
  await tools.wait(3000)
  const s = await tools.state()
  return {
    parts: s.scene.parts.filter((p) => p.type === 'part').map((p) => ({ id: p.id, pkg: p.packageId, name: p.name, pos: p.position.map((v) => +v.toFixed(2)), tags: Object.fromEntries(Object.entries(p.params).filter(([k, v]) => /tag$/i.test(k) && v)) })),
    program: s.stProgram.split('\n').slice(0, 3),
    controller: s.controller ? s.controller.programs : null,
  }
}
