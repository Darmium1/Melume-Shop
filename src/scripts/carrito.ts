import { armarMensaje, clave, MAX_CANTIDAD, pesos, subtotal, validar, type Datos } from '../lib/pedido';
import { guardar, leer } from './pedido-store';

const panel = document.querySelector<HTMLDialogElement>('#pedido')!;
const form = panel.querySelector<HTMLFormElement>('[data-pedido-form]')!;
const lista = panel.querySelector<HTMLUListElement>('[data-pedido-items]')!;
const molde = panel.querySelector<HTMLTemplateElement>('[data-pedido-item]')!;
const error = panel.querySelector<HTMLElement>('[data-pedido-error]')!;
const abrir = document.querySelector<HTMLButtonElement>('[data-pedido-abrir]')!;
const contador = document.querySelector<HTMLElement>('[data-contador]')!;
const contadorTexto = document.querySelector<HTMLElement>('[data-contador-texto]')!;
const $ = <T extends Element>(el: ParentNode, sel: string) => el.querySelector<T>(sel)!;

function cambiarCantidad(k: string, delta: number) {
  const items = leer().map((i) => (clave(i) === k ? { ...i, cantidad: Math.min(i.cantidad + delta, MAX_CANTIDAD) } : i)).filter((i) => i.cantidad > 0);
  guardar(items);
}

function pintar() {
  const items = leer();
  const total = items.reduce((s, i) => s + i.cantidad, 0);
  const antes = contador.textContent;
  contador.textContent = String(total);
  contadorTexto.textContent = total ? `, ${total} ${total === 1 ? 'producto' : 'productos'}` : ', vacío';
  if (antes !== contador.textContent && total > Number(antes) && matchMedia('(prefers-reduced-motion: no-preference)').matches)
    contador.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });

  $<HTMLElement>(panel, '[data-pedido-vacio]').hidden = items.length > 0;
  lista.hidden = $<HTMLElement>(panel, '[data-pedido-resto]').hidden = items.length === 0;
  lista.replaceChildren(...items.map((i) => {
    const li = molde.content.firstElementChild!.cloneNode(true) as HTMLLIElement;
    const k = clave(i);
    const nombre = $<HTMLAnchorElement>(li, '[data-nombre]');
    nombre.textContent = i.nombre;
    nombre.href = `/producto/${encodeURIComponent(i.slug)}`;
    $<HTMLElement>(li, '[data-detalle]').textContent = [i.talle && `Talle ${i.talle}`, i.color && `Color ${i.color}`, `${pesos(i.precio)} c/u`].filter(Boolean).join(' · ');
    $<HTMLElement>(li, '[data-cantidad]').textContent = String(i.cantidad);
    $<HTMLElement>(li, '[data-precio]').textContent = pesos(i.precio * i.cantidad);
    $<HTMLElement>(li, '[data-grupo]').setAttribute('aria-label', `Cantidad de ${i.nombre}`);
    const menos = $<HTMLButtonElement>(li, '[data-menos]');
    menos.setAttribute('aria-label', `Uno menos de ${i.nombre}`);
    menos.addEventListener('click', () => cambiarCantidad(k, -1));
    const mas = $<HTMLButtonElement>(li, '[data-mas]');
    mas.setAttribute('aria-label', `Uno más de ${i.nombre}`);
    mas.disabled = i.cantidad >= MAX_CANTIDAD;
    mas.addEventListener('click', () => cambiarCantidad(k, 1));
    const quitar = $<HTMLButtonElement>(li, '[data-quitar]');
    quitar.setAttribute('aria-label', `Quitar ${i.nombre} del pedido`);
    quitar.addEventListener('click', () => { cambiarCantidad(k, -i.cantidad); $<HTMLElement>(panel, '[data-pedido-cerrar]').focus(); });
    return li;
  }));
  $<HTMLElement>(panel, '[data-subtotal]').textContent = pesos(subtotal(items));
}

const datos = (): Datos => {
  const f = new FormData(form);
  const v = (k: string) => String(f.get(k) ?? '');
  return { entrega: v('entrega') as Datos['entrega'], zona: v('zona'), barrio: v('barrio'), pago: v('pago'), nombre: v('nombre') };
};

function marcar(campo?: string) {
  panel.querySelectorAll('[data-campo]').forEach((el) => el.toggleAttribute('aria-invalid', false));
  if (!campo) return;
  const el = panel.querySelector(`[data-campo="${campo}"]`);
  el?.setAttribute('aria-invalid', 'true');
  (el?.matches('fieldset') ? el.querySelector<HTMLElement>('input') : (el as HTMLElement | null))?.focus();
}

form.addEventListener('change', (e) => {
  const t = e.target as HTMLInputElement;
  if (t.name === 'entrega') $<HTMLElement>(panel, '[data-envio]').hidden = t.value !== 'envio';
  if (error.textContent) { error.textContent = ''; marcar(); }
});
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const items = leer();
  const d = datos();
  const problema = validar(items, d);
  error.textContent = problema?.mensaje ?? '';
  marcar(problema?.campo);
  if (problema) return;
  location.href = `https://wa.me/${panel.dataset.whatsapp}?text=${encodeURIComponent(armarMensaje(items, d))}`;
});

abrir.addEventListener('click', () => { panel.showModal(); abrir.setAttribute('aria-expanded', 'true'); });
panel.addEventListener('close', () => abrir.setAttribute('aria-expanded', 'false'));
panel.addEventListener('click', (e) => {
  const t = e.target as Element;
  if (t === panel || t.closest('[data-pedido-cerrar]')) panel.close();
});
$<HTMLButtonElement>(panel, '[data-pedido-vaciar]').addEventListener('click', () => { guardar([]); $<HTMLElement>(panel, '[data-pedido-cerrar]').focus(); });

addEventListener('pedido:cambio', pintar);
pintar();
