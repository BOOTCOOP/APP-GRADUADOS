# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.1.6] - 2026-12-23

⚠️ **Requiere release de tienda** (plugin nativo nuevo), el deploy de la API con
`php artisan migrate`, y la configuración de Firebase y Apple descripta en
`docs/releases-y-actualizaciones.md` → "Notificaciones push: requisitos del build".

### Added
- **Notificaciones push** en Android e iOS (`@capacitor-firebase/messaging`): el teléfono se registra al iniciar sesión y se da de baja al cerrarla, y tocar la notificación abre la pantalla que corresponde

### Changed
- Android `versionCode` 28: R8 activado, porque Play exige código optimizado desde febrero de 2027. **Se cerraba al abrir con la sesión iniciada en Android 13+**; el 29 lo apaga y el 30 lo reactiva corregido (`android/app/proguard-rules.pro`)

### Fixed
- La app de las tiendas pesaba 89 MB de más: el build nativo incluía los zips de todos los OTA publicados (`public/ota/`), que solo usa la web

## [2.1.5] - 2026-11-07

Bundle OTA sobre la 2.0.1 de tienda. Solo código web, sin cambios visibles.

### Removed
- Acciones `courses()` y `workshops()` del store `inscriptions`: nadie las despachaba y apuntaban a `inscriptions/courses` e `inscriptions/workshops`, rutas que en la API nunca respondieron (las tapaba `inscriptions/{inscription}` y devolvían 404). La API las quita en el mismo movimiento.

## [2.1.4] - 2026-10-20

Bundle OTA sobre la 2.0.1 de tienda. Solo código web.

⚠️ **Requiere el deploy de la API** (commit `87b85ce` de api-graduados, con
`php artisan migrate`): las fechas completas del taller (`schedule`), el
"mañana" en vez de "en 5 horas" y el botón de YouTube salen de ahí. Sin ese
deploy la card sigue mostrando solo la primera fecha y el botón no aparece.

### Fixed
- **El menú decía "Graduado UBA Derecho" a todos**: estaba fijo en el código. Ahora muestra la categoría real del perfil, la misma de "Mi cuenta"
- **Los links de las noticias no abrían**: vienen del sitio de la Facultad como relativos (`../empleos/`) y dentro de la app no apuntaban a ningún lado. Ahora se resuelven contra `www.derecho.uba.ar` y se abren en el navegador
- **Un taller de mañana figuraba "en 5 horas"** y los talleres de varias clases mostraban solo la primera fecha: la card lista todas las clases con su horario ("viernes 25 de septiembre y viernes 02 de octubre de 17:00 a 19:00 hs")

### Changed
- El comprobante de pago de los cursos se manda a **graduados@derecho.uba.ar** (antes contablepos@derecho.uba.ar)

### Added
- **"Ver en YouTube" en el detalle de las noticias** que tengan cargado el video en `/admin/noticias`

## [2.1.3] - 2026-09-24

Bundle OTA sobre la 2.0.1 de tienda. Solo código web.

⚠️ **Requiere el deploy de la API** (commits `02eb786` y `4b1f84c` de
api-graduados): el flag `is_preinscribed` y el precio en 0 para graduados UBA
salen de ahí. Sin ese deploy el detalle sigue diciendo "Ya estás inscripto".

### Fixed
- **Un curso que todavía debe el pago ya no figura como "Ya estás inscripto"**: quien no es graduado UBA queda preinscripto hasta que el Centro verifica el pago. El detalle muestra "Preinscripto · pendiente de pago" y la card del listado el chip "Preinscripto". Los graduados UBA, que no pagan, siguen viendo la inscripción confirmada

## [2.1.2] - 2026-09-24

Bundle OTA sobre la 2.0.1 de tienda. Solo código web.

### Changed
- **Se quita el tipo de usuario "Otros"** del registro y del cambio de tipo del perfil: quedan Graduado (UBA), Graduado (otra universidad) y Título en trámite (UBA)
- **Noticias ya no destaca las tres primeras**: el borde, el badge de estrella y el título más grande marcaban como "destacadas" a las tres más recientes, que es solo el orden de la lista
- El filtro de modalidad de Cursos dice "Todas" en vez de "Todas las modalidades", y el mensaje de lista vacía acompaña

