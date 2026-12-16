# Portfolio templates

Referencia visual y de estructura para el sitio en Astro y para el design system en Figma. No es código de producción: es el contrato que el código y Figma tienen que respetar.

## Archivos

- `home.html`, `case-study.html`, `article.html`: páginas autocontenidas. El `<style>` de cada una es idéntico a `styles.css`.
- `styles.css`: fuente de verdad de tokens y componentes.

Se pueden guardar en `design/templates/` dentro del repo: no tienen contenido sensible y Astro no publica carpetas fuera de `src/` y `public/`.

## Cómo leerlo

1. `styles.css` sección 1: tokens del design system, tal cual el .md, y el tema oscuro. Sección 2: tokens que agrega el template, aprobados para el código en la #6.
2. Cada clase de componente corresponde a un componente de Astro (tabla abajo).
3. El texto entre corchetes `[así]` se completa con datos reales. No se inventa. Una métrica solo aparece si es real y está autorizada.
4. `.placeholder` existe solo en el template: se reemplaza por `<Image />` de `astro:assets` con el alt real (los alt del artículo ya están en el `aria-label`).
5. Se mantienen los atributos `data-umami-event` del sitio actual. Los `href` son paths de producción (`/`, `/work/...`, `/writing/...`), por eso no navegan entre archivos locales.
6. Fuentes: el sitio las sirve desde su propio dominio, con los archivos oficiales de Google Fonts (subset latin, variables) en `src/assets/fonts/`, configurados en `astro.config.mjs`. Incluye la itálica 400 de Schibsted Grotesk, porque los artículos usan `<em>`. Las páginas de este template usan el link de Google Fonts solo para poder abrirse sueltas.

## Del sitio actual a este sistema

| Sitio actual | Template |
| --- | --- |
| `--font-sans` (Atkinson Hyperlegible Next) | `--font-voice`, `--font-text`, `--font-data` |
| `--color-ink-muted` | `--color-text-secondary` |
| `--color-rule` | `--color-border` |
| `--type-size-lg` | `--type-size-lead` |
| `.article-head` | `.page-head` + `.page-head-with-aside` |
| `.article-meta` | `.spec-list` dentro de `.page-head-text` |
| `.game-sheet` | `.fact-sheet` con `.spec-list-stacked` |
| `figcaption > .figure-caption` | `figcaption` |
| Nav con Contact y CV | Work, Writing, About, Contact y botón de CV separado (`.site-cv`) |

Se mantienen sin cambios de nombre: `--space-N`, `--type-size-display`, `--type-size-sm`, `--layout-prose`, `--layout-figure`, `.skip-link`, `.container`, `.site-header`, `.site-name`, `.site-nav`, `.button`, `.button-quiet`, `.prose`, `.figure`, `.article-credits`, `.contact`, `.copy-email`, `.contact-links`, `.site-footer`, `.site-footer-base`.

## Componentes

