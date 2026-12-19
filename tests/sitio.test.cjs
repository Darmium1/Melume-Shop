// E2E del sitio construido. Correr con el build servido (npm run build && npx astro preview) y: npm run test:e2e
// shortcut: usa el Playwright global del entorno (sin @playwright/test en el proyecto); si se suma CI, instalarlo como devDependency.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const BASE = process.env.BASE_URL || 'http://localhost:4321';
const WA = '5493764374722';
const RUTAS = ['/', '/mujer', '/hombre', '/kids', '/catalogo', '/producto/vestido-midi-de-lino'];
const ANCHOS = [390, 768, 980, 1440];

let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser.close(); });

async function abrir(ruta, ancho, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: ancho, height: ancho < 800 ? 844 : 900 }, reducedMotion: opts.motion ?? 'reduce', ...opts.ctx });
  const page = await ctx.newPage();
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  await page.goto(BASE + ruta, { waitUntil: 'networkidle' });
  return { ctx, page, errores };
}
const waNumero = (href) => new URL(href).pathname.slice(1);

for (const ancho of ANCHOS) {
  test(`${ancho}px · links válidos, sin overflow, sin errores, targets ≥ 24px`, async () => {
    for (const ruta of RUTAS) {
      const { ctx, page, errores } = await abrir(ruta, ancho);
      const links = await page.$$eval('a[href]', (as) => as.map((a) => ({ href: a.getAttribute('href'), abs: a.href, target: a.target, rel: a.rel, nombre: (a.getAttribute('aria-label') || a.textContent).trim() })));
      for (const l of links) {
        assert.ok(l.nombre, `link sin nombre: ${l.href}`);
        const u = new URL(l.abs);
        if (u.origin === new URL(BASE).origin) {
          const res = await ctx.request.get(u.origin + u.pathname, { maxRedirects: 0 });
          assert.equal(res.status(), 200, `${l.href} en ${ruta}`);
          if (u.hash) assert.ok((await res.text()).includes(`id="${u.hash.slice(1)}"`), `ancla inexistente: ${l.href}`);
        } else {
          assert.match(u.hostname, /^(wa\.me|www\.instagram\.com|maps\.app\.goo\.gl)$/, `dominio externo inesperado: ${l.abs}`);
          assert.equal(l.target, '_blank', l.abs);
          assert.match(l.rel, /noopener/, l.abs);
        }
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(overflow <= 0, `overflow horizontal de ${overflow}px en ${ruta}`);
      const chicos = await page.$$eval('a, button, select, input:not([type=radio])', (els) =>
        els.filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && !e.closest('dialog:not([open])') && (r.height < 24 || r.width < 24); })
          .map((e) => `${e.tagName} ${e.textContent.trim().slice(0, 30)}`));
      assert.deepEqual(chicos, [], `targets < 24px en ${ruta}`);
      assert.equal(await page.locator('a[href="#main"], a:text-matches("saltar", "i")').count(), 0, 'sin link "saltar al contenido"');
      assert.equal(await page.locator('h1').count(), 1, `un h1 en ${ruta}`);
      assert.deepEqual(errores, [], `errores de consola en ${ruta}`);
      await ctx.close();
    }
  });

  test(`${ancho}px · header fijo, contador visible y menú accesible`, async () => {
    const { ctx, page } = await abrir('/', ancho);
    const header = page.locator('header');
    await page.evaluate(() => scrollTo(0, innerHeight * 3));
    await page.waitForTimeout(100);
    assert.equal(Math.round((await header.boundingBox()).y), 0, 'header fijo arriba');
    assert.ok(await page.locator('[data-pedido-abrir]').isVisible(), 'botón Pedido visible');
    assert.equal(await page.locator('[data-contador]').textContent(), '0');

    const abrirMenu = page.getByRole('button', { name: 'Menú', exact: true });
    const menu = page.locator('#menu');
    await abrirMenu.focus();
    await page.keyboard.press('Enter');
    assert.equal(await abrirMenu.getAttribute('aria-expanded'), 'true');
    const nombres = (await menu.getByRole('link').allTextContents()).map((n) => n.trim());
    assert.deepEqual(nombres.slice(0, 6), ['Mujer', 'Hombre', 'Kids', 'Envíos', 'Cómo comprar', 'Contacto']);
    assert.deepEqual(nombres.slice(6), ['Mujer: @melume.shop', 'Hombre: @melume_men', 'Kids: @bebitos.mv']);
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      assert.ok(await page.evaluate(() => !!document.activeElement.closest('#menu') || document.activeElement === document.body), `Tab ${i + 1} salió del menú`);
    }
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('[aria-controls="menu"]').getAttribute('aria-expanded') === 'false');
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-controls')), 'menu', 'foco vuelve al botón');

    for (const id of ['envios', 'como-comprar', 'contacto']) {
      await abrirMenu.click();
      await menu.locator(`a[href="/#${id}"]`).click();
      await page.waitForFunction((h) => location.hash === h, `#${id}`);
      await page.waitForTimeout(250);
      const top = await page.locator(`#${id}`).evaluate((e) => e.getBoundingClientRect().top);
      const base = (await header.boundingBox()).height;
      const alFondo = await page.evaluate(() => Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 1);
      assert.ok(top >= base - 1 && (top < base + 40 || alFondo), `#${id} en ${top}, header mide ${base}`);
    }
    await ctx.close();
  });

  test(`${ancho}px · volver arriba y WhatsApp flotante`, async () => {
    const { ctx, page } = await abrir('/', ancho, { ctx: { viewport: { width: ancho, height: 600 } } });
    const boton = page.getByRole('button', { name: 'Volver arriba' });
    assert.equal(await boton.isVisible(), false, 'oculto al cargar');
    await page.evaluate(() => scrollTo(0, innerHeight * 1.5));
    await page.waitForTimeout(300);
    const [a, w] = [await boton.boundingBox(), await page.locator('[data-wa-flotante]').boundingBox()];
    assert.ok(a.y + a.height <= w.y, 'no se superpone con WhatsApp');
    await boton.click();
    await page.waitForFunction(() => scrollY === 0);
    assert.equal(await page.evaluate(() => document.activeElement.tagName), 'HEADER');
    await ctx.close();
  });
}

