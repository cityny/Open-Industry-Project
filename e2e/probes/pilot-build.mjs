// Fork probe: build from the walk. Place a PLC CPU on a (faked) wall, turn it with the wheel, move it with G, undo.
// Run with the dev server up: node scripts/fork-probe.mjs e2e/probes/pilot-build.mjs
export default async function (page, tools) {
  const out = []
  const parts = () => page.evaluate(() => window.__oip.controller.store.getState().scene.parts.map((p) => p.id + '@' + p.position.map((v) => +v.toFixed(2)).join('/')))
  await page.keyboard.press('p')
  await tools.wait(3000)
  await page.keyboard.press('b')
  await tools.wait(1500)
  await page.getByText('PLC CPU').first().click()
  await tools.wait(2000)
  // the headless pilot cannot look at a wall: make the crosshair hit one facing +X at x = 2
  await page.evaluate(() => {
    window.__oip.controller.view.surfaceAt = () => ({ point: [2, 1, 3], normal: [1, 0, 0], partId: 'wall' })
  })
  await tools.settle()
  await page.mouse.wheel(0, 100)
  await tools.wait(500)
  await tools.settle()
  await page.keyboard.press('e')
  await tools.wait(800)
  out.push({ placed: await parts() })
  await page.keyboard.press('Control+z')
  await tools.wait(800)
  out.push({ afterUndo: await parts() })
  return out
}
