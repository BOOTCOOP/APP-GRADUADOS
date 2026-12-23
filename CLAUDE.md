# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Qué es este proyecto

App móvil/web del Centro de Graduados de la Facultad de Derecho (UBA). Frontend **Ionic 6 + Vue 3 + TypeScript** sobre **Vite** (tests con **Vitest**), empaquetada como nativa con **Capacitor** (carpetas `android/` e `ios/`). El backend es una API Laravel externa (`VITE_API_URL` en `.env`, hoy `https://graduados.derecho.uba.ar/api`); en este repo solo vive el frontend.

Idioma del proyecto: código, comentarios, commits y docs en **español**.

## Comandos

```bash
npm run serve          # dev server Vite (http://localhost:8080)
npm run build          # build producción web (base /APP-GRADUADOS/)
npm run lint           # eslint directo (usa .eslintignore)
npm run type-check     # tsc --noEmit (el build de Vite no typechequea)
npm run test:unit      # vitest run
npm run test:unit -- tests/unit/example.spec.ts   # un solo archivo
npm run test:unit -- -t "nombre del test"         # un solo test
npm run deploy         # build + gh-pages -d dist (GitHub Pages)
```

Deploy web: GitHub Pages en `https://BOOTCOOP.github.io/APP-GRADUADOS`. El `postbuild` copia `dist/index.html` a `dist/404.html` para que las rutas SPA funcionen en Pages. En producción la base es `/APP-GRADUADOS/` (ver `vite.config.ts`).

Variables de entorno (`.env`): `VITE_API_URL` (base de la API) y `VITE_APPLICATION_NAME` (su **valor** deriva las claves de localStorage para token y usuario — cambiarlo desloguea a todos). `VITE_APP_VERSION` no va en `.env`: la inyecta `vite.config.ts` desde `package.json`.

## Arquitectura

### Modelo de acceso: app pública por defecto

Refactor reciente (commit `ea2c474`): la app se navega **sin sesión**. Solo las rutas con `meta: { auth: true }` exigen login; el guard en [src/router/index.ts](src/router/index.ts) redirige a `/login?redirect=<destino>`. Para acciones puntuales dentro de páginas públicas (ej. botón "inscribirse") se usa `useRequireAuth()` de [src/uses/requireAuth.ts](src/uses/requireAuth.ts), que valida el `?redirect=` con `safeRedirect()` (solo paths internos).

El mismo guard fuerza `complete-profile` si el usuario logueado tiene `profile_complete === false`.

⚠️ **Pendiente**: la API de producción todavía debe abrir los 11 endpoints GET públicos (courses, workshops, feeds, interests, bibliographies, slider/home) con auth opcional. El detalle está en `BACKEND-PROMPT-endpoints-publicos.md` (borrable una vez aplicado en el backend).

### Inscripción múltiple ("mi selección")

Se puede armar una selección de talleres y cursos e inscribirse a todos juntos. El estado vive en [src/uses/enrollmentCart.ts](src/uses/enrollmentCart.ts) (ref compartido + localStorage, mismo patrón que `currentUser.ts` — **no** Vuex, que acá son repositorios sin estado) y la llamada HTTP en el módulo `enrollments/batch`. Tres reglas que no son obvias:

- **No reserva nada.** El carrito es una lista local de intenciones; el cupo se revalida contra la API al abrir [/mi-seleccion](src/views/inscriptions/Cart.vue) y lo que ya no está disponible se marca con el motivo y no se envía.
- **La API responde 200 con `{enrolled, failed}`**, no todo-o-nada: hay que mirar `failed` y no solo el `catch`. La pantalla de resultado lista lo que falló con su motivo, incluyendo lo que se bloqueó en la revalidación y nunca se mandó.
- **El login se pide al confirmar, no al agregar.** Un anónimo puede armar la selección; `/mi-seleccion` es pública y el `?redirect=` lo trae de vuelta con la selección intacta (persistida).

El botón `EnrollmentCartToggle` solo aparece cuando la actividad admite inscripción (flags `is_ended` / `is_full` / `registration_closed` / `is_enrolled`), y la barra `EnrollmentCartBar` se monta en el slot `#footer` del layout para no tapar la última card ni pelearse con el FAB. El flujo de inscripción de a uno desde el detalle queda intacto.

### Postulación a búsquedas laborales