test('WhatsApp: número correcto y nunca visible en textos', async () => {
  for (const ruta of RUTAS) {
    const { ctx, page } = await abrir(ruta, 390);
    const was = await page.$$eval('a[href*="wa.me"]', (as) => as.map((a) => ({ href: a.href, texto: (a.getAttribute('aria-label') || a.textContent).trim() })));
    assert.ok(was.length >= 1);
    if (ruta === '/') assert.ok(was.some((w) => w.texto === 'Escribinos por WhatsApp'), 'botón de Contacto');
    for (const w of was) {
      assert.equal(waNumero(w.href), WA, w.href);
      assert.ok(['Consultanos por WhatsApp', 'Escribinos por WhatsApp'].includes(w.texto), `texto del botón en ${ruta}: ${w.texto}`);
    }
    assert.doesNotMatch(await page.locator('body').innerText(), /3764|374722/, `número visible en ${ruta}`);
    await ctx.close();
  }
});

test('contenido: horarios con "hs", envíos visibles en home, producto y pedido', async () => {
  const { ctx, page } = await abrir('/', 1440);
  const texto = await page.locator('main').innerText();
  assert.match(texto, /Lunes a sábado: 8 a 20 hs/);
  assert.match(texto, /Domingo: 9 a 13 hs/);
  assert.doesNotMatch(texto, /\d h\b/);
  assert.match(await page.locator('#envios').innerText(), /Posadas y Garupá/);
  assert.equal(await page.locator('#envios iframe[loading=lazy][title]').count(), 1, 'minimapa en retiro');
  assert.equal(await page.locator('[data-hero-item] a').count(), 3, 'tres recuadros de línea');
  assert.deepEqual((await page.locator('[data-hero-item]').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()).map((t) => t.split(' ').slice(-2).join(' ')),
    ['Mujer @melume.shop', 'Hombre @melume_men', 'Kids @bebitos.mv']);
  await page.goto(BASE + '/producto/camisa-de-lino');
  assert.match(await page.locator('main').innerText(), /¿Llega a tu zona\?[\s\S]*Posadas y Garupá/);
  assert.match(await page.locator('#pedido').innerText(), /costo del envío y el stock te los confirmamos por WhatsApp/);
  await ctx.close();
});