### Fixed
- **Inscribirse a un taller no daba señal de vida**: el alta puede tardar unos segundos y el botón quedaba igual, así que se volvía a tocar y recién el segundo intento navegaba al éxito. Ahora muestra un spinner y queda bloqueado mientras se procesa
- **El "Abrir correo" de una postulación no llevaba el destinatario**: el `mailto:` se abría con `window.open(..., '_system')` y la dirección salía cruda del campo legacy, que se carga a mano y llega con espacios, con dos direcciones o envuelta en texto ("Enviar su CV a: x@y.com"). Ahora se navega con `window.location.href` —como ya hace SocialShare— y se extrae la dirección antes de armar el enlace
- Las búsquedas laborales **sin correo publicado** dejan de ofrecer "Abrir correo" y lo avisan, en vez de abrir el cliente de correo vacío

## [2.1.1] - 2026-09-17

Bundle OTA sobre la 2.0.1 de tienda. Solo código web.

### Fixed
- **El modal de postulación no mostraba el botón para abrir el correo**: dentro de un `ion-modal`, header/content/footer tienen que colgar de un `ion-page`. Sin él, `ion-content` ocupa todo el alto y el `ion-footer` queda fuera de la vista, así que el modal introducido en la 2.1.0 quedaba sin salida hacia la app de correo

### Added
- El **asunto sugerido se copia al tocarlo**, igual que la dirección de correo. (El asunto ya viajaba precargado en el `mailto:` desde la 2.1.0, pero con el botón invisible no había forma de comprobarlo)

## [2.1.0] - 2026-09-17

Bundle OTA sobre la 2.0.1 de tienda. Solo código web: no cambia el shell nativo
(`versionName` sigue en 2.0.1) ni el `latest_version` del backend.

⚠️ **Requiere el deploy de la API** (commits `3095d2d` y `aef0d71` de
api-graduados): las noticias y el filtro de modalidad de Talleres salen de
endpoints nuevos. Sin ese deploy, Noticias sigue vacía y el filtro no filtra.
Además, `COMUNICACIONES_ASSETS_BASE_URL` en el `.env` del server tiene que
apuntar a `https://www.derecho.uba.ar/comunicaciones` o las noticias se ven sin
imagen.

### Added
- **Teléfonos y correo del Centro en Contacto**: (5411) 5287-7023, 5287-7024 y graduados@derecho.uba.ar. Los teléfonos abren el discador con el número cargado y el correo abre el cliente de mail; el long-press sigue ofreciendo "copiar"
- **Banner del próximo curso/taller inscripto con "Ver más"**, que abre un modal con todos los inscriptos vigentes ordenados por fecha de inicio
- **Aviso de CV en Búsquedas laborales**: el mismo texto del sitio web (el Centro no recepciona los CV ni participa de la selección), en versión compacta
- **Modal intermedio al postularse**: explica que la postulación se hace enviando el CV por correo, con la dirección copiable, la fecha límite, el asunto sugerido y la declaración jurada. El registro de la postulación no cambia: sigue ocurriendo al tocar "Contactar"

### Fixed
- **Noticias no mostraba nada**: la app leía la tabla propia `feeds`, que nunca se pobló. Ahora trae las noticias del admin de comunicaciones (sección Graduados) y pagina de verdad — antes la vista ignoraba el slot de `InfinitePagination` y se quedaba en las 15 primeras
- **Talleres saltaba al scrollear**: la vista reordenaba por fecha de inicio lo ya descargado mientras la API paginaba por otro criterio, así que los talleres de cada página nueva se intercalaban entre los de arriba. El orden ahora lo manda la API (vigentes primero, terminados al final)
- **Los filtros de Talleres solo alcanzaban a lo descargado**: "Virtual" escondía talleres virtuales de las páginas siguientes. Queda un único filtro por modalidad, resuelto en la API, y la búsqueda también pasa a la API
- **El botón de atrás del header respondía al segundo toque**: `ion-back-button` ya navega solo y además tenía un `@click` con `router.back()`, así que un toque lanzaba dos navegaciones y vue-router abortaba una. El área táctil sube a los 48px que recomienda Android
- **Beneficios mostraba "% de descuento" sin número** cuando el porcentaje no está cargado, que es el caso del único beneficio publicado
- La card de "Mis cursos inscriptos" se veía cortada: tenía alto fijo de 70px con 50px de padding, así que un título de dos líneas empujaba la fecha fuera de la card

