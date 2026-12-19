import { createReader } from '@keystatic/core/reader';
import type { ImageMetadata } from 'astro';
import keystaticConfig from '../../keystatic.config';

// Runs at build time only (prerenderEnvironment: 'node' in astro.config).
export const reader = createReader(process.cwd(), keystaticConfig);

export type Linea = 'mujer' | 'hombre' | 'kids';
export const LINEAS: { slug: Linea; nombre: string; bajada: string }[] = [
  { slug: 'mujer', nombre: 'Mujer', bajada: 'Ropa de mujer y talles grandes' },
  { slug: 'hombre', nombre: 'Hombre', bajada: 'Ropa de hombre' },
  { slug: 'kids', nombre: 'Kids', bajada: 'Ropa para niños y bebés' },
];

const byOrden = <T extends { entry: { orden: number | null } }>(a: T, b: T) => (a.entry.orden ?? 99) - (b.entry.orden ?? 99);

let cache: ReturnType<typeof cargar> | undefined;
// Every page asks for the same content: read the files once per build.
export const getSite = () => (cache ??= cargar());

async function cargar() {
  const [tienda, aviso, productos, categorias, zonas] = await Promise.all([
    reader.singletons.tienda.readOrThrow(),
    reader.singletons.aviso.read(),
    reader.collections.productos.all(),
    reader.collections.categorias.all(),
    reader.collections.zonas.all(),
  ]);
  const cats = categorias.sort(byOrden).map(({ slug, entry }) => ({ slug, ...entry }));
  const nombreCat = new Map(cats.map((c) => [c.slug, c.nombre]));
  const instagram: Record<Linea, string> = { mujer: tienda.instagramMujer ?? '', hombre: tienda.instagramHombre ?? '', kids: tienda.instagramKids ?? '' };
  const fotoLinea: Record<Linea, string | null> = { mujer: tienda.fotoMujer, hombre: tienda.fotoHombre, kids: tienda.fotoKids };
  return {
    tienda,
    aviso,
    instagram,
    fotoLinea,
    categorias: cats,
    zonas: zonas.sort(byOrden).map(({ slug, entry }) => ({ slug, ...entry })),
    productos: productos
      .map(({ slug, entry }) => ({ slug, ...entry, categoriaNombre: nombreCat.get(entry.categoria ?? '') ?? '' }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
  };
}

export type Producto = Awaited<ReturnType<typeof cargar>>['productos'][number];

// Keystatic stores images as "/src/assets/<folder>/<file>"; map that to the imported asset so astro:assets can optimize it.
const assets = import.meta.glob<{ default: ImageMetadata }>('/src/assets/**/*.{jpg,jpeg,png,webp,avif}', { eager: true });
export const asset = (path: string | null | undefined) => (path ? assets[path]?.default : undefined);

export const waLink = (numero: string, texto: string) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
export const WA_TEXTO = '¡Hola! Quiero hacer una consulta.';
// "https://www.instagram.com/melume.shop/" → "@melume.shop"
export const arroba = (url: string) => '@' + new URL(url).pathname.replaceAll('/', '');
// "08:00" → "8", "13:30" → "13:30"; the "hs" goes after the range.
export const hora = (hhmm: string) => hhmm.replace(/^0(?=\d)/, '').replace(/:00$/, '');
export const rangoHs = (desde: string, hasta: string) => `${hora(desde)} a ${hora(hasta)} hs`;
