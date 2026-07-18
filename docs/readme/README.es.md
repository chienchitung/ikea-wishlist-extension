# Asistente de lista de la compra IKEA (extensión de Chrome)

[English](../../README.md) | [繁體中文](README.zh-TW.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja.md) | [한국어](README.ko.md) | [Deutsch](README.de.md) | [Français](README.fr.md) | [Nederlands](README.nl.md) | **[Español]** | [Italiano](README.it.md) | [Polski](README.pl.md)

Marca artículos como favoritos mientras navegas por los sitios oficiales de IKEA en todo el mundo, organízalos en categorías de habitaciones y suma el coste automáticamente — luego expórtalo a PDF o envía la lista por correo electrónico. **No se requiere cuenta de IKEA ni inicio de sesión.** Tu lista se almacena localmente en el navegador (`chrome.storage.local`), separada por mercado, y solo está vinculada a este perfil de Chrome.

> Esta es una herramienta de ayuda no oficial, desarrollada de forma independiente, y no está afiliada, respaldada ni conectada de ninguna manera con Inter IKEA Systems B.V.

## Sitios compatibles

Funciona en los sitios web oficiales de IKEA de **más de 64 países**, tanto en la plataforma global compartida como en sitios de mercados independientes:

- [ikea.com.tw](https://www.ikea.com.tw/zh) / [ikea.com.hk](https://www.ikea.com.hk/zh) / [ikea.co.id](https://www.ikea.co.id/) — Taiwán / Hong Kong / Indonesia (el mismo sistema subyacente)
- **`www.ikea.com/{país}/{idioma}/`** — La plataforma global compartida de IKEA, que presta servicio a la mayoría de los países compatibles (Reino Unido, Alemania, EE. UU., Francia, Japón, Australia, Canadá y más). Verificado en directo en Reino Unido, Alemania y Corea; se supone que otros mercados son compatibles, pero no se han confirmado individualmente.
- `ikea.pr`, `ikea.com.do`, `ikea.gr`, `ikea.is`, `ikea.bg`, `ikea.com.tr`, `ikea.com.cy` — sitios de mercados independientes
- `planner.ikea.com.tw` / `planner.ikea.com.hk` — IKEA Planner (combinaciones de muebles personalizadas como BILLY o STORAGE ONE)
- `www.ikea.cn` — China continental. Una tercera plataforma totalmente independiente (su propio sistema de componentes, su propio comportamiento del botón de favoritos) — el botón de favoritos de la página de producto es compatible; añadir a favoritos desde las tarjetas de las páginas de listado/resultados de búsqueda aún no se ha verificado (ver Limitaciones conocidas).

Ya se admiten los dominios independientes de Grecia, Islandia, Bulgaria, Turquía, Chipre, Puerto Rico y República Dominicana. Los sitios de las islas españolas aún requieren una verificación separada.

## Cómo marcar un artículo como favorito

**Simplemente usa el icono de corazón propio del sitio** — en la esquina superior derecha de las tarjetas de producto, o junto al botón "Añadir al carrito" en una página de producto. No se añade ningún botón nuevo a la página.

Cómo funciona: en algunos sitios (p. ej., Taiwán/Hong Kong, China), hacer clic en el icono de corazón nativo sin haber iniciado sesión normalmente redirige a una página de inicio de sesión. Esta extensión **intercepta** ese clic (antes de que se ejecute el gestor propio del sitio) y abre en su lugar su propio selector de habitación — nunca es necesario iniciar sesión.

En las páginas de producto (no en las páginas de categoría/listado), también aparece un botón flotante "Añadir a la lista de la compra" en la esquina inferior derecha, como un segundo punto de entrada más visible, vinculado específicamente a la lista de esta extensión.

- Lista de productos / categoría / resultados de búsqueda: haz clic en el corazón de una tarjeta
- Página de producto individual: haz clic en el corazón junto a "Añadir al carrito", o en el botón flotante
- Artículo ya marcado como favorito: haz clic de nuevo en el corazón para moverlo a otra habitación o eliminarlo

## Instalación (cargar extensión sin empaquetar)

1. Ve a `chrome://extensions`
2. Activa el "Modo de desarrollador" (arriba a la derecha)
3. Haz clic en "Cargar extensión sin empaquetar" y selecciona esta carpeta `ikea-wishlist-extension`
4. Visita cualquier sitio de IKEA compatible — aparecerá una pestaña vertical "Lista de la compra" en el borde derecho de la página

**Después de editar el código, recarga la extensión desde `chrome://extensions` y actualiza la página.**

## Funciones

| Función | Notas |
|---|---|
| No requiere inicio de sesión | Los clics en el botón de favoritos nativo se interceptan antes de que pueda activarse la redirección de inicio de sesión propia del sitio |
| Organización por habitaciones | 12 habitaciones integradas, tomadas directamente de las categorías propias de IKEA "Comprar por habitación" (Dormitorio / Salón / Cocina / Exterior / Comedor / Oficina / Baño / Habitación infantil / Gaming / Lavandería / Recibidor / Garaje), totalmente personalizable en los ajustes |
| Totales automáticos | Subtotal por habitación y total general, actualizados en directo, con la precisión decimal que muestra el sitio oficial (sin redondeo forzado) |
| Selección y eliminación masiva | Casilla de verificación por artículo, "Seleccionar todo" (limitado a la habitación actualmente filtrada), eliminar los seleccionados en una sola acción |
| Exportar a PDF | Abre una página lista para imprimir que puedes guardar como PDF, incluyendo una copia de seguridad de texto incorporada |
| Enviar la lista por correo | Abre tu aplicación de correo predeterminada con la lista ya rellenada |
| Listas separadas por mercado | Los artículos añadidos en el sitio de un mercado de IKEA nunca se mezclan con la lista de otro mercado |
| Panel multilingüe | Ajustes → idioma del panel: elige entre 11 idiomas (chino tradicional / chino simplificado / inglés / japonés / coreano / alemán / francés / neerlandés / español / italiano / polaco), preseleccionado según el sitio que estés visitando — se aplica a la interfaz del panel y al texto de exportación de PDF/correo |
| Pausar la extensión | Un interruptor en los ajustes restaura el comportamiento original del icono de corazón del sitio |
| Restaurar desde una copia de seguridad | Cada PDF exportado incluye un bloque de copia de seguridad en texto plano que puedes volver a pegar si tu lista se elimina accidentalmente |
| Compatibilidad con IKEA Planner | Aparece un botón flotante "Añadir a la lista de la compra" en las páginas de diseño de Planner, que abre un formulario de entrada manual (Planner no expone datos fiables de precio/producto) |
| A prueba de duplicados | Los artículos se comparan por número de referencia cuando está disponible, de modo que el mismo producto añadido desde distintas páginas no se añada dos veces |

## Limitaciones conocidas

- Solo el Reino Unido, Alemania y Corea se han verificado en directo en la plataforma global (`www.ikea.com/{país}/{idioma}/`); se supone que los demás mercados de esa plataforma son compatibles, pero no están confirmados.
- En `www.ikea.cn`, actualmente solo se admite el botón de favoritos de la página de producto. Las tarjetas de las páginas de listado/resultados de búsqueda no muestran un icono de favoritos cuando no se ha iniciado sesión (puede requerir iniciar sesión o pasar el ratón por encima) — esto no se ha verificado.
- Los diseños de IKEA Planner no exponen una lista fiable de precios o piezas — solo el código y el nombre del diseño se capturan automáticamente; tú introduces el precio manualmente.
- El envío de correo utiliza un simple enlace `mailto:` (abre tu propia aplicación de correo) — no hay servicio de terceros ni compatibilidad con archivos adjuntos.
- "Restaurar desde una copia de seguridad" solo reconoce el texto de copia de seguridad de PDF exportado por esta misma extensión.

Para notas técnicas detalladas, el razonamiento detrás de los selectores y hallazgos por mercado (solo en chino tradicional), consulta [DEVELOPMENT.md](../../DEVELOPMENT.md).

## Estructura del proyecto

```
ikea-wishlist-extension/
├── manifest.json
├── icons/
├── background/
│   └── service-worker.js   Clic en el icono de la barra de herramientas -> alterna el panel
└── content/
    ├── site-adapter.js     Selectores y extracción de datos por sitio
    ├── i18n.js              Diccionarios de traducción zh-TW / zh-CN / en / ja / ko / de / fr / nl / es / it / pl
    ├── storage.js          Capa de datos chrome.storage.local
    ├── panel.js             Interfaz del panel lateral (Shadow DOM)
    └── content-script.js    Monta el panel, intercepta los clics en favoritos
```
