import { agregar, valido, type Item } from '../lib/pedido';

// The order survives reloads and is shared by every tab of the site.
const KEY = 'melume-pedido';
const avisar = () => dispatchEvent(new CustomEvent('pedido:cambio'));

export function leer(): Item[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter(valido) : [];
  } catch {
    return [];
  }
}

export function guardar(items: Item[]) {
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* private mode: the order lives until the tab closes */ }
  avisar();
}

export const sumar = (item: Item) => guardar(agregar(leer(), item));

addEventListener('storage', (e) => e.key === KEY && avisar());