El botón "Contactar" del detalle ([src/views/jobs/Show.vue](src/views/jobs/Show.vue)) abre el teléfono o el mail de la búsqueda y, cuando es por mail, **registra la postulación de forma silenciosa** con `POST jobs/{id}/apply`. Ese endpoint no lleva body: el backend identifica a la persona por el Bearer token y toma los datos del perfil, por eso la acción `jobs/apply` recibe el **id pelado** (`dispatch('jobs/apply', job.id)`) y no un objeto. Como la API necesita nombre y apellido, antes de registrar se chequea el perfil y si faltan se piden con un popup (`promptCompleteProfile`) que los guarda con `PUT profile`. Si el registro falla no se interrumpe ni se avisa: el contacto por mail es lo que la persona pidió.

### Publicar búsqueda: escrituras cerradas en el backend

⚠️ **Pendiente (verificado el 13/09/2026)**: la API de producción **no expone las rutas de escritura de búsquedas**. `POST jobs`, `PUT jobs/{id}` y `DELETE jobs/{id}` responden **405** (`Supported methods: GET, HEAD`) y `POST jobs/{id}/switchStatus` y `POST/DELETE jobs/favorites/{id}` responden **404**. Las lecturas (`GET jobs`, `jobs/own`, `jobs/favorites`) sí existen. Hasta que el backend las abra, el wizard de [src/views/jobs/form/Form.vue](src/views/jobs/form/Form.vue) no puede guardar nada: ahora avisa al usuario en vez de fallar en silencio (el `catch` asumía un 422 de Laravel y reventaba con un TypeError ante cualquier otro error).

### Enlaces externos

Todo lo que sale de la app (canal de YouTube del Centro = "Actividades Online" y link de Contacto, WhatsApp de consultas, redes, y la base pública `PUBLIC_WEB_URL` + `publicUrl()` que usan los links para compartir) vive en [src/uses/externalLinks.ts](src/uses/externalLinks.ts) y se abre con `window.open(url, '_system')` para que el SO lo resuelva con la app nativa. Dos reglas que ya costaron bugs: **el canal de YouTube es el del Centro** (`@centrodegraduadosderechouba`, no `@DerechoUBA`) y hay **un solo destino**: "Actividades Online" y Contacto llevan los dos al canal completo — antes el primero abría una playlist puntual y el segundo el canal de la Facultad, y el Centro pidió corregir ambos. **WhatsApp usa `wa.me`** (no `web.whatsapp.com`, que fuerza el cliente web en el celular) y **"Actividades Online" abre el canal directo** tanto desde el acceso rápido del inicio como desde el menú — la ruta `/classifieds` quedó solo para deep-links viejos de notificaciones y ya no exige sesión.

**Links dentro de las noticias**: el cuerpo de cada noticia es HTML del sitio de la Facultad y trae links **relativos** (`../empleos/`) porque esa página publica `<base href="https://www.derecho.uba.ar">`. En la app no hay base, así que [src/views/feeds/Show.vue](src/views/feeds/Show.vue) intercepta los clics del `v-html`, los resuelve con `legacySiteUrl()` contra `LEGACY_SITE_URL` y los abre con `openExternal()`. El botón "Ver en YouTube" del mismo detalle sale de `video_url`, que el Centro carga a mano en `/admin/noticias` de la API.

**Compartir contenido**: `SocialShare.vue` (WhatsApp / mail / copiar) arma el mensaje con [src/utils/shareMessage.ts](src/utils/shareMessage.ts) y siempre cierra con el link público al ítem — antes mandaba una referencia inútil ("Taller #2062"). El link se deriva de `route.path` (o del `path`/`url` que pase la vista) sobre `PUBLIC_WEB_URL`, **nunca** de `window.location.href`: en el shell nativo eso da `capacitor://localhost/...`. Si no hay ruta del ítem, cae al listado de la sección. Y en `Share.share()` el link va dentro de `text` y no en `url`, porque Android concatena los dos campos y quedaría duplicado. En la web el botón sale por `whatsappShareUrl()` (`wa.me/?text=`): con `api.whatsapp.com/send` el mensaje llegaba completo en escritorio pero en el celular WhatsApp entregaba **solo el link**.

### Autenticación

- **Login por DNI** (no email): `POST auth/login` → `{ accessToken, user }`. Errores: 422 credenciales, 409 registro pendiente de confirmar.
- **Registro** ([src/uses/auth.ts](src/uses/auth.ts)): wizard que arranca con `check-dni` (read-only) y ramifica en Caso A (DNI en el padrón legacy → solo confirma por email enmascarado), Caso B (graduado de otra universidad → formulario completo, opcionalmente con documento vía FormData) o disputa (DNI ya usado → `auth/register/dispute` para resolución manual).
- **Sesión**: token y usuario en localStorage vía [src/utils/apitoken.ts](src/utils/apitoken.ts) y [src/utils/user.ts](src/utils/user.ts). La capa reactiva es [src/uses/currentUser.ts](src/uses/currentUser.ts) (`isLoggedIn`, `profileComplete`, `canOperate`, `typeValidationStatus`) — `user.ts` le notifica los cambios para evitar ciclo de imports; no leer localStorage directo desde componentes.