| Componente (Figma) | Clase | Variantes | Astro sugerido | Dónde |
| --- | --- | --- | --- | --- |
| Site header | `.site-header` | página actual (`aria-current="page"`), sección actual en sus páginas internas, como un post en Writing (`aria-current="true"`); las dos van subrayadas. Debajo de 1024px, solo el nombre y el CV | `SiteHeader.astro` | todas |
| Language switch | `.site-lang` | codes (EN ES PT, el actual subrayado) en el header; segmented (`.site-lang-segmented`: cada idioma en su idioma, el actual relleno) en el Menu sheet | `LanguageSwitch.astro` | todas |
| Tab bar | `.tab-bar` | debajo de 1024px, fija abajo; desde 744px los tabs se centran | `TabBar.astro` | todas, debajo de 1024px |
| Tab item | `.tab-item` | default, selected (`aria-current`: acento y texto subrayado); ícono sobre el texto, o al lado desde 744px; link o botón (Menu) | `TabItem.astro` | tab bar |
| Menu sheet | `.menu-sheet` | | `MenuSheet.astro` | se abre desde Menu |
| Menu row | `.menu-row` | actual (`aria-current`: acento y texto subrayado) | `MenuRow.astro` | menu sheet |
| Icon | `svg` | 24px, o el tamaño que se pida | `Icon.astro` | tab bar, menu sheet y los componentes nuevos |
| Button | `.button` | primary, quiet | `Button.astro` | todas |
| Section title | `.section-title` | | estilo de texto | todas |
| Spec list | `.spec-list` | grid, stacked | `SpecList.astro` | hero, encabezados, resumen, fact sheet |
| Tag | `.tag` | | `Tag.astro` | tarjetas, encabezado de caso |
| Copy email | `.copy-email` | ícono y texto; solo ícono debajo de 640px | `CopyEmail.astro` | hero, footer |
| Case card | `.case-card` | default, featured | `CaseCard.astro` | home (default, los 2 casos más nuevos), siguiente caso (featured) |
| Row | `.row` | con link, sin link, con descripción, con miniatura (`.row-with-image`) | `RowList.astro` | home, writing |
| Page head | `.page-head` | con aside, sin aside | `PageHead.astro` | caso, artículo |
| Fact sheet | `.fact-sheet` | | `FactSheet.astro` | artículos de juegos y casos |
| Case summary | `.case-summary` | con o sin link al repo | `CaseSummary.astro` | caso |
| Before and after | `.before-after` | con o sin grupo destacado | `BeforeAfter.astro` | caso |
| Annotated figure | `.annotated-figure` | | `AnnotatedFigure.astro` | caso |
| Result cards | `.result-cards` | cerrada o con un resultado abierto | `ResultCards.astro` | caso |
| Big numbers | `.big-number-grid` | tres lado a lado desde 40rem, uno debajo del otro antes | `BigNumberGrid.astro`, con `BigNumber.astro` adentro | parte pública de un caso con contraseña |
| Case lock | `.case-lock` | botón con candado y modal: cerrado, abierto, con error | `CaseLock.astro` | caso con contraseña |
| Bar chart | `.bar-chart` | con o sin líneas de referencia | `BarChart.astro` | caso |
| Table of contents | `.toc` | | `Toc.astro` | caso, desde 1024px |
| Split | `.split` | | markup en MDX | caso |
| Decision | `.decision` | | `Decision.astro` | caso |
| AI log | `.ai-log` | | `AiLog.astro` | caso |
| Figure | `.figure` | ancho con `--figure-width` | `Figure.astro` (ya existe) | caso, artículo |
| Contact footer | `.site-footer` | | `SiteFooter.astro` | todas |

Hechos en la #6: Site header, Button, Section title, Spec list, Copy email, Page head, Fact sheet, Figure y Contact footer. En la #10: Row. En la #11: Language switch. En la #12: el Contact footer en dos bloques y el ícono de Copy email. En la #15: mi foto en el Contact footer. En la #21: Tag, Pull quote (`PullQuote.astro`: una cita destacada en el acento, más grande que el texto, después de una línea de 1px) y Data table (`DataTable.astro`: la tabla del AI log con las cifras a la derecha y los textos a la izquierda; debajo de 640px cada fila pasa a dos líneas) y Link buttons (`LinkButtons.astro`: uno o dos Button, primario y quiet, que abren documentos externos en otra pestaña con el ícono open_in_new), y el visor de imágenes (`Zoomable.astro` envuelve cada imagen en un link a su versión grande y `Lightbox.astro` la muestra en un `<dialog>` sobre fondo Hollín oscuro sólido, con su caption; solo se abre y se cierra, sin zoom adentro, sin flechas y con el cursor normal de un link; una figura sin marco, como un logo, no se amplía). En la #24: Tab bar, Tab item, Menu sheet, Menu row, el Language switch segmentado e Icon. El resto se crea cuando una página lo necesite.

