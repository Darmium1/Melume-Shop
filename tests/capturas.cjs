// Capturas de página completa para revisar el responsive. Con el build servido: npm run capturas [anchos...]  → capturas/
const { chromium } = require('playwright');
const { mkdirSync } = require('node:fs');

const BASE = process.env.BASE_URL || 'http://localhost:4321';
const anchos = process.argv.slice(2).map(Number).filter(Boolean);
const ANCHOS = anchos.length ? anchos : [390, 768, 980, 1440];
const RUTAS = [['/', 'inicio'], ['/mujer', 'mujer'], ['/catalogo?linea=hombre', 'catalogo'], ['/producto/vestido-midi-de-lino', 'producto']];
mkdirSync('capturas', { recursive: true });

(async () => {
  const browser = await chromium.launch();
  for (const ancho of ANCHOS) {
    const ctx = await browser.newContext({ viewport: { width: ancho, height: ancho < 800 ? 844 : 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    for (const [ruta, nombre] of RUTAS) {
      await page.goto(BASE + ruta, { waitUntil: 'networkidle' });
      await page.screenshot({ path: `capturas/${ancho}-${nombre}.png`, fullPage: true });
    }
    // Menu and the order panel with one item.
    await page.getByRole('button', { name: 'Menú', exact: true }).click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `capturas/${ancho}-menu.png` });
    await page.keyboard.press('Escape');
    await page.getByText('M', { exact: true }).click();
    await page.getByText('Negro', { exact: true }).click();
    await page.getByRole('button', { name: 'Agregar al pedido' }).click();
    await page.locator('[data-pedido-abrir]').click();
    await page.getByLabel('Envío a domicilio (Posadas y Garupá)').check();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `capturas/${ancho}-pedido.png` });
    await ctx.close();
  }
  await browser.close();
})();