### Changed
- **Información de interés**: el link de Tribunales pasa a Organismos Públicos y se elimina esa categoría; se van el buscador y el filtro de categorías
- **Noticias**: se van el buscador y el filtro de categorías, que clasificaba por palabras clave del título (el origen no tiene categorías)
- **Beneficios**: se elimina la sección "Cómo utilizar este beneficio", que eran tres pasos fijos iguales para todos los beneficios, y el emoji 📅 pasa a ser un ícono de la app

## [2.0.4] - 2026-09-13

Bundle OTA sobre la 2.0.1 de tienda. Solo código web: no cambia el shell nativo
(`versionName` sigue en 2.0.1) ni el `latest_version` del backend.

### Fixed
- **El historial de cursos y talleres no mostraba el estado de cada inscripción** y, peor, las cards se creían disponibles: el botón decía "Inscribirse" sobre un taller terminado. En el historial cada ítem YA es una inscripción y trae su `inscriptions[0].status`, así que se pasa a sí mismo como `inscribed` en vez de cruzar con `courses/own` / `workshops/own` como hace el listado principal, que sí mezcla catálogo con inscripciones
- **El historial de talleres desordenaba la lista al paginar**: reordenaba en la vista con `sortByStartDate` sobre lo ya acumulado y por fecha de INICIO, así que los talleres de cada página nueva se intercalaban entre los de arriba. El orden (última fecha primero) lo manda la API y alcanza con respetarlo
- **"Publicar búsqueda" no hacía nada al tocar Finalizar**: el botón pasaba de "Guardando..." a "Finalizar" sin ningún mensaje. El `catch` del wizard asumía siempre un 422 de Laravel (`error.response.data.errors`) y ante cualquier otro error tiraba un TypeError adentro del propio catch, que se perdía. Ahora hay un aviso por cada caso (validación, sin conexión, endpoint caído, error del servidor), el 422 lleva al paso donde vive el campo con error en lugar de volver siempre al paso 1, y si falta completar algo sale un toast y la pantalla baja hasta el campo — antes solo se pintaba un texto rojo que podía quedar fuera de la vista
- La regla "teléfono o email" del mismo formulario rompía la validación entera cuando el valor no era un string, y el select de sexo escribía en `gender_id` mientras el modelo inicializaba `gender`

### Nota
⚠️ Publicar una búsqueda **sigue sin funcionar**: la API de producción no expone las rutas de escritura de `jobs` (`POST jobs`, `PUT/DELETE jobs/{id}` → 405; `switchStatus` y favoritos → 404). Este release arregla que la app lo avise; habilitarlas es trabajo del backend

## [2.0.3] - 2026-09-13

Bundle OTA sobre la 2.0.1 de tienda. Solo código web: no cambia el shell nativo
(`versionName` sigue en 2.0.1) ni el `latest_version` del backend.

### Fixed
- **La fecha de nacimiento no quedaba guardada** en "Mi cuenta". Sí se escribía en la base (`graduados_inscripto.fecha_nacimiento`), pero `UserResource` de la API no devolvía `birth_date`, así que la respuesta del `PUT /api/profile` pisaba el usuario cacheado con un objeto sin el campo y al reabrir la pantalla el botón volvía a decir "Seleccionar". Se arregla del lado de la API (campo nuevo en el resource, aditivo) y acá se hidrata la fecha desde el usuario fresco en `onMounted`, como ya se hacía con el DNI, para las sesiones cuyo cache viene de antes del cambio
- **El botón "Actualizar" del aviso de nueva versión no actualizaba**: buscaba el bundle ya descargado filtrando por status `success`, pero el plugin recién marca así a un bundle que llegó a correr y llamó a `notifyAppReady()` — el recién bajado queda en `pending`. Como no lo encontraba, caía en la rama de rescate, limpiaba el pendiente y volvía a chequear, con lo que el aviso reaparecía sin aplicar nada