Navegación en móviles (decidido en la #24): debajo de 1024px el menú y los idiomas salen del header, que deja el nombre y Download CV en una fila de 69px (en los teléfonos más angostos el nombre pasa a dos líneas), y la navegación pasa a una tab bar fija abajo, como la de las Human Interface Guidelines de Apple: Home, Cases, Writing, Games y Menu, cada uno con su ícono sobre el texto. Reemplaza el header de dos filas de la #11 y la #21. El corte es 1024px porque la fila de desktop necesita unos 950px en español y porque así todos los iPad en vertical usan la tab bar, como en las HIG. El tab actual va en acento con el texto subrayado, la misma señal que el menú de desktop; los demás, en texto secundario. Menu abre el Menu sheet, un `<dialog>` que sube desde abajo sobre un scrim (ink oscuro al 60% en los dos temas, así la página se oscurece y nunca se aclara): primero los destinos que no entran en la tab bar (hoy Contact), en filas con ícono y chevron como una lista agrupada de iOS, con una línea entre fila y fila; después Language, con el selector segmentado. Es una elección, no un destino: sin íconos ni chevrons. El sheet no cambia de tamaño y se cierra con su botón, tocando el scrim, con Esc o con un link a una sección de la página; el foco vuelve a Menu. Menu y el botón de cerrar usan el atributo `command`, así que andan sin JavaScript; el script cubre los navegadores que no lo tienen. La tab bar lleva hasta cuatro destinos más Menu (las HIG permiten cinco tabs). Los destinos y dónde aparece cada uno viven en `src/lib/nav.mjs`, una sola lista para el header, la tab bar y el sheet: una sección nueva se agrega una vez, y si no entra en la tab bar va al sheet. Desde 744px (el iPad más angosto en vertical y los teléfonos en horizontal) cada tab lleva el texto al lado del ícono y los tabs se centran, como la tab bar de Apple en pantallas anchas; el sheet mantiene el ancho del teléfono (390px), centrado. La página deja abajo el alto de la tab bar más el área segura, así la barra no tapa el final del footer y el foco del teclado nunca queda debajo de ella (WCAG 2.4.11). Sin animación de entrada: Figma no la define.

Case studies (decidido en la #21): la sección reúne los casos en `/case-studies/<slug>/`, del más nuevo al más antiguo, con las mismas filas que Writing; la miniatura es el hero del caso (su primera Figure) y la etiqueta, el año del proyecto. La página de cada caso usa el encabezado del template (título, bajada, tags) más la Spec list de contexto, fecha y tiempo de lectura; el cuerpo se lee como un artículo, en la columna central, para que el import de Medium conserve h2, párrafos, listas y figuras con caption. Con el segundo caso, Auronix Portal, llegaron Case summary y Next case. Case summary (`CaseSummary.astro`) es el resumen de 30 segundos de un caso con `summary` en su frontmatter: un recuadro entre el encabezado y el cuerpo, al ancho del contenedor, con su h2 en el estilo Section title y los datos en filas de tres (una columna debajo de 48rem). Next case va después del artículo: la Case card del caso que sigue en la lista, y el más antiguo lleva al más nuevo. La Case card suma, si el caso los tiene, sus datos clave (`highlights`), uno por línea. Toc todavía no.

Datos y diagramas en HTML (decidido con Auronix Portal): un mapa, una tabla o un gráfico se arman en HTML y CSS, sin librerías, para que sean responsive, accesibles y sigan el tema oscuro. Before and after (`BeforeAfter.astro`) muestra dos lados con grupos de cajas y un chevron en el medio, uno al lado del otro desde 48rem y apilados abajo; el grupo del que habla la historia va con borde en acento. Lado a lado, los dos nombres quedan arriba a la misma altura y, debajo de su nombre, las cajas del lado más corto se centran respecto del más largo, a la altura del chevron. Data table suma un tag al lado del nombre de una fila (como "Priority 1 (Q4 2024)"): con borde en acento, o relleno en acento y con el nombre de la fila en acento para las filas de las que habla el texto. La paleta tiene un solo color, así que el relleno y el borde los distinguen, y los dos pasan 4.5:1 en los dos temas; si el tag no entra al lado del nombre, baja alineado con él. También suma una fila de total y un caption visible. Bar chart (`BarChart.astro`) es una serie en columnas finas en acento, de 24px como máximo y con la punta redondeada, sobre una grilla de 1px; las líneas de referencia (meta sólida en ink, mediana punteada) se nombran en una leyenda arriba, y solo llevan su valor a la vista las columnas que cuentan la historia (las que no llegan a la meta): el resto lo muestra al pasar el mouse o con el foco. Los lectores de pantalla reciben todos los valores. El import de Medium no los conserva: en Medium van como imagen. Si el caso es sobre un juego, la columna derecha del encabezado lleva la Fact sheet, como los análisis de juegos; si es sobre un producto, la misma Fact sheet con una imagen en el marco 2:3 y su plataforma, canales, clientes y usuarios (el nombre del producto ya es el contexto, a la izquierda, y no se repite). Los resultados de un caso pueden ir en Result cards (`ResultCards.astro`): una botonera de tarjetas, tres por fila desde 640px y dos abajo, cada una con una palabra grande en la fuente de títulos y su métrica en una o dos líneas; al tocar una se abre debajo lo que se logró, con su rótulo en negrita, y se cierra la que estaba abierta. Cada tarjeta es un botón con `aria-expanded` y `aria-controls`; sin JavaScript se ven todos los resultados, y la tarjeta cuenta como control del sistema (44px de alto como mínimo). Debajo de 640px la palabra crece con la pantalla hasta 20px, para que "Plataformas" entre de a dos por fila a 320px; una palabra más larga se corta con guion en lugar de ensanchar su tarjeta. Si la métrica son signos, como "+4 → 1" (la flecha de las proof cards del home), lleva además un texto que la dice en palabras para los lectores de pantalla (`metricLabel`). En At a glance, los valores aceptan **negrita** y *cursiva* (SpecList con `inline`): la idea clave en negrita y el término que el caso define en cursiva, como en el cuerpo. Una frase del texto puede ir como destacado (Pull quote) en su mismo lugar, sin repetirse en el párrafo. Para señalar partes de una captura, Annotated figure (`AnnotatedFigure.astro`) dibuja contornos numerados encima, en los píxeles de la imagen para que no se muevan con el ancho, y debajo una leyenda con los mismos números, en dos columnas desde 640px. Los contornos y los números van en un azul fijo (`--color-screenshot-mark`), porque la captura es clara en los dos temas y el acento del tema oscuro no llega a 3:1 sobre blanco; para los lectores de pantalla cuentan el alt y la leyenda. Para comparar dos pantallas, como la primera versión de una sección y la de ahora, Figure grid toma `columns={2}`: cada imagen lleva un rótulo arriba en el estilo Section title, el par lleva un caption, y debajo de 640px se apilan; ampliada, cada imagen muestra su rótulo y el caption. Los tags del encabezado de un caso se corren 24px hacia abajo y a la izquierda por su padding, para que su texto se alinee con la lista de arriba; la regla lleva las dos clases (`.tag-list.case-tags`) porque el build de producción carga el `margin: 0` de Tag después. Un video de YouTube va como figura con caption (`YouTube.astro`): muestra un póster propio y un Button de play, y recién al tocarlo carga el reproductor de youtube-nocookie, porque el embed ya no deja ocultar el título ni la foto del canal. El menú suma Case studies como primer ítem; con cuatro ítems, el header pasa a dos filas debajo de 1024px (antes, 768px) y ningún ítem se corta en dos líneas. En español y portugués el ítem dice "Casos" (el título de la página sigue siendo "Casos de estudio" y "Estudos de caso"): con el nombre largo, el menú ocupaba tres líneas en un teléfono de 360 a 390px.

Columna de texto (decidido con Auronix Portal): en un texto largo, lo que se lee como texto se alinea con la columna de texto, aunque la figura sea más ancha o más angosta que ella: los captions, la leyenda de Annotated figure y lo que abre cada Result card. `.prose` es un container y `--reading-width` es su columna de texto (42rem, o menos en una pantalla angosta). Lo visual (imágenes, el mapa, el gráfico, las tarjetas, los rótulos de cada imagen de un par) sigue usando el ancho de figura. Los títulos de un texto largo (h2 y h3) cortan como los párrafos, con `text-wrap: pretty`: llenan la columna y solo acortan una línea para no dejar una palabra sola abajo, en vez de partirse en líneas parejas más angostas que el texto.

Writing (decidido en la #10): la sección reúne todos los posts, de juegos y de otros temas, del más nuevo al más antiguo. Cada fila lleva una miniatura 3:2 a la izquierda, al ancho del rail (12rem), y arriba a todo el ancho por debajo de 40rem. La miniatura es siempre la primera imagen del post, con su mismo alt: no se elige a mano (`src/lib/first-figure.mjs`). Los posts viven en `/writing/<slug>/`. Las URLs viejas de posts en `/games/<slug>/` redirigen ahí.

Games (decidido en la #17): `/games/` lista los juegos con las mismas filas que Writing, del más nuevo al más antiguo; la miniatura es la captura del juego y la etiqueta, su tipo (Academic project). Cada juego tiene su página en `/games/<slug>/`: título, bajada y, si corre en el navegador, Play como acción principal antes de la captura, con Ver el código al lado en quiet. El logo del juego va en la columna derecha del encabezado, en pixel art sin suavizado. La paleta del juego (`--color-game-*`) se usa solo en Play, en el escenario donde corre el juego y en el aviso que aparece encima; el resto de la página sigue el tema del sitio. Play abre el juego en pantalla completa y salir de la pantalla completa (Esc) vuelve a la página. En celulares y tablets sin teclado, Play queda deshabilitado con un aviso. El menú suma Games entre Writing y Contact; debajo de 768px, si no entra al lado de los idiomas, pasa a dos líneas.

Idiomas (decidido en la #11): el sitio está en inglés (original, sin prefijo), español de Argentina, con voseo (`/es/`) y portugués de Brasil (`/pt/`), con los mismos paths en los tres. El selector va arriba a la derecha, después del CV: los códigos EN, ES y PT en JetBrains Mono, el actual en ink y subrayado, los otros en texto secundario. Cada código es un link de 44px con `hreflang`, `lang` y el nombre del idioma en ese idioma para lectores de pantalla (`.visually-hidden`). Debajo de 768px el header pasa a dos filas: nombre y CV arriba; menú e idiomas abajo, con los idiomas a la derecha. En español el botón de CV baja el CV en español; en portugués, el CV en inglés.

Artículos (decidido en la #6): cada bloque tiene el mismo espacio a ambos lados. El encabezado va al ancho del contenedor, igual que el header del sitio: el título en el borde izquierdo y, desde 56rem, la ficha del juego en el borde derecho. El cuerpo va en una columna central (`.container-reading`) donde cada bloque se centra: el texto a 42rem y las figuras hasta 52rem.

Footer (decidido en la #12): dos bloques, lado a lado desde 64rem (1024px) y uno debajo del otro antes, con 32px (`--space-8`) entre los dos. Con 56rem la columna izquierda quedaba angosta y el botón de copiar bajaba abajo del email hasta 936px. El primero es cómo contactarme: el título de sección, la frase "Email is the fastest way to reach me." en el estilo Lead (no es un titular) y el email con Copy email. El segundo es quién soy: la bio en cuatro líneas (el nombre en acento; el cargo en negrita "at" la empresa con link; la ubicación; los idiomas) y debajo Download CV y LinkedIn. Copy email lleva el ícono a la izquierda del texto, con 4px entre los dos; debajo de 640px queda solo el ícono, en un botón de 44 × 44px, y el texto sigue en el botón para lectores de pantalla.

Foto (decidido en la #15): mi foto, la misma que en LinkedIn, va en un círculo de 64px a la izquierda de la bio (`.contact-person`, `.contact-photo`), con su borde de arriba en la línea del nombre y 16px entre la foto y el texto, en todos los anchos. Sin borde: el fondo azul de la foto marca el círculo en los dos temas. Como el footer cierra todas las páginas, la foto también queda al final de cada artículo, junto a la bio; no hay un bloque de autor aparte. El archivo, `src/assets/profile-photo.jpg`, entra tal cual: Astro arma en el build las versiones de 64 y 128px (pantallas 2x). El alt describe la foto en cada idioma y vive en `photoAlt`, en `src/site.config.mjs`. En los templates va un placeholder circular.

## Íconos

- Librería: [Material Symbols](https://fonts.google.com/icons) de Google, estilo Rounded, con Fill 0, Weight 200, Grade 0 y Optical size 24. Todos los íconos usan esta configuración.
- Cada ícono es un SVG en `src/assets/icons/`, guardado tal cual lo publica Google, con el nombre de Material (`content_copy.svg`). Para bajar uno: `https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsrounded/<nombre>/wght200/24px.svg`, o el mismo archivo en el repo `google/material-design-icons` (`symbols/web/<nombre>/materialsymbolsrounded/<nombre>_wght200_24px.svg`).
- En Astro se importa como componente, a 24px, con `fill="currentColor"` (toma el color del texto, también en hover y en tema oscuro) y `aria-hidden="true"`: el ícono es decorativo y el botón o link que lo lleva se nombra con su texto.
- Desde la #24, `Icon.astro` hace eso por nombre: `<Icon name="home" />`, o `<Icon name="language" size={20} />`. Sumar un ícono es sumar su archivo; si falta, el build lo dice. Los componentes anteriores importan su SVG directo.
- Los de la navegación en móviles: home, work, article, sports_esports y menu en la tab bar; close, mail, chevron_right y language en el Menu sheet.
- El de un caso con contraseña (CaseLock): lock en el botón y close en el modal.
- Los de la conversación de WhatsApp (WhatsAppChat, el caso de cobranza): signal_cellular_alt, wifi y battery_horiz_075 en la barra del teléfono; chevron_left, account_balance, verified, videocam, call y more_vert en el encabezado; reply y article en los botones; done_all en los mensajes del cliente; close y more_horiz en el Flow; add, mood, photo_camera y mic en la barra para escribir; restart_alt en Empezar de nuevo.
- En los templates va inline, con el mismo `path`.
- Licencia: Apache 2.0, en `src/assets/icons/LICENSE.txt`.

## Tokens que agrega el template (aprobados en la #6; Figma se alinea a estos)

- Radio en tres niveles: `--radius-card` 14 (sistema), `--radius-control` 8 para botones, `--radius-media` 4 para imágenes y `kbd`. Más `--radius-pill` para tags.
- Escala tipográfica dentro de los rangos del .md: display 40 a 68, title 36 a 56, h2 26 a 32, h3 21, card 24, row 20, lead 17 a 19, base 16, sm 15, meta 13, tag 12.5.
- Interlineado: display 1.04, headings 1.15, body 1.5.
- Espaciado en base 4 con los nombres del sitio actual, más `--space-22` (88) para el hero.
- Layout: prose 42rem, figure 52rem, rail 12rem, gutter fluido de 20 a 40.
- Foco: 2px en acento con 3px de offset.

## Tokens de la navegación en móviles (#24)

Están en `src/styles/tokens.css`, no en `styles.css`: el template no tiene tab bar.

- `--color-scrim`: ink oscuro al 60%, el mismo en los dos temas. Va detrás de un sheet.
- `--radius-segment` 6: un segmento dentro de un control segmentado, como el selector de idioma del sheet.
- `--type-size-sheet` 17 (el título de un sheet, como el Headline de Apple) y `--type-size-tab` 12 (el texto de la tab bar).
- `--space-7` 28: entre los bloques del sheet.
- `--layout-tab-bar` 49 (la fila de la tab bar, como la de Apple), `--layout-tab-bar-total` (la fila, su borde y el área segura de abajo: lo que la página deja libre al final) y `--layout-sheet` 390 (el ancho máximo de un sheet).

## Reglas del .md que aplica el template

- Bajada en acento. Links en ink con hover en acento. Viñetas en acento.
- JetBrains Mono solo en metadatos: etiquetas, tags, títulos de sección, email, pie.
- Divisorias de 1px. Header y footer a todo el ancho; las secciones, al ancho del contenido.
- Sin sombras, gradientes ni emojis. Los placeholders son líneas de 1px.
- Tamaño táctil mínimo de 44px.
- Tema claro u oscuro según el sistema operativo del visitante (`prefers-color-scheme`), sin toggle. Los componentes usan siempre `--color-ink`, `--color-text-secondary`, `--color-accent`, `--color-border` y `--color-paper`; en oscuro toman los valores de los tokens `*-on-dark` del .md. No hace falta escribir estilos oscuros por componente.

## Para Figma

- Variables: una colección Primitives con los 11 colores del .md y una colección Theme con los 5 tokens de uso (ink, text-secondary, accent, border, paper) en dos modos, Light y Dark, que apuntan a los primitivos. Más Space, Radius y Type size.
- Cada pantalla se revisa en los dos modos antes de pasarla a código.
- Estilos de texto: Display, Title, H2, H3, Card title, Row title, Lead, Body, Body small, Meta, Section title, Tag.
- Breakpoints del CSS: 640, 768, 832, 896 y 1024. Frames de referencia: 1440 y 390.

## Prompt sugerido para Claude Code

> Leé `design/templates/README.md`, `styles.css` y las tres páginas. Proponé un plan antes de tocar código: qué tokens cambian en el CSS global, qué componentes de Astro se modifican y cuáles se crean, siguiendo la tabla "Del sitio actual a este sistema". No implementes hasta que lo apruebe. No inventes contenido: lo que está entre corchetes queda como TODO.