### Capa HTTP

Instancia única de axios en [src/libs/axios.ts](src/libs/axios.ts) con tres interceptores de `src/middlewares/`:
- `token.ts` — inyecta el Bearer token si existe.
- `authenticate.ts` — ante 401 **con token seteado** limpia sesión y redirige a login con `?redirect=`; un 401 anónimo se rechaza en silencio (esperable en app pública). 403 → toast.
- `validationManager.ts` — manejo de errores de validación 422.

### Estado (Vuex, no Pinia)

Vuex es el store real (Pinia está instalada pero no es el patrón dominante). Los módulos en `src/store/modules/` funcionan como **repositorios de API sin estado**: acciones namespaced que llaman axios y devuelven la promesa (ver [src/store/modules/resources/course/courses.ts](src/store/modules/resources/course/courses.ts) como ejemplo canónico). Los componentes hacen `store.dispatch('courses/fetchAll', filters)` y manejan la respuesta localmente. `ui/` tiene el toastr: `store.dispatch("ui/toastr/create", "mensaje")`.

### Design system

Los tokens viven en [src/theme/variables.css](src/theme/variables.css) (`--app-spacing-*`, `--app-radius-*`, `--app-shadow-*`, `--app-text-*`, `--app-ease`, `--app-tap-target`) y las reglas globales en [src/theme/global.css](src/theme/global.css). Convenciones a respetar:

- **Padding de página**: lo pone el layout (`.page-body`, 16px + safe-area). Una vista NO debe agregar su propio margin/padding horizontal o quedan gutters de 32px.
- **Cards tappables**: el `@click`/`router-link` va en la raíz de la card, más `role="button"`/`tabindex="0"` y la clase `is-tappable` (que aporta cursor, hover y el efecto de apretado). Los botones internos llevan `@click.stop`. El feedback de "apretado" está scopeado a esas cards a propósito: una card decorativa que se hunde al tocarla miente.
- **Touch targets**: mínimo `var(--app-tap-target)` (44px) en cualquier cosa tappable.
- **Alturas de imagen**: `aspect-ratio`, nunca píxeles fijos con media queries por breakpoint.
- Hay `prefers-reduced-motion` global y estilos de `:focus-visible`: al agregar animaciones nuevas, respetalos.

Componentes compartidos: `src/components/EmptyState.vue` (estado vacío, ya es el default de `InfinitePagination`) y `src/components/SuccessState.vue` (pantalla de éxito con animación SVG/CSS — sin Lottie a propósito, para no sumar runtime ni assets).

### Vistas y componentes compartidos

- Cada feature vive en `src/views/<feature>/` (courses, activities=talleres, jobs, feeds, benefits, classifieds=avisos, bibliography, inscriptions, profile, entertainment=quizzes...). Los nombres de ruta usan el patrón `feature.index` / `feature.show`.
- Layouts globales registrados en `main.ts`: `<graduados-app>` (con header/menú) y `<graduados-blank>` — se usan como wrapper raíz de cada vista.
- `src/views/app/components/pagination/InfinitePagination.vue` es el patrón estándar de listados: recibe la acción del store y los filtros, y expone los items por slot.

### Notificaciones push

Firebase Cloud Messaging con `@capacitor-firebase/messaging`. Quién recibe y cuándo lo decide la API (panel `/admin`, contrato en `docs/push.md` de api-graduados); la app solo registra el teléfono con `POST devices {token, platform}` y reacciona a lo que llega. Todo vive en [src/uses/pushNotifications.ts](src/uses/pushNotifications.ts), que se enciende con `setupPush()` desde `App.vue`:

- **Un solo punto mira la sesión**: un `watch` sobre `useCurrentUser()` registra al entrar o arrancar con sesión, e invalida el token al salir o ante un 401. No agregar llamadas en el login ni en el logout.
- **El plugin puede no estar**: este JS también llega por OTA a shells viejos, así que nada del plugin se usa sin pasar por `isPushAvailable()`. El push recién funciona desde el release de tienda que lo incluya.
- **El permiso se pide una sola vez** (solo en estado `prompt`) y ningún error de push interrumpe el login, el logout ni el arranque.
- **A dónde lleva una notificación** lo resuelve [src/utils/notificationRoute.ts](src/utils/notificationRoute.ts), compartido entre la campanita y el toque en el push. Los destinos nuevos se agregan ahí.