## [2.0.2] - 2026-09-12

Bundle OTA sobre la 2.0.1 de tienda. Solo código web: no cambia el shell nativo
(`versionName` sigue en 2.0.1) ni el `latest_version` del backend.

### Fixed
- **No se podía cargar la fecha de nacimiento** en "Mi cuenta" ni en "Completar perfil". El calendario abría pero sin botones: `cancel-text`/`done-text` solo ponen el texto, y sin `show-default-buttons` Ionic no renderiza ninguno, así que el modal quedaba sin salida ni forma de confirmar. Además el modal iba a pantalla completa, los días se veían apagados porque `variables.css` invierte la escala `--ion-color-step-*` sobre `body`, y los números quedaban invisibles porque Ionic los pinta con `color: currentColor` y no con `--ion-text-color`
- El calendario abría siempre en el mes actual aunque el perfil ya tuviera una fecha: con `keep-contents-mounted` el `ion-datetime` se monta una sola vez y no reposiciona la vista al `value`
- **Se ofrecía inscripción a cursos y talleres que ya habían empezado**. La ventana de inscripción que manda la API es del PERÍODO, no del curso: los de la oferta "Agosto 2026" comparten `inscripcion_hasta` 23-09, así que uno que arrancó el 28-08 llegaba con `registration_closed: false`; `is_ended` tampoco lo tapaba porque mira el fin. En talleres pasaba por otro camino: `isEnded()` se calcula sobre la última fecha. Se corta con `hasStarted()` en detalle y card de cursos, detalle y card de talleres, y la revalidación de "Mi selección". El corte es estricto pero no retroactivo: un curso que empieza HOY todavía se puede inscribir, y el que ya está inscripto sigue viendo su confirmación

### Added
- Botón **"Volver"** en las ocho pantallas de sección que no lo tenían: Cursos, Talleres y Jornadas, Beneficios, Noticias, Material Bibliográfico, Información de interés, Búsqueda laboral y Trivias. El detalle de cada ítem ya la tenía, así que la navegación era inconsistente según el nivel. Como en el resto de la app, la flecha reemplaza a la hamburguesa

### Changed
- Los cursos se ordenan por el prefijo numérico del título ("02 - ...") del lado del cliente, para que el listado se vea ordenado aunque la API que responde todavía no traiga ese cambio
- En Contacto, el canal de YouTube va antes que el de novedades por WhatsApp

### Known issues
- El corte de "ya comenzó" es de interfaz: `POST /enroll` sigue aceptando la inscripción si se llama directo. La regla autoritativa tiene que ir en `EnrollmentChecker::canEnroll()` del lado de la API
- `GET /api/courses/{slug}` resuelve por `id` cuando el slug arranca con número (`10-uniones-convivenciales` devuelve "Riesgos del Trabajo", id 10): MySQL castea el slug a entero. La app no lo sufre porque navega por `id`, pero rompe deep links

## [2.0.1] - 2026-08-11

### Changed
- **Salto de 1.3.x a 2.0.1**: el App Store tenía publicada una versión **2.0** (creada el 18/7/2026) que no salió de este repo, y la línea de versiones del proyecto es única y compartida entre OTA, Android e iOS. Para que las tres sigan creciendo sobre lo que ya está publicado, todo pasa a 2.0.1: `package.json`, Android (`versionCode` 25) e iOS (build 7). El 1.3.7 llegó a compilarse (AAB `versionCode` 24 en Prueba interna, build 6 de iOS subido) pero nunca se publicó, y queda descartado
- Release de tienda Android e iOS: consolidan en el bundle nativo el JS que 1.3.4, 1.3.5 y 1.3.6 habían distribuido por OTA. No traen cambios funcionales propios
- El workflow `build-aab.yml` sube el AAB solo a Play Console, con la pista `internal` por defecto. A producción se llega **promoviendo** desde una pista de prueba: subir directo dejaba las pistas de prueba congeladas en un bundle viejo, y Play las cuenta para el requisito de nivel de API objetivo (en agosto de 2026 los bundles 15 y 16, en targetSdk 35, marcaban la app como incumplidora aunque producción ya estuviera en 36)

