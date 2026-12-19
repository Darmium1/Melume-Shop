// Pure order logic, shared by the cart panel (browser) and tests (node --test).
export type Item = { slug: string; nombre: string; precio: number; talle?: string; color?: string; cantidad: number };
export type Datos = { entrega: 'envio' | 'retiro' | ''; zona?: string; barrio?: string; pago: string; nombre: string };

export const MAX_CANTIDAD = 20;
export const clave = (i: Pick<Item, 'slug' | 'talle' | 'color'>) => [i.slug, i.talle ?? '', i.color ?? ''].join('|');
export const subtotal = (items: Item[]) => items.reduce((s, i) => s + i.precio * i.cantidad, 0);
export const pesos = (n: number) => '$' + new Intl.NumberFormat('es-AR').format(n);

// Adds an item, merging with an existing line of the same product, size and color.
export function agregar(items: Item[], nuevo: Item): Item[] {
  const k = clave(nuevo);
  const existe = items.find((i) => clave(i) === k);
  if (!existe) return [...items, { ...nuevo, cantidad: Math.min(nuevo.cantidad, MAX_CANTIDAD) }];
  return items.map((i) => (i === existe ? { ...i, cantidad: Math.min(i.cantidad + nuevo.cantidad, MAX_CANTIDAD) } : i));
}

// localStorage is user-editable: keep only well-formed lines.
export const valido = (i: unknown): i is Item => {
  const x = i as Item;
  return !!x && typeof x.slug === 'string' && typeof x.nombre === 'string' && Number.isFinite(x.precio) && x.precio >= 0
    && Number.isInteger(x.cantidad) && x.cantidad >= 1 && x.cantidad <= MAX_CANTIDAD;
};

// Returns the first problem as { campo, mensaje }, or null when the order can be sent.
export function validar(items: Item[], d: Datos): { campo: string; mensaje: string } | null {
  if (!items.length) return { campo: 'items', mensaje: 'Tu pedido está vacío.' };
  if (!d.entrega) return { campo: 'entrega', mensaje: 'Elegí si querés envío o retiro.' };
  if (d.entrega === 'envio' && !d.zona) return { campo: 'zona', mensaje: 'Elegí la zona del envío.' };
  if (d.entrega === 'envio' && !d.barrio?.trim()) return { campo: 'barrio', mensaje: 'Contanos el barrio o la dirección.' };
  if (!d.pago) return { campo: 'pago', mensaje: 'Elegí cómo vas a pagar.' };
  if (!d.nombre.trim()) return { campo: 'nombre', mensaje: 'Escribí tu nombre.' };
  return null;
}

export function armarMensaje(items: Item[], d: Datos): string {
  const linea = (i: Item) => [`• ${i.cantidad} × ${i.nombre}`, i.talle && `Talle ${i.talle}`, i.color && `Color ${i.color}`, pesos(i.precio * i.cantidad)].filter(Boolean).join(' · ');
  const envio = d.entrega === 'envio';
  return [
    '¡Hola! Quiero hacer este pedido:',
    ...items.map(linea),
    `Subtotal: ${pesos(subtotal(items))}`,
    envio ? `Entrega: Envío a domicilio · ${d.zona} · ${d.barrio!.trim()}` : 'Entrega: Retiro en el showroom',
    `Pago: ${d.pago}`,
    `Nombre: ${d.nombre.trim()}`,
    envio ? '¿Me confirman stock y costo del envío?' : '¿Me confirman stock?',
  ].join('\n');
}
