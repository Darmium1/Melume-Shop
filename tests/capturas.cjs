// Capturas para revisar el responsive. Con el build servido: npm run capturas [anchos...]  → capturas/
const { chromium } = require('playwright');
const { mkdirSync } = require('node:fs');

const BASE = process.env.BASE_URL || 'http://localhost:4321';
const anchos = process.argv.slice(2).map(Number).filter(Boolean);
const ANCHOS = anchos.length ? anchos : [390, 768, 980, 1440];
const RUTAS = [['/', 'inicio'], ['/mujer', 'mujer'], ['/catalogo?linea=hombre', 'catalogo'], ['/catalogo?linea=kids&talle=XXL', 'catalogo-vacio'], ['/producto/vestido-midi-de-lino', 'producto']];
mkdirSync('capturas', { recursive: true });

(async () => {
  const browser = await chromium.launch();
  for (const ancho of ANCHOS) {
    const ctx = await browser.newContext({ viewport: { width: ancho, height: ancho < 800 ? 844 : 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const shot = (nombre, fullPage = false) => page.screenshot({ path: `capturas/${ancho}-${nombre}.png`, fullPage });
    for (const [ruta, nombre] of RUTAS) {
      await page.goto(BASE + ruta, { waitUntil: 'networkidle' });
      await shot(nombre, true);
    }
    // Floating buttons over the content, mid-page and at the very bottom.
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.evaluate(() => scrollTo(0, innerHeight * 1.5));
    await page.waitForTimeout(300);
    await shot('flotantes');
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(300);
    await shot('flotantes-pie');

    await page.getByRole('button', { name: 'Menú', exact: true }).click();
    await page.waitForTimeout(300);
    await shot('menu');
    await page.keyboard.press('Escape');

    // Product: validation message, then two lines in the order.
    await page.goto(BASE + '/producto/vestido-midi-de-lino', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Agregar al pedido' }).click();
    await shot('producto-error');
    await page.getByText('M', { exact: true }).click();
    await page.getByText('Negro', { exact: true }).click();
    await page.getByRole('button', { name: 'Agregar al pedido' }).click();
    await page.getByText('L', { exact: true }).click();
    await page.getByText('Natural', { exact: true }).click();
    await page.getByLabel('Cantidad', { exact: true }).fill('2');
    await page.getByRole('button', { name: 'Agregar al pedido' }).click();
    await shot('producto-agregado');
    await page.locator('[data-pedido-abrir]').click();
    await page.getByLabel('Envío a domicilio (Posadas y Garupá)').check();
    await page.waitForTimeout(300);
    await shot('pedido');
    const panel = page.locator('#pedido');
    await panel.getByRole('button', { name: 'Enviar pedido por WhatsApp' }).click();
    await panel.evaluate((p) => p.scrollTo(0, p.scrollHeight));
    await page.waitForTimeout(200);
    await shot('pedido-final');
    await ctx.close();
  }
  await browser.close();
})();