## [1.3.6] - 2026-08-10

### Added
- Rediseño del detalle de taller: la información (fechas, modalidad, quiénes exponen, inscripción) se ordena en bloques legibles en vez de un bloque de texto corrido
- La modalidad (virtual / presencial / híbrida) se muestra en el listado de talleres, con ícono propio. Se normaliza el texto libre que manda el backend ("Virtual", "A distancia", "Mixta"...) en `src/utils/modality.ts`
- Al recuperar la contraseña se muestra el mail **enmascarado** al que se envió el link (`masked_email` de la API), y un contacto a `graduados@derecho.uba.ar` por si no llega

### Changed
- Compartir un curso o taller ahora manda título, fecha, modalidad y expositores más el **link público** al ítem; antes cerraba con una referencia inútil ("Taller #2062"). El mensaje se arma en `src/utils/shareMessage.ts` y el link sale de `PUBLIC_WEB_URL` + la ruta, nunca de `window.location.href` (en el shell nativo eso da `capacitor://localhost/...`)
- Las actividades se ordenan **cronológicamente** por fecha de inicio en vez de por orden de publicación del backend; las que no tienen fecha válida van al final
- La leyenda de quienes dictan una actividad concuerda en número ("Expone" / "Exponen"), usando `teachers_count` de la API

### Fixed
- Compartir por WhatsApp desde la web usa `wa.me/?text=`: con `api.whatsapp.com/send` el mensaje llegaba completo en escritorio pero en el celular WhatsApp entregaba **solo el link**, perdiendo título y datos

## [1.3.5] - 2026-08-08

### Removed
- La solapa "Contacto" del detalle de búsqueda laboral: mostraba el teléfono y el mail como links, así que se podía escribir a la empresa sin pasar por el botón "Contactar", que es el único que registra la postulación contra la API. Ahora el contacto se alcanza solo por ese botón

## [1.3.4] - 2026-08-06

### Added
- "Buscar actualizaciones" ahora también consulta la **tienda**: si no hay OTA para aplicar y el backend informa una versión nativa más nueva (`latest_version` de `GET app/config`), ofrece ir a la tienda con un alert no bloqueante ("Ir a la tienda" / "Ahora no")

## [1.3.3] - 2026-08-03

### Changed
- Release de tienda Android: `versionName` 1.3.3 / `versionCode` 22 — primer AAB con **targetSdk 36** que llega a Play (requisito del 31/8/2026; producción estaba en 21/1.1.6 con targetSdk 35, las OTA no actualizan la tienda)
- Release de tienda iOS: `MARKETING_VERSION` 1.3.3 / build 5, y workflow nuevo **"Build iOS (release, para App Store)"** que archiva y sube a App Store Connect desde CI (runner macOS + cloud signing con API key de ASC) — ya no hace falta una Mac para publicar

### Added
- Aviso de actualización OTA disponible por dos vías que conviven en evaluación: toast accionable "Versión X disponible → Actualizar" (universal, con o sin sesión) y notificación local en la campanita (persistente, solo con sesión). Ambas aplican el bundle al instante recargando la app
- Botón "Buscar actualizaciones" en el footer del menú lateral: chequea el manifiesto, descarga si hace falta y aplica al momento, sin esperar un arranque en frío — pensado para iOS, donde no hay "forzar cierre" accesible y el proceso puede vivir días
- La capa de notificaciones soporta ítems locales generados por la app (separados de los del servidor: sobreviven al fetch, sus ids no viajan a la API y persisten tras el logout)

