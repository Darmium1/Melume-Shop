import { test } from 'node:test';
import assert from 'node:assert/strict';
import { agregar, armarMensaje, subtotal, validar, valido, type Item } from './pedido.ts';

const vestido: Item = { slug: 'vestido', nombre: 'Vestido midi de lino', precio: 32900, talle: 'M', color: 'Negro', cantidad: 1 };
const remera: Item = { slug: 'remera', nombre: 'Remera estampada kids', precio: 9900, talle: '8', cantidad: 2 };

test('agregar suma cantidades del mismo talle y color, separa los distintos', () => {
  let items = agregar([], vestido);
  items = agregar(items, { ...vestido, cantidad: 2 });
  items = agregar(items, { ...vestido, talle: 'L' });
  assert.deepEqual(items.map((i) => [i.talle, i.cantidad]), [['M', 3], ['L', 1]]);
  assert.equal(agregar([], { ...vestido, cantidad: 50 })[0].cantidad, 20, 'tope de cantidad');
});

test('subtotal y mensaje con envío', () => {
  const items = [vestido, remera];
  assert.equal(subtotal(items), 52700);
  assert.equal(armarMensaje(items, { entrega: 'envio', zona: 'Garupá', barrio: ' Barrio Fátima ', pago: 'Mercado Pago', nombre: ' Ana ' }), [
    '¡Hola! Quiero hacer este pedido:',
    '• 1 × Vestido midi de lino · Talle M · Color Negro · $32.900',
    '• 2 × Remera estampada kids · Talle 8 · $19.800',
    'Subtotal: $52.700',
    'Entrega: Envío a domicilio · Garupá · Barrio Fátima',
    'Pago: Mercado Pago',
    'Nombre: Ana',
    '¿Me confirman stock y costo del envío?',
  ].join('\n'));
});

test('mensaje con retiro no menciona envío', () => {
  const m = armarMensaje([vestido], { entrega: 'retiro', pago: 'Efectivo', nombre: 'Ana' });
  assert.match(m, /Entrega: Retiro en el showroom/);
  assert.match(m, /¿Me confirman stock\?$/);
});

test('validar pide cada dato en orden', () => {
  const ok = { entrega: 'envio', zona: 'Posadas', barrio: 'Villa Sarita', pago: 'Efectivo', nombre: 'Ana' } as const;
  assert.equal(validar([], ok)?.campo, 'items');
  assert.equal(validar([vestido], { ...ok, entrega: '' })?.campo, 'entrega');
  assert.equal(validar([vestido], { ...ok, zona: '' })?.campo, 'zona');
  assert.equal(validar([vestido], { ...ok, barrio: '  ' })?.campo, 'barrio');
  assert.equal(validar([vestido], { ...ok, pago: '' })?.campo, 'pago');
  assert.equal(validar([vestido], { ...ok, nombre: ' ' })?.campo, 'nombre');
  assert.equal(validar([vestido], { entrega: 'retiro', pago: 'Efectivo', nombre: 'Ana' }), null, 'retiro no pide zona');
});

test('valido descarta ítems rotos de localStorage', () => {
  assert.ok(valido(vestido));
  for (const x of [null, {}, { ...vestido, cantidad: 0 }, { ...vestido, precio: 'x' }, { ...vestido, cantidad: 1.5 }]) assert.equal(valido(x), false);
});