for (const ancho of ANCHOS) {
  test(`${ancho}px · catálogo: filtros en la URL, compartibles y al recargar`, async () => {
    const { ctx, page } = await abrir('/catalogo', ancho);
    const visibles = () => page.locator('[data-producto]:visible h3').allInnerTexts();
    assert.equal((await visibles()).length, 6);
    await page.getByText('Hombre', { exact: true }).last().click();
    await page.waitForFunction(() => location.search === '?linea=hombre');
    assert.deepEqual((await visibles()).sort(), ['Bermuda de gabardina', 'Camisa de lino']);
    await page.locator('select[name=talle]').selectOption('XL');
    assert.equal(new URL(page.url()).search, '?linea=hombre&talle=XL');
    assert.deepEqual(await visibles(), ['Camisa de lino']);
    assert.equal((await page.locator('[data-resultado]').textContent()).trim(), '1 producto');
    await page.reload({ waitUntil: 'networkidle' });
    assert.deepEqual(await visibles(), ['Camisa de lino'], 'el filtro sobrevive la recarga');
    await page.goto(BASE + '/catalogo?categoria=bebes', { waitUntil: 'networkidle' });
    assert.deepEqual(await visibles(), ['Conjunto de algodón para bebé'], 'link compartido');
    await page.goto(BASE + '/catalogo?linea=kids&talle=XXL', { waitUntil: 'networkidle' });
    assert.ok(await page.locator('[data-sin-resultados]').isVisible(), 'estado vacío');
    await page.getByRole('button', { name: 'Borrar filtros' }).click();
    await page.waitForFunction(() => location.search === '');
    assert.equal((await visibles()).length, 6);
    await ctx.close();
  });

  test(`${ancho}px · pedido: agregar, cantidades, quitar, recarga y mensaje exacto (envío y retiro)`, async () => {
    const { ctx, page } = await abrir('/producto/vestido-midi-de-lino', ancho);
    let destino = null;
    await ctx.route('https://wa.me/**', (r) => { destino = r.request().url(); r.fulfill({ status: 200, body: 'ok' }); });
    const agregar = page.getByRole('button', { name: 'Agregar al pedido' });

    await agregar.click();
    assert.equal(await page.locator('[data-agregar-estado]').textContent(), 'Elegí un talle.', 'pide talle');
    await page.getByText('M', { exact: true }).click();
    await agregar.click();
    assert.equal(await page.locator('[data-agregar-estado]').textContent(), 'Elegí un color.', 'pide color');
    await page.getByText('Negro', { exact: true }).click();
    await page.getByLabel('Cantidad', { exact: true }).fill('2');
    await agregar.click();
    assert.equal(await page.locator('[data-contador]').textContent(), '2');

    await page.goto(BASE + '/producto/remera-estampada-kids', { waitUntil: 'networkidle' });
    assert.equal(await page.locator('[data-contador]').textContent(), '2', 'el pedido sigue al cambiar de página');
    await page.getByText('8', { exact: true }).click();
    await page.getByText('Celeste', { exact: true }).click();
    await agregar.click();
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.locator('[data-contador]').textContent(), '3', 'localStorage mantiene el pedido');

    const abrirPedido = page.locator('[data-pedido-abrir]');
    await abrirPedido.click();
    const panel = page.locator('#pedido');
    assert.ok(await panel.isVisible());
    assert.equal(await panel.locator('[data-subtotal]').textContent(), '$75.700');
    await panel.getByRole('button', { name: 'Uno más de Remera estampada kids' }).click();
    assert.equal(await panel.locator('[data-subtotal]').textContent(), '$85.600');
    await panel.getByRole('button', { name: 'Uno menos de Remera estampada kids' }).click();
    assert.equal(await panel.locator('[data-subtotal]').textContent(), '$75.700');
    assert.equal(await page.locator('[data-contador]').textContent(), '3', 'el contador sigue a las cantidades');

    // Quitar una línea y volver a agregarla desde la ficha.
    await panel.getByRole('button', { name: 'Quitar Remera estampada kids del pedido' }).click();
    assert.equal(await panel.locator('[data-pedido-items] li').count(), 1);
    assert.equal(await panel.locator('[data-subtotal]').textContent(), '$65.800');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('melume-pedido')).length), 1, 'quitar persiste');
    await page.keyboard.press('Escape');
    await page.getByText('8', { exact: true }).click();
    await page.getByText('Celeste', { exact: true }).click();
    await page.getByLabel('Cantidad', { exact: true }).fill('1');
    await agregar.click();
    await abrirPedido.click();
    assert.equal(await panel.locator('[data-subtotal]').textContent(), '$75.700');

    // Tope de 20 unidades por línea.
    const mas = panel.getByRole('button', { name: 'Uno más de Vestido midi de lino' });
    for (let i = 0; i < 18; i++) await mas.click();
    assert.ok(await mas.isDisabled(), 'no pasa de 20');
    assert.equal(await panel.locator('[data-pedido-items] li').first().locator('[data-cantidad]').textContent(), '20');
    const menos = panel.getByRole('button', { name: 'Uno menos de Vestido midi de lino' });
    for (let i = 0; i < 18; i++) await menos.click();
    assert.equal(await panel.locator('[data-subtotal]').textContent(), '$75.700');

    const enviar = panel.getByRole('button', { name: 'Enviar pedido por WhatsApp' });
    await enviar.click();
    assert.equal(destino, null);
    assert.equal(await panel.locator('[data-pedido-error]').textContent(), 'Elegí si querés envío o retiro.');
    await panel.getByLabel('Envío a domicilio (Posadas y Garupá)').check();
    await enviar.click();
    assert.equal(await panel.locator('[data-pedido-error]').textContent(), 'Elegí la zona del envío.');
    await panel.locator('select[name=zona]').selectOption('Garupá');
    await panel.getByLabel('Barrio o dirección').fill('Barrio Fátima');
    await panel.getByLabel('Mercado Pago').check();
    await enviar.click();
    assert.equal(await panel.locator('[data-pedido-error]').textContent(), 'Escribí tu nombre.');
    await panel.getByLabel('Tu nombre').fill('Ana Pérez');
    await enviar.click();
    await page.waitForURL(/wa\.me/, { timeout: 3000 }).catch(() => {});
    assert.ok(destino, 'navega a WhatsApp');
    assert.equal(waNumero(destino), WA);
    assert.equal(new URL(destino).searchParams.get('text'), [
      '¡Hola! Quiero hacer este pedido:',
      '• 2 × Vestido midi de lino · Talle M · Color Negro · $65.800',
      '• 1 × Remera estampada kids · Talle 8 · Color Celeste · $9.900',
      'Subtotal: $75.700',
      'Entrega: Envío a domicilio · Garupá · Barrio Fátima',
      'Pago: Mercado Pago',
      'Nombre: Ana Pérez',
      '¿Me confirman stock y costo del envío?',
    ].join('\n'));

    // Retiro: sin zona ni barrio.
    destino = null;
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.locator('[data-pedido-abrir]').click();
    await panel.getByLabel('Retiro en el showroom').check();
    await panel.getByLabel('Efectivo').check();
    await panel.getByLabel('Tu nombre').fill('Ana');
    await panel.getByRole('button', { name: 'Enviar pedido por WhatsApp' }).click();
    await page.waitForURL(/wa\.me/, { timeout: 3000 }).catch(() => {});
    const msg = new URL(destino).searchParams.get('text');
    assert.match(msg, /Entrega: Retiro en el showroom\nPago: Efectivo\nNombre: Ana\n¿Me confirman stock\?$/);

    // Quitar todo deja el pedido vacío.
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.locator('[data-pedido-abrir]').click();
    await panel.getByRole('button', { name: 'Vaciar pedido' }).click();
    assert.equal(await page.locator('[data-contador]').textContent(), '0');
    assert.ok(await panel.locator('[data-pedido-vacio]').isVisible());
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('[data-pedido-abrir]').getAttribute('aria-expanded') === 'false');
    await ctx.close();
  });

}
test('reduced-motion muestra todo; con motion todo termina visible', async () => {
  const r = await abrir('/', 1440, { motion: 'reduce' });
  const ocultos = await r.page.$$eval('[data-reveal], [data-hero-item]', (els) => els.filter((e) => getComputedStyle(e).visibility === 'hidden' || getComputedStyle(e).opacity !== '1').length);
  assert.equal(ocultos, 0);
  await r.ctx.close();
  const m = await abrir('/', 1440, { motion: 'no-preference' });
  await m.page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 300) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } });
  await m.page.waitForTimeout(1200);
  const pendientes = await m.page.$$eval('[data-reveal], [data-hero-item]', (els) => els.filter((e) => getComputedStyle(e).visibility === 'hidden' || getComputedStyle(e).opacity !== '1').length);
  assert.equal(pendientes, 0, 'todos los reveals terminan visibles');
  assert.deepEqual(m.errores, []);
  await m.ctx.close();
});