## [1.3.2] - 2026-08-02

### Fixed
- El FAB de inicio quedaba detrás de la barra de navegación de Android (edge-to-edge): la regla de `global.css` que lo separaba usaba selectores de atributo (`ion-fab[vertical="bottom"]`) que nunca matchean porque `@ionic/vue` pasa esos props como propiedad DOM y Stencil no los refleja como atributo. Ahora apunta a las clases `.fab-vertical-bottom`/`.fab-horizontal-end` que Ionic pone en el host
- Se backfillea el DNI en el perfil al refrescar el usuario

## [1.3.1] - 2026-08-02

### Fixed
- La postulación a búsquedas laborales salió rota en la 1.3.0: el merge del rediseño dejó dos acciones `jobs/apply` cruzadas y se registraba `id_busqueda=undefined` con datos vacíos, en silencio. Se unifica en el flujo del botón "Contactar" con registro silencioso contra la API
- Vuelve el botón "Contactar" en el detalle de búsqueda (el rediseño lo había reemplazado por un flujo que quedó inalcanzable)

### Removed
- `ApplyModal` y el enfoque descartado de postular contra el PHP del sitio web viejo (incluida `VITE_LEGACY_WEB_URL`)

## [1.3.0] - 2026-07-30

### Added
- Avatar del usuario en la navbar
- Registro silencioso de postulación al contactar una búsqueda laboral

### Changed
- Rediseño UX/UI general de la app
- "Actividades Online" abre la playlist de YouTube directamente desde el menú lateral y el inicio, con ícono de YouTube; antes el menú navegaba a `/classifieds`, que pedía login sin necesidad
- El enlace "Canal de Youtube" de Contacto apunta al canal `@DerechoUBA` (antes a una playlist vieja)

## [1.2.0] - 2026-07-23

### Changed
- Migración a **Capacitor 8** y `targetSdkVersion` **36** (Android 16): requisito de Google Play para poder seguir publicando actualizaciones después del 31/8/2026. AGP 8.13, Gradle 8.14.3, minSdk 23 → 24 (se pierde soporte de Android 6.0, ~2015), deployment target iOS 14 → 15
- `@capgo/capacitor-updater` 7 → 8 (misma configuración, mismo flujo OTA)
- Edge-to-edge obligatorio en Android 15+: la app dibuja detrás de las barras del sistema; los insets se resuelven con el puente CSS `--safe-area-inset-*` → `--ion-safe-area-*` en `src/theme/global.css` y el plugin core SystemBars (`style: "DARK"`)

### Fixed
- La barra de estado de Android (reloj/batería) tapaba el contenido desde la migración a targetSdk 35: el puente de safe areas empuja el header debajo de la barra, y las pantallas sin header (ej. completar perfil) ganan un espaciador en el layout blank
- El botón de volver en iOS decía "Back": ahora "Atrás" global vía `backButtonText` de Ionic

## [1.1.6] - 2026-07-13

### Fixed
- La foto de perfil no se guardaba: el refactor del perfil (`9937b25`) dejó de enviar el id de la imagen subida en el `PUT /profile`, así que el avatar se subía pero nunca quedaba asociado al usuario
- Cancelar la cámara o el selector de galería ya no deja una promesa rechazada sin manejar

## [1.1.5] - 2026-07-13

### Added
- Foto de perfil: action sheet para elegir entre sacar foto con la cámara o elegir de la galería

### Changed
- Migración del build de Vue CLI 5 (webpack) a **Vite 8** y de Jest 27 a **Vitest 4**: `npm audit` queda en 0 vulnerabilidades (eran 28 sin fix posible en Vue CLI), el build baja de ~100 s a ~20 s y el bundle OTA de ~6.8 MB a ~2.8 MB (ya no se empaqueta bundle legacy duplicado)
- Variables de entorno renombradas `VUE_APP_*` → `VITE_*` (los valores no cambian; la sesión de los usuarios se preserva)
- CI en Node 22 (requisito de Vite 8)

## [1.1.4] - 2026-07-12

