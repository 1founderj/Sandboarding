# Waiky Adventours · Sandboarding en La Joya

Sitio estático bilingüe (ES/EN) dirigido por datos. HTML + CSS + JS vanilla; el build es un único script de Node sin dependencias.

## Uso
```
node build/build.js          # valida content/ y genera dist/
node build/build.js --blank  # prueba: experiencia vacía (verifica que las secciones se omiten)
```
Desplegar `dist/` en cualquier hosting estático con HTTPS. `_headers` (CSP, HSTS, etc.) y `_redirects` (301 de `/` según `Accept-Language`) funcionan en Netlify y Cloudflare Pages; en otros hostings replicar esas reglas en el servidor.

## Despliegue en Vercel

El repositorio incluye `vercel.json` para que Vercel detecte el proyecto sin configuración manual:

- **Build Command:** `node build/build.js`
- **Output Directory:** `dist`
- **Root Directory:** la raíz del repositorio (déjala vacía en Vercel)
- `/` redirige a la versión en español y se aplican las cabeceras de seguridad y caché.

Si el proyecto de Vercel no redeploya automáticamente al recibir un push, pulsa **Redeploy** en el proyecto.

## Contenido (`content/`)
- `site.json`: datos globales: marca, RUC, contacto, WhatsApp (solo dígitos con prefijo de país), teléfonos, redes, enlaces legales, IDs de analítica, endpoint del formulario, dominio y crédito fotográfico.
- `{es,en}/experience.json`: textos, precios, horario, políticas, FAQ, etc. Campo vacío = elemento omitido; sección sin campos = sin sección, sin enlace de menú.
  - `hero`: `eyebrow`, `h1`, `subtitle`, `badge`, `ctaPrimary` (WhatsApp), `ctaSecondary` (ancla al recorrido) y `media`.
  - `intro`: bloque editorial de agencia con `eyebrow`, `title`, `text`, `text2`, `cta`, `imageMain` e `imageSecondary`.
  - `location`: `mapEmbedOrLink` acepta un embed de Google Maps (`...output=embed`) o un enlace; `mapLink` añade el enlace "Ver en Google Maps".
  - `pricing.media`: imagen de fondo opcional para la sección de reservas.
  - `finalCta.media`: imagen opcional del CTA final.
  - `gallery`: lista de `{ mediaId, caption }`; la cuadrícula asigna automáticamente los tamaños.
- `{es,en}/ui.json`: textos de interfaz (botones, etiquetas, banner, formulario, títulos y "eyebrows" de cada sección).
- `{es,en}/legal.json`: por documento, `url` externa o `body` (párrafos) para generar la página interna.
- `media.json`: imágenes/video con `src`, `srcset` (variantes responsive), `width`/`height` y `alt` por idioma; se referencian por `id` desde `hero.media`, `intro`, `pricing.media`, `finalCta.media` y `gallery`.
- Plantilla de WhatsApp: variables `{experiencia} {fecha} {personas} {idioma} {opcion}`. Los segmentos entre corchetes `[Fecha: {fecha}.]` solo se envían si la variable tiene valor.

## Fotos
- Fotografías originales: material entregado por Waiky. Las versiones optimizadas están en `src/assets/img/`.
- Cada foto tiene variantes WebP responsive (`srcset`) y `og-sandboarding.jpg` (1200×630) para redes.
- El manifiesto de imágenes y sus textos alternativos por idioma está en `content/media.json`.
- La galería usa un mosaico de 4 columnas en escritorio y 2 en móvil; agregar/quitar fotos no rompe el diseño.
- El repositorio incluye `dist/` ya compilado; si cambias `content/` o `src/`, vuelve a ejecutar `node build/build.js`.

## Marca
`src/css/tokens.css` contiene colores (Oro #9C7108, Negro #231F20, Blanco, Marfil #F7F1E3) y tipografía (Alegreya Sans, autoalojada).

Los logos se generaron desde el archivo maestro `logo-negro.png` entregado por Waiky (`LOGOS WAIKY`), a 800×322 px y fondo transparente:
- `logo.webp` / `logo.png`: versión Oro Waiky para fondos claros.
- `logo-white.webp` / `logo-white.png`: versión blanca para fondos oscuros y foto.
- `logo-black.webp` / `logo-black.png`: versión monocromática de reserva.
El sitio usa la versión oro en cabecera clara y la blanca sobre el hero, la cortinilla de entrada, el footer y la imagen Open Graph. La cabecera móvil mantiene el logo horizontal completo (220 px mínimos según el manual) y no lo recorta.

## Validación
El build falla con errores de formato (URLs, WhatsApp, email, `type` de timeline, `alt` ausente, media inexistente, `srcset` ausente). Un campo vacío no es error.