const cruzan = (a, b) => a && b && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

for (const ancho of ANCHOS) {
  test(`${ancho}px · header, pedido, WhatsApp flotante y volver arriba no se tapan`, async () => {
    for (const ruta of ['/', '/catalogo', '/producto/vestido-midi-de-lino']) {
      const { ctx, page } = await abrir(ruta, ancho);
      const caja = (sel) => page.locator(sel).first().boundingBox();
      await page.evaluate(() => scrollTo(0, innerHeight * 1.5));
      await page.waitForTimeout(300);
      const [header, wa, arriba, pedido] = await Promise.all(['header', '[data-wa-flotante]', '[data-arriba]', '[data-pedido-abrir]'].map(caja));
      assert.ok(!cruzan(wa, arriba), `WhatsApp y volver arriba se cruzan en ${ruta}`);
      for (const [n, b] of [['WhatsApp', wa], ['volver arriba', arriba]]) assert.ok(!cruzan(header, b), `header tapa ${n} en ${ruta}`);
      const vh = page.viewportSize().height;
      assert.ok(wa.y + wa.height <= vh && arriba.y >= header.y + header.height, `flotantes dentro de pantalla en ${ruta}`);
      // El botón Pedido del header queda arriba de todo y se puede tocar.
      assert.equal(await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('[data-pedido-abrir]'), [pedido.x + pedido.width / 2, pedido.y + pedido.height / 2]), true, `Pedido tapado en ${ruta}`);

      // Al final de la página, el último texto del pie no queda debajo de los flotantes.
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(300);
      const textoPie = await page.locator('footer p').last().boundingBox();
      const [wa2, arriba2] = await Promise.all(['[data-wa-flotante]', '[data-arriba]'].map(caja));
      assert.ok(!cruzan(textoPie, wa2) && !cruzan(textoPie, arriba2), `flotantes tapan el pie en ${ruta}`);

      // Con el pedido abierto, el panel queda encima y su botón de envío se puede tocar.
      if (ruta === '/producto/vestido-midi-de-lino') {
        await page.evaluate(() => scrollTo(0, 0));
        await page.getByText('M', { exact: true }).click();
        await page.getByText('Negro', { exact: true }).click();
        await page.getByRole('button', { name: 'Agregar al pedido' }).click();
      }
      await page.locator('[data-pedido-abrir]').click();
      await page.waitForTimeout(350);
      const panel = page.locator('#pedido');
      for (const sel of ['[data-wa-flotante]', '[data-arriba]', 'header > div']) {
        const b = await caja(sel);
        if (!b || !(await page.locator(sel).first().isVisible())) continue;
        // The modal's backdrop belongs to the dialog, so anything under panel or backdrop hits #pedido.
        const tapado = await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('#pedido'), [b.x + b.width / 2, b.y + b.height / 2]);
        assert.ok(tapado, `${sel} queda por encima del pedido en ${ruta}`);
      }
      const cerrar = await panel.getByRole('button', { name: 'Cerrar pedido' }).boundingBox();
      assert.ok(cerrar.y >= 0, 'cerrar pedido visible');
      if (ruta === '/producto/vestido-midi-de-lino') {
        const enviar = panel.getByRole('button', { name: 'Enviar pedido por WhatsApp' });
        await enviar.scrollIntoViewIfNeeded();
        const e = await enviar.boundingBox();
        assert.equal(await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('[type=submit]'), [e.x + e.width / 2, e.y + e.height / 2]), true, 'Enviar pedido tapado');
        // El encabezado del panel queda fijo al scrollear el formulario.
        assert.ok((await panel.getByRole('button', { name: 'Cerrar pedido' }).boundingBox()).y >= 0, 'cerrar sigue a la vista');
        await page.evaluate(() => localStorage.clear());
      }
      await ctx.close();
    }
  });

  test(`${ancho}px · campos ≥ 16px (sin zoom en iOS) y contraste AA`, async () => {
    for (const ruta of RUTAS) {
      const { ctx, page } = await abrir(ruta, ancho);
      if (ruta === '/') await page.locator('[data-pedido-abrir]').click();
      const chicos = await page.$$eval('input:not([type=radio]):not([type=checkbox]), select, textarea', (els) => els.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => e.name));
      assert.deepEqual(chicos, [], `campos < 16px en ${ruta}`);
      const fallas = await page.evaluate(() => {
        const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number);
        const lum = ([r, g, b]) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
        const fondo = (el) => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length === 3 || c[3] === 1) return c.slice(0, 3); } return [255, 255, 255]; };
        const out = [];
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n; (n = w.nextNode());) {
          const el = n.parentElement;
          if (!n.textContent.trim() || !el.checkVisibility() || el.closest('.sr-only, dialog:not([open]), [aria-hidden=true]')) continue;
          const cs = getComputedStyle(el);
          const [a, b] = [lum(rgb(cs.color)), lum(fondo(el))];
          const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          const grande = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && Number(cs.fontWeight) >= 700);
          if (ratio < (grande ? 3 : 4.5)) out.push(`${n.textContent.trim().slice(0, 30)} (${ratio.toFixed(2)})`);
        }
        return out;
      });
      assert.deepEqual(fallas, [], `contraste bajo en ${ruta}`);
      await ctx.close();
    }
  });
}