### Security
- `swiper` 9 → 12.2: corrige prototype pollution crítica (GHSA-hmx5-qpq5-p643), la única vulnerabilidad que viajaba en el bundle de la app
- Saneamiento de devDependencies: se eliminan `cypress` (sin tests e2e reales) y `@capacitor/assets` (usar `npx @capacitor/assets` on demand); `npm audit` pasa de 41 vulnerabilidades (3 críticas) a 28 (0 críticas); las restantes esperan la migración a Vite/Vitest

### Fixed
- El test unitario de ejemplo apuntaba a un componente inexistente; ahora testea `safeRedirect`

## [1.1.3] - 2026-07-12

### Fixed
- Botón de volver en las pantallas de login, registro y recupero de contraseña (el layout blank ocultaba el header y en iOS no había forma de salir)

### Changed
- Avatar del menú lateral: iniciales de nombre + apellido, e ícono de silueta cuando no hay sesión

## [1.1.2] - 2026-07-10

### Fixed
- El bundle OTA 1.1.1 se compiló con la URL de API del `.env` local (localhost) y rompía todas las llamadas a la API en los teléfonos; `make-bundle.js` ahora aborta si detecta una URL de desarrollo embebida en el build

## [1.1.1] - 2026-07-10

### Added
- Versión de la app visible al pie del menú lateral (primer bundle publicado por OTA)

### Changed
- Bundle ID definitivo unificado en `ar.uba.derecho.graduados` (se elimina `com.kamecode.graduados` de Android)
- `make-bundle.js` excluye `ota/` del zip (evita anidar bundles anteriores)
- Los bundles OTA también pueden servirse desde `public/ota/` vía Pages (alternativa a GitHub Releases)

## [1.1.0] - 2026-07-10

### Added
- Actualizaciones OTA self-hosted con `@capgo/capacitor-updater` (modo manual): manifiesto `public/ota/latest.json` en GitHub Pages, bundles en GitHub Releases (tag `bundle-x.y.z`), rollback automático vía `notifyAppReady()` y campo `min_native_version` en el manifiesto
- Force update: chequeo de `min_version` contra `GET /api/app/config` al arrancar y en resume, más manejo del status 426 de la API (alert bloqueante con botón a la tienda)
- Scripts `build:native` (build con base `/` para el shell Capacitor) y `ota:build` (build nativo + empaquetado del bundle OTA con `tools/ota/make-bundle.js`)
- Documentación del proceso de releases y actualizaciones en `docs/releases-y-actualizaciones.md`

### Changed
- Migración de Capacitor 5 a 7 (targetSdk 35)
- Versionado unificado en 1.1.0: `package.json` (bundle JS), Android `versionName` 1.1.0 / `versionCode` 14, iOS `MARKETING_VERSION` 1.1.0 / `CURRENT_PROJECT_VERSION` 3
- Fix de `publicPath` para builds nativos: flag `CAPACITOR_BUILD=1` en `vue.config.js` fuerza base `/` (los builds web siguen usando `/APP-GRADUADOS/`)
- CI actualizado a Node 20

## [Unreleased] - 2024-09-15

### Added
- Comprehensive search functionality across all main sections
- Advanced filtering systems for content categorization  
- Automatic content categorization based on keywords
- Modern card-based designs for all list components
- Responsive layouts optimized for mobile devices
- Conditional rendering based on actual API data structure
- Infinite pagination optimization
- Loading states and skeleton components
- Improved navigation between list and detail views

### Changed
- **Programas/Cursos**: Complete redesign with search, filters, and modern card layout
- **Noticias**: Intelligent automatic categorization system implemented  
- **Material Bibliográfico**: Enhanced search by title, author, and subject
- **Búsqueda Laboral**: Job filtering by type and improved salary display
- **Talleres/Actividades**: Workshop availability filtering and status indicators
- **Información de Interés**: Category-based organization and search
- **Notificaciones**: Type-based categorization and filtering system
- **Home**: Reorganized lateral menu and improved shortcuts

