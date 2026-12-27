# El Tiempo

Aplicación web ligera para consultar la temperatura actual, la previsión por horas de las próximas 24 horas y la previsión de los próximos 7 días en cualquier lugar del mundo. Interfaz en español, sin claves de API y sin backend: todo se calcula y se muestra en el navegador.

**Demo:** <https://xelag.github.io/el-tiempo/>

## Características

- **Tiempo actual**: temperatura, sensación térmica, condición, humedad, viento, probabilidad de lluvia, índice UV, amanecer y atardecer.
- **Próximas 24 horas**: tira horaria con icono, temperatura y probabilidad de precipitación.
- **Próximos 7 días**: máximas, mínimas, probabilidad de lluvia y barra de rango térmico.
- **Buscar un lugar**: autocompletado con resultados de todo el mundo, navegable con el teclado (flechas, Intro y Escape).
- **Elegir en el mapa**: haz clic en cualquier punto del mapa para consultar el tiempo allí. Al hacer clic se muestra primero un nombre provisional con las coordenadas y, en cuanto responde el geocodificador inverso, se sustituye por el nombre real.
- **Usar mi ubicación**: botón de geolocalización del navegador para consultar el tiempo donde estás.
- **Favoritos**: guarda hasta 12 lugares para volver a ellos con un clic.
- **Unidades**: cambio instantáneo entre grados Celsius (°C) y Fahrenheit (°F), sin volver a pedir datos.
- **Enlace compartible**: la ubicación queda reflejada en la URL.
- **Instalable como app (PWA)**: se puede instalar en Android desde Chrome con el botón «Instalar» o el menú del navegador, y también en iPhone/iPad desde Safari. Se abre a pantalla completa, con su icono propio y arranque sin conexión de la interfaz.
- **Diseño oscuro y adaptable**: panel flotante y mapa azul oscuro en escritorio; en móvil el mapa ocupa casi toda la pantalla con teselas en gris carbón, la barra superior flota sobre él y la previsión queda en una hoja inferior que se desplaza por dentro.
- **Accesible**: etiquetas ARIA, búsqueda tipo *combobox*, foco visible, mensajes de estado y respeto por `prefers-reduced-motion`.
- **Sin dependencias de pago**: no requiere claves ni registro en ningún servicio.

## Tecnologías