test('SEO: Open Graph, schema de tienda y de producto, sitemap', async () => {
  const { ctx, page } = await abrir('/', 1440);
  const ld = () => page.$$eval('script[type="application/ld+json"]', (s) => s.map((x) => JSON.parse(x.textContent)));
  const meta = (p) => page.locator(`meta[property="${p}"], meta[name="${p}"]`).getAttribute('content');
  assert.match(await meta('og:image'), /\/og\.png$/);
  assert.equal(await meta('twitter:card'), 'summary_large_image');
  assert.equal((await ctx.request.get(await meta('og:image'))).status(), 200);
  const [tienda] = await ld();
  assert.equal(tienda['@type'], 'ClothingStore');
  assert.equal(tienda.address.streetAddress, 'Eva Perón y Tambor de Tacuarí');
  assert.deepEqual(tienda.openingHoursSpecification.map((h) => [h.dayOfWeek.length, h.opens, h.closes]), [[6, '08:00', '20:00'], [1, '09:00', '13:00']]);
  const sitemap = await (await ctx.request.get(BASE + '/sitemap.xml')).text();
  const fichas = [...sitemap.matchAll(/<loc>[^<]*\/producto\/([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.equal(fichas.length, 6);
  for (const slug of fichas) {
    await page.goto(`${BASE}/producto/${slug}`);
    const producto = (await ld()).find((x) => x['@type'] === 'Product');
    assert.ok(producto, `schema Product en ${slug}`);
    assert.equal(producto.offers.priceCurrency, 'ARS');
    assert.ok(producto.offers.price > 0);
    assert.match(producto.offers.availability, /schema\.org\/(InStock|OutOfStock)$/);
    assert.match(await page.locator('link[rel=canonical]').getAttribute('href'), new RegExp(`/producto/${slug}$`));
  }
  await ctx.close();
});
