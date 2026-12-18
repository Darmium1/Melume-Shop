# MeLuMe Showroom — catálogo web

## Cliente
- Showroom de indumentaria en Posadas, Misiones. 6.700+ seguidores en Instagram.
- Una tienda con 3 líneas (misma ubicación y contacto, cada una con su Instagram):
  - MeLuMe (mujer y talles grandes) → @melume.shop
  - MeLuMe Men (hombre) → @melume_men
  - Kids (niños y bebés) → @bebitos.mv
- Diferencial: precio, calidad, rapidez para responder y para enviar. Buena atención.
- Público: todas las edades. Llegan por Instagram y boca a boca.
- Objeción a responder: "no sé si llega a mi zona" → envíos visibles en la home, en cada producto y en el carrito.

## Objetivo
Catálogo con carrito que arma el pedido y lo envía por WhatsApp. Sin pasarela de pago: la venta se cierra por WhatsApp.

## Datos fijos (usar estos, no inventar otros)
- WhatsApp: +54 9 3764 374722 → `https://wa.me/5493764374722`
- Instagram: https://www.instagram.com/melume.shop/ · https://www.instagram.com/melume_men/ · https://www.instagram.com/bebitos.mv/
- Dirección: Eva Perón y Tambor de Tacuarí, Posadas. Google Maps: https://maps.app.goo.gl/V5D1yMTnMqdu45Dk9
- Horarios: lunes a sábado 8 a 20 hs · domingo 9 a 13 hs.
- Envíos: a domicilio en Posadas y Garupá. Costo según zona; plazo y costo se confirman por WhatsApp. También retiro en el showroom.
- Pagos: transferencia, Mercado Pago, efectivo, tarjeta de crédito y débito. (Se elige en el pedido; el cobro se coordina por WhatsApp o en el local.)
- Precios: visibles en la web.
- Reseña real de Google: Wilma Encina — "Excelente atención, buenos precios!!". Link a reseñas: https://maps.app.goo.gl/LTYwshooGB2nvZK9A
- Dominio deseado: melumeshop.com.ar (no comprado todavía).

## Estructura
- Una sola web; las 3 líneas son la navegación principal (Mujer · Hombre · Kids), cada una con su página `/mujer`, `/hombre`, `/kids` y link a su Instagram. Misma marca para todo; como mucho, un acento sutil por línea. Un solo carrito para las 3.
- `/` Hero con las 3 líneas a la vista · Destacados · Categorías · Envíos y retiro · Cómo comprar (3 pasos) · Reseña + prueba social de IG · Contacto, horarios y mapa. Botón flotante de WhatsApp y botón volver arriba.
- `/catalogo` filtros por categoría y talle (en la URL, compartibles). `/producto/[slug]` fotos, talles, colores, precio, "Agregar al pedido".
- Carrito (panel lateral, guardado en localStorage): ítems con talle/color/cantidad, subtotal, entrega (envío con barrio/zona o retiro), forma de pago, nombre. "Enviar pedido" abre WhatsApp con el mensaje armado. Aclarar que el envío y la disponibilidad se confirman por WhatsApp.

## Stack
- Astro + Tailwind + GSAP (solo donde sume) + Keystatic + Cloudflare. Reutilizar la infraestructura del proyecto Gladiador Gym (Keystatic modo local en dev / GitHub en producción, adaptador de Cloudflare, header fijo con menú, WhatsApp flotante, volver arriba, tests e2e) cambiando marca y contenido.
- Keystatic: la dueña carga los productos sola. Colecciones: productos (nombre, línea Mujer/Hombre/Kids, categoría, precio, talles, colores, fotos, disponible, destacado), categorías, zonas de envío, aviso general. El formulario de producto tiene que ser muy simple.
- Imágenes con `astro:assets` (formatos modernos, tamaños responsive, lazy load).

## Contenido
- Textos: los escribe Claude. Tono cercano, cálido y simple. Español rioplatense con voseo. Nada de promesas que no podamos cumplir (plazos o costos de envío exactos).
- Reseñas: solo reales. Nunca inventar testimonios.
- Fotos de productos: las da la dueña. Hasta tenerlas, 6 productos de ejemplo marcados `[PRODUCTO DE EJEMPLO]` con placeholders neutros `[FOTO PENDIENTE]` en proporción 4:5.

## Dirección visual
- Marca: rosado pálido y rosado pastel, tipografía en negro. El logo tiene una "M" grande en lila/malva dentro de un marco de rombos, con "MELUME · SHOP ·". Estilo minimalista.
- Las fotos de los productos son las protagonistas: fondos limpios, mucho aire, nada que compita con la ropa.
- Evitar: rosa chicle saturado, estética infantil en toda la web (bebés es solo una categoría), plantillas genéricas de e-commerce, brillos y degradados recargados.
- Logo: solo hay versión en baja resolución. Redibujarlo en SVG fiel al original (no rediseñarlo) cuando se construya.
- La dirección elegida se documenta acá cuando se elija.

## Reglas de código
- Mobile first (la mayoría compra desde el celular). Componentes chicos y reutilizables; datos en Keystatic, no hardcodeados.
- Animaciones cortas, transform/opacity, con `prefers-reduced-motion`.
- Accesibilidad AA. Sin dependencias innecesarias.
- Trabajar sobre lo existente, no reescribir lo que funciona.
- Respuestas breves: resumen de cambios y archivos tocados, sin pegar código completo.
