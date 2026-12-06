// Fork probe: add a ladder starter program from the PLC panel's Templates dialog and read it back.
export default async function (page, tools) {
  await page.getByRole('tab', { name: 'PLC', exact: true }).first().click().catch(() => page.getByText('PLC', { exact: true }).first().click())
  await tools.wait(2500)
  await page.getByTestId('plc-act-templates').click()
  await tools.wait(800)
  await page.getByTestId('plc-template-add').click()
  await tools.wait(2500)
  const s = await tools.state()
  return { hasLadder: s.stProgram.includes('LADDER'), program: s.stProgram.split('\n').slice(0, 14), ladderSheetShown: await page.locator('[data-testid^="ld-"], .ld-sheet, .ladder-sheet').count() }
}
