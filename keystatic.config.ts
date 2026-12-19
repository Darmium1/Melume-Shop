import { config, fields, collection, singleton } from '@keystatic/core';

// Images live in src/assets so astro:assets can optimize them (see src/lib/content.ts).
const foto = (label: string, carpeta: string, description = 'Opcional. Si está vacía, se muestra un recuadro "[FOTO PENDIENTE]".') =>
  fields.image({ label, description, directory: `src/assets/${carpeta}`, publicPath: `/src/assets/${carpeta}/` });

const hora = (label: string) =>
  fields.text({
    label,
    description: 'Formato 24 h, por ejemplo 08:00 o 20:00.',
    validation: { pattern: { regex: /^([01]\d|2[0-3]):[0-5]\d$/, message: 'Usá el formato HH:MM, por ejemplo 08:00.' } },
  });

const orden = fields.integer({ label: 'Orden', description: 'Los números más chicos van primero.', defaultValue: 1 });

const lineas = [
  { label: 'Mujer', value: 'mujer' },
  { label: 'Hombre', value: 'hombre' },
  { label: 'Kids', value: 'kids' },
] as const;

// Dev edits files on disk; production commits to GitHub. PUBLIC_KEYSTATIC_REPO (owner/name) is a Cloudflare build variable.
const repo = import.meta.env.PUBLIC_KEYSTATIC_REPO as `${string}/${string}` | undefined;

export default config({
  storage: import.meta.env.DEV || !repo ? { kind: 'local' } : { kind: 'github', repo },
  ui: {
    brand: { name: 'MeLuMe Showroom' },
    navigation: {
      Catálogo: ['productos', 'categorias'],
      Tienda: ['aviso', 'zonas', 'tienda'],
    },
  },
  collections: {
    // Kept short on purpose: the owner loads products herself, from the phone.
    productos: collection({
      label: 'Productos',
      path: 'src/content/productos/*',
      slugField: 'nombre',
      format: 'yaml',
      columns: ['nombre', 'precio'],
      schema: {
        nombre: fields.slug({ name: { label: 'Nombre', description: 'Ej.: Vestido midi de lino' } }),
        linea: fields.select({ label: 'Línea', options: lineas, defaultValue: 'mujer' }),
        categoria: fields.relationship({ label: 'Categoría', collection: 'categorias', validation: { isRequired: true } }),
        precio: fields.integer({ label: 'Precio (en pesos, solo números)', description: 'Ej.: 32900', validation: { isRequired: true, min: 0 } }),
        talles: fields.array(fields.text({ label: 'Talle' }), { label: 'Talles', description: 'Tocá "Add" por cada talle: S, M, L… o 38, 40… o 3m, 6m.', itemLabel: (p) => p.value }),
        colores: fields.array(fields.text({ label: 'Color' }), { label: 'Colores', description: 'Opcional. Tocá "Add" por cada color.', itemLabel: (p) => p.value }),
        fotos: fields.array(foto('Foto', 'productos', 'Vertical (4:5). No hace falta achicarla.'), {
          label: 'Fotos',
          description: 'La primera es la que se ve en el catálogo.',
        }),
        disponible: fields.checkbox({ label: 'Hay stock', description: 'Si lo desmarcás, se ve como "sin stock por ahora".', defaultValue: true }),
        destacado: fields.checkbox({ label: 'Mostrar en la portada', defaultValue: false }),
        descripcion: fields.text({ label: 'Descripción (opcional)', multiline: true }),
        ejemplo: fields.checkbox({ label: 'Es un producto de ejemplo', description: 'Borralo cuando cargues los reales.', defaultValue: false }),
      },
    }),
    categorias: collection({
      label: 'Categorías',
      path: 'src/content/categorias/*',
      slugField: 'nombre',
      format: 'yaml',
      schema: {
        nombre: fields.slug({ name: { label: 'Nombre', description: 'Ej.: Vestidos y faldas' } }),
        lineas: fields.multiselect({ label: 'Líneas donde aparece', options: lineas, defaultValue: ['mujer'] }),
        orden,
      },
    }),
    zonas: collection({
      label: 'Zonas de envío',
      path: 'src/content/zonas/*',
      slugField: 'nombre',
      format: 'yaml',
      schema: {
        nombre: fields.slug({ name: { label: 'Zona', description: 'Ej.: Posadas centro' } }),
        nota: fields.text({ label: 'Nota (opcional)', description: 'Ej.: Envíos martes y jueves. No pongas precios fijos si pueden cambiar.' }),
        orden,
      },
    }),
  },
  singletons: {
    aviso: singleton({
      label: 'Aviso general',
      path: 'src/content/aviso',
      schema: {
        activo: fields.checkbox({ label: 'Mostrar el aviso arriba de todo', defaultValue: false }),
        texto: fields.text({ label: 'Texto del aviso', description: 'Ej.: "Llegó la colección de verano." o "El lunes 8 cerramos por feriado."' }),
      },
    }),
    tienda: singleton({
      label: 'Datos de la tienda',
      path: 'src/content/tienda',
      schema: {
        whatsapp: fields.text({ label: 'WhatsApp (solo números, con 549)', validation: { pattern: { regex: /^\d{10,15}$/, message: 'Solo números, ej.: 5493764374722' } } }),
        direccion: fields.text({ label: 'Dirección' }),
        mapa: fields.url({ label: 'Link de Google Maps' }),
        horarios: fields.array(fields.object({ dias: fields.text({ label: 'Días', description: 'Ej.: Lunes a sábado' }), desde: hora('Abre'), hasta: hora('Cierra') }), {
          label: 'Horarios',
          itemLabel: (p) => `${p.fields.dias.value} ${p.fields.desde.value} a ${p.fields.hasta.value}`,
        }),
        pagos: fields.array(fields.text({ label: 'Forma de pago' }), { label: 'Formas de pago', itemLabel: (p) => p.value }),
        instagramMujer: fields.url({ label: 'Instagram de Mujer' }),
        instagramHombre: fields.url({ label: 'Instagram de Hombre' }),
        instagramKids: fields.url({ label: 'Instagram de Kids' }),
        seguidores: fields.text({ label: 'Seguidores en Instagram (opcional)', description: 'Ej.: 6.700+' }),
        fotoMujer: foto('Foto de la línea Mujer (portada, vertical 4:5)', 'lineas'),
        fotoHombre: foto('Foto de la línea Hombre (portada, vertical 4:5)', 'lineas'),
        fotoKids: foto('Foto de la línea Kids (portada, vertical 4:5)', 'lineas'),
        resenaAutor: fields.text({ label: 'Reseña de Google: nombre', description: 'Solo reseñas reales, tal cual figuran en Google.' }),
        resenaTexto: fields.text({ label: 'Reseña de Google: texto', multiline: true }),
        resenasLink: fields.url({ label: 'Link a las reseñas de Google' }),
      },
    }),
  },
});