### Fixed
- Vue.js warnings and console errors throughout the application
- Navigation issues between course list and detail views (slug vs ID routing)
- Removed irrelevant sections from detail views (bibliography sections in courses)
- Unused imports and functions cleanup
- Responsive design issues on mobile devices
- API data structure mismatches with UI expectations

### Removed
- Hardcoded data that didn't match API responses
- Irrelevant UI components (unsubscribe buttons in course details)
- Deprecated component imports and unused functions
- Test/dummy data displays in production components

## Technical Details

### Architecture Improvements
- **Vue 3 Composition API**: Consistent usage across all components
- **TypeScript**: Enhanced type safety with proper interfaces
- **Ionic Components**: Modern mobile-first component library
- **Vuex State Management**: Centralized data fetching and state
- **Modular Components**: Reusable and maintainable component structure

### Performance Optimizations  
- **Computed Properties**: For expensive filtering operations
- **Conditional Rendering**: Only render components with valid data
- **Infinite Scroll**: Optimized loading for large datasets
- **Component Lazy Loading**: Reduced initial bundle size
- **Reactive Search**: Debounced search implementation

### Code Quality
- **ESLint Compliance**: Removed all linting warnings
- **TypeScript Strict Mode**: Enhanced type checking
- **Component Props Validation**: Proper prop definitions
- **Error Handling**: Comprehensive error states
- **Console Cleanup**: Removed debug logs from production

## File Changes Summary

### Modified Files (30+)
```
src/views/courses/Courses.vue              (+224, -0)
src/views/courses/Detail.vue               (+366, -0) 
src/views/courses/components/Course.vue    (+291, -0)
src/views/feeds/Feeds.vue                  (+590, -0)
src/views/jobs/Jobs.vue                    (+289, -0)
src/views/bibliography/Bibliography.vue    (+265, -0)
src/views/activities/Activities.vue        (+294, -0)
src/views/information-of-interest/InformationOfInterest.vue (+469, -36)
src/views/components/Notifications.vue     (+332, -0)
src/views/home/Shortcuts.vue              (+153, -0)
src/views/components/Menu.vue              (+42, -7)
```

### New Files
```
src/views/courses/Detail_old.vue           (backup)
MEJORAS_IMPLEMENTADAS.md                   (documentation) 
RESUMEN_TECNICO.md                         (technical summary)
CHANGELOG.md                               (this file)
mejoras.txt                                (requirements)
INFORME_PRUEBAS_BIBLIOGRAFIA.md           (testing report)
```

### Configuration Updates
```
vue.config.js                             (file download config)
android/app/src/main/AndroidManifest.xml  (permissions)
capacitor.config.ts                       (app settings)
```

## Statistics
- **Total Lines Added**: 4,387
- **Total Lines Removed**: 1,153  
- **Net Lines Added**: +3,234
- **Files Modified**: 30+
- **Commits**: 8 major commits
- **Development Time**: ~2 weeks
- **Sections Improved**: 8 main sections

## Deployment Notes

### Prerequisites
- Node.js 16+
- Ionic CLI
- Capacitor CLI (for mobile builds)

### Build Commands
```bash
# Install dependencies
npm install

# Development server
npm run serve

# Production build  
npm run build

# Mobile build
ionic capacitor build android
ionic capacitor build ios
```

### Environment Configuration
- API endpoints configured in `.env`
- Network security config updated for Android
- File download permissions configured

## Future Roadmap

### Phase 1: User Testing
- [ ] Beta testing with real users
- [ ] Performance monitoring setup  
- [ ] Analytics implementation
- [ ] Bug fixes based on feedback

### Phase 2: Advanced Features
- [ ] Push notifications integration
- [ ] Offline functionality
- [ ] Advanced search with filters
- [ ] User preferences and customization

### Phase 3: Platform Expansion  
- [ ] iOS App Store deployment
- [ ] Google Play Store optimization
- [ ] Web app PWA features
- [ ] Desktop application consideration

---

**Maintainer**: Miguel Maidana  
**Project**: APP-GRADUADOS  
**Client**: Centro de Graduados - Facultad de Derecho  
**Last Updated**: September 15, 2024
