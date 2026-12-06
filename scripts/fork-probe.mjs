// Drive the running dev server (npm run dev, or the one scripts/fork-dev.sh starts, on port 5198: the thumbnail generator owns 5197) with a native headless browser and
// run a probe script against it. The probe default-exports async (page, tools) => any value, which is printed as JSON.
//   node scripts/fork-probe.mjs e2e/probes/pilot-build.mjs [--url http://127.0.0.1:5198/app/?hook] [--shot out.png]
// tools: { wait(ms), state(), settle() }. The page has window.__oip (the ?hook query). Software GL, so frames are slow.
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const args = process.argv.slice(2)
const probe = args.find((a) => !a.startsWith('--') && !/^https?:/.test(a))
const opt = (name, fallback) => {
  const i = args.indexOf('--' + name)
  return i >= 0 ? args[i + 1] : fallback
}
if (!probe) throw new Error('usage: node scripts/fork-probe.mjs <probe.mjs> [--url U] [--shot file]')
const url = opt('url', 'http://127.0.0.1:5198/app/?hook')
const shot = opt('shot', null)

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } })
page.setDefaultTimeout(120000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
await page.goto(url, { waitUntil: 'load', timeout: 120000 })
await page.waitForFunction(() => window.__oip && window.__oip.controller, null, { timeout: 120000 })
await page.waitForTimeout(8000)
const tools = {
  wait: (ms) => page.waitForTimeout(ms),
  state: () => page.evaluate(() => window.__oip.controller.store.getState()),
  // one controller tick: the headless page renders only on input, so a probe that waits for a frame forces it
  settle: () => page.evaluate(() => window.__oip.controller.tick(0.016)),
}
const mod = await import(pathToFileURL(resolve(probe)).href)
const result = await mod.default(page, tools)
if (shot) await page.screenshot({ path: shot, timeout: 150000 })
console.log(JSON.stringify({ result, errors }, null, 2))
await browser.close()