- [Vite 8](https://vite.dev/) como servidor de desarrollo y empaquetador.
- [TypeScript 7](https://www.typescriptlang.org/) en modo estricto, sin framework de interfaz.
- [Leaflet 1.9](https://leafletjs.com/) para el mapa interactivo.
- [Vitest 5](https://vitest.dev/) para las pruebas unitarias.
- Tipografía [Outfit](https://fonts.google.com/specimen/Outfit) empaquetada con `@fontsource-variable/outfit`.
- PWA sin dependencias externas: manifiesto web, service worker propio y [Sharp](https://sharp.pixelplumbing.com/) solo para generar los iconos.

Los iconos del tiempo y de la interfaz son SVG propios, dibujados en línea y animados con CSS. Los iconos de la app se generan con `npm run icons` a partir de un SVG.

## Datos y servicios

| Uso | Servicio | Notas |
| --- | --- | --- |
| Previsión y tiempo actual | [Open-Meteo](https://open-meteo.com/) | Gratuito para uso no comercial y sin clave de API. |
| Búsqueda de lugares | [Open-Meteo Geocoding](https://open-meteo.com/en/docs/geocoding-api) | Autocompletado por nombre. |
| Geocodificación inversa | [Nominatim](https://nominatim.org/) de OpenStreetMap | Convierte las coordenadas de un clic en un nombre de lugar. |
| Mapa | [OpenStreetMap](https://www.openstreetmap.org/) | Teselas estándar gratuitas, oscurecidas con un filtro CSS. |

> La instancia pública de Nominatim es para uso moderado. Si vas a recibir mucho tráfico, aloja tu propio Nominatim o cambia `reverseGeocode` en `src/api/geocoding.ts` por otro proveedor. Las peticiones ya están retrasadas 350 ms y se cancelan cuando el usuario elige otro punto.

Las temperaturas se piden siempre en grados Celsius y se convierten en el cliente. No se envían datos a ningún servidor propio.

## Puesta en marcha

Requisitos: [Node.js](https://nodejs.org/) 22 o superior y npm.

```bash
npm install
npm run dev
```

El servidor de desarrollo queda en <http://localhost:5173>.

### Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Inicia el servidor de desarrollo con recarga en caliente. |
| `npm run build` | Comprueba los tipos y genera el sitio de producción en `dist/`. |
| `npm run preview` | Sirve el contenido de `dist/` en <http://localhost:4173>. |
| `npm test` | Ejecuta las pruebas unitarias con Vitest. |
| `npm run typecheck` | Comprueba los tipos con TypeScript. |
| `npm run icons` | Regenera los iconos PNG de la app en `public/icons/`. |

## Instalar en el móvil (Android)

La web es una PWA instalable, así que se puede usar como una app normal:

1. Abre <https://xelag.github.io/el-tiempo/> en **Chrome para Android** (o en otro navegador basado en Chromium, como Edge o Samsung Internet).
2. Pulsa el botón **«Instalar»** que aparece en la barra superior de la web. Si no lo ves, abre el menú **⋮** del navegador y elige **«Instalar aplicación»** o **«Añadir a pantalla de inicio»**.
3. Confirma. El icono de **El Tiempo** aparecerá en la pantalla de inicio y en el cajón de aplicaciones, y se abrirá a pantalla completa, sin la barra del navegador.

En **iPhone o iPad** (Safari): pulsa **Compartir → Añadir a pantalla de inicio**. El botón «Instalar» solo aparece en navegadores compatibles con el aviso de instalación; en el resto se usa el menú del navegador.

Notas:

- El service worker guarda la interfaz (HTML, estilos, scripts, fuentes e iconos) para que la app abra al instante e incluso sin conexión. La previsión, la búsqueda y el mapa sí necesitan internet; sin conexión se muestra el aviso de error con el botón de reintentar.
- Para probar la instalación en local: `npm run build`, `npm run preview` y abre <http://localhost:4173> en Chrome (los service workers solo funcionan en HTTPS o en `localhost`; en `npm run dev` no se registra para no interferir con la recarga en caliente).
- Si algún día cambias `public/sw.js`, súbele el número a `CACHE_NAME` (`el-tiempo-v3`, `v4`…) para que los navegadores descarten la caché anterior.

## Estructura del proyecto

```text
el-tiempo/
├─ .github/workflows/deploy.yml   Flujo de trabajo de GitHub Pages
├─ public/
│  ├─ favicon.svg
│  ├─ manifest.webmanifest        Manifiesto de la PWA
│  ├─ sw.js                       Service worker (caché de la interfaz)
│  └─ icons/                      Iconos PNG de la app (192, 512, maskable…)
├─ scripts/
│  └─ generate-icons.mjs          Genera los iconos con Sharp
├─ src/
│  ├─ api/
│  │  ├─ geocoding.ts             Búsqueda y geocodificación inversa
│  │  └─ openMeteo.ts             Previsión y tiempo actual
│  ├─ lib/
│  │  ├─ format.ts                Formato de temperaturas, horas, viento…
│  │  ├─ html.ts                  Escape de HTML
│  │  ├─ icons.ts                 Iconos SVG de interfaz y del tiempo
│  │  ├─ places.ts                Utilidades de lugares y lugar por defecto
│  │  ├─ pwa.ts                   Registro del service worker y botón Instalar
│  │  ├─ selectors.ts             Cálculos puros (horas, sol, rangos)
│  │  ├─ storage.ts               Persistencia en localStorage
│  │  ├─ urlState.ts              Lectura y escritura de la URL
│  │  └─ weather.ts               Códigos WMO en español
│  ├─ ui/
│  │  ├─ map.ts                   Mapa Leaflet y marcador
│  │  ├─ panel.ts                 Panel de previsión
│  │  └─ search.ts                Buscador con autocompletado
│  ├─ main.ts                     Orquestación de la aplicación
│  ├─ style.css                   Estilos
│  └─ types.ts                    Tipos compartidos
├─ index.html
├─ vite.config.ts
├─ tsconfig.json
└─ package.json
```

Las pruebas unitarias cubren la lógica pura de `src/lib/` (`format`, `places`, `selectors`, `urlState` y `weather`).

## Parámetros de la URL

La ubicación se puede compartir con los parámetros `lat`, `lon` y `lugar`:

```text
https://xelag.github.io/el-tiempo/?lat=40.4168&lon=-3.7038&lugar=Madrid%2C+Comunidad+de+Madrid%2C+Espa%C3%B1a
```

Si faltan o no son válidos se usa Madrid como ubicación por defecto.

## Privacidad

- Sin cuentas, cookies ni analítica.
- Las preferencias se guardan solo en tu navegador (`localStorage`): unidad (`eltiempo:unit`), último lugar (`eltiempo:last-place`) y favoritos (`eltiempo:favorites`).
- La caché offline de la app (service worker) se guarda también en tu dispositivo y solo contiene los archivos de la propia web.
- Las peticiones de datos van directamente desde tu navegador a Open-Meteo, Nominatim y OpenStreetMap.

## Publicar en GitHub Pages

El repositorio incluye el flujo de trabajo [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), que en cada push a `main` (o al lanzarlo a mano desde la pestaña **Actions**) instala dependencias, comprueba tipos, ejecuta las pruebas, construye el sitio y lo publica en GitHub Pages.

Pasos la primera vez:

1. Crea un repositorio **público** llamado `el-tiempo` en <https://github.com/new> sin README ni `.gitignore` (para no mezclarlo con el historial local).
2. Conecta y sube el repositorio local:

   ```bash
   git remote add origin https://github.com/XelaG/el-tiempo.git
   git push -u origin main
   ```

3. En GitHub, entra en **Settings → Pages → Build and deployment** y elige **GitHub Actions** como origen.
4. Espera a que termine la ejecución en la pestaña **Actions**. La web quedará en <https://xelag.github.io/el-tiempo/>.

`vite.config.ts` usa `base: './'`, de modo que los recursos se cargan con rutas relativas y funcionan tanto en la raíz de un dominio como en la subruta `/el-tiempo/` de Pages.

## Licencia

[MIT](LICENSE) © 2026 XelaG