⚠️ **Sin los archivos de Firebase el build sale bien pero sin push, en silencio**: `android/app/google-services.json` y `ios/App/App/GoogleService-Info.plist` tienen que estar commiteados. Requisitos de Firebase, Apple y CI en [docs/releases-y-actualizaciones.md](docs/releases-y-actualizaciones.md#notificaciones-push-requisitos-del-build).

### Actualizaciones OTA y force update

OTA self-hosted con `@capgo/capacitor-updater` en modo manual: al montar la app llama `notifyAppReady()` (rollback automático si un bundle crashea antes) y después chequea el manifiesto `public/ota/latest.json` servido por Pages; los zips van en GitHub Releases (tag `bundle-x.y.z`) o en `public/ota/`. El chequeo automático usa `next()` (aplica en el próximo arranque en frío, sin interrumpir) y después avisa "Versión X disponible" por dos vías que hoy conviven a propósito, en evaluación (`pendingOtaUpdate` observado en `App.vue`): un toast accionable (universal, con o sin sesión) y una notificación local en la campanita (`setLocalNotification` de `src/uses/notifications.ts`; persistente, pero solo con sesión). Tocarlas y el botón "Buscar actualizaciones" del menú (`applyOtaUpdateNow()`) aplican con `set()` al instante — necesario sobre todo en iOS, donde no hay forzar cierre a mano. Si no hay OTA, ese botón además ofrece ir a la tienda cuando `latest_version` de `GET app/config` supera la versión nativa instalada (`checkStoreUpdate()` de `src/uses/appUpdate.ts`). Los cambios de JS se distribuyen SIEMPRE por OTA (bump de `package.json` + `npm run ota:build` + manifiesto), sin tocar la API ni las tiendas. **Versionado**: OTA y tienda comparten una única línea de números siempre creciente y sin repetir (tienda 1.3.5 → OTA 1.3.6 → tienda 1.3.7), porque `evaluateManifest()` compara la versión del manifiesto contra la del bundle embebido (`VITE_APP_VERSION` = `package.json`) — un release de tienda que no supera al último OTA hace que la app se baje el bundle viejo y pise el JS nuevo. **Releases de tienda en Android**: el workflow `build-aab.yml` compila y **sube el AAB solo a Play**, con la pista `internal` por defecto; a producción se llega **promoviendo** desde la consola, nunca subiendo directo, porque Play cuenta las pistas de prueba para el requisito de nivel de API objetivo y una pista congelada en un bundle viejo marca la app como incumplidora aunque producción esté al día (pasó en agosto de 2026). El paso a paso de lo que hace el humano está en [docs/releases-y-actualizaciones.md](docs/releases-y-actualizaciones.md#android-del-workflow-a-producción-lo-que-hace-el-humano). Force update: palanca de EMERGENCIA — la app compara su versión **nativa** (no la del bundle) contra `min_version` de `GET /api/app/config` (y ante un 426 de la API) → alert bloqueante hacia la tienda; se opera subiendo `APP_MIN_VERSION` en el `.env` del server de la API y solo sirve para forzar instalaciones de tienda. **Regla de oro**: `npm run build:native` (base `/`) para Capacitor/OTA, `npm run build` (base `/APP-GRADUADOS/`) solo para Pages — nunca sincronizar un build web a Capacitor, y jamás empaquetar un bundle OTA con el `.env` local apuntando a localhost (`make-bundle.js` lo valida escaneando los `.js` de `dist/`). Detalle completo en [docs/releases-y-actualizaciones.md](docs/releases-y-actualizaciones.md).

## Documentación de contexto

- `docs/` — notas de integración con el backend (registro, tipo de usuario, notas).
- `docs/releases-y-actualizaciones.md` — proceso de releases: tienda vs OTA vs backend, versionado, force update.
- `CHANGELOG.md` — historial de versiones.
- Los archivos `REPORTE_*.md` y `BACKEND-PROMPT-*.md` en la raíz son documentos de trabajo puntuales, no documentación permanente.

## Mantenimiento de este archivo

Si un cambio altera algo descrito acá (modelo de auth, patrón de store, comandos, pendientes), actualizá la sección correspondiente en el mismo commit. Cuando el pendiente del backend (endpoints públicos) se resuelva, eliminá esa advertencia.
