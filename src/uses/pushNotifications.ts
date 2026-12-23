/**
 * Notificaciones push (Firebase Cloud Messaging). La API decide y manda; acá se
 * registra el teléfono (`POST devices`) y se reacciona a lo que llega.
 *
 * Tres reglas que sostienen el diseño:
 *
 * - **El plugin puede no estar.** Este código también viaja por OTA a shells
 *   viejos que no lo tienen, así que nada se ejecuta sin `isPushAvailable()`.
 * - **Es accesorio.** Ningún error (sin permiso, sin red, Firebase sin configurar)
 *   puede frenar el login, el logout ni el arranque.
 * - **Sin sesión no hay push.** El servidor borra los tokens al cerrar sesión; acá
 *   además se invalida el token local, que cubre la sesión vencida (401) y un
 *   registro que haya llegado al servidor después del logout.
 */
import { Capacitor } from '@capacitor/core'
import { FirebaseMessaging } from '@capacitor-firebase/messaging'
import { watch } from 'vue'
import axios from '@/libs/axios'
import router from '@/router'
import store from '@/store'
import { useCurrentUser } from '@/uses/currentUser'
import { useNotifications } from '@/uses/notifications'
import ApiToken from '@/utils/apitoken'
import { notificationRoute } from '@/utils/notificationRoute'

/** Marca que hay un token emitido: si no se pudo borrar, se reintenta al arrancar. */
const STORAGE_KEY = import.meta.env.VITE_APPLICATION_NAME.toUpperCase() + '_PUSH_TOKEN'

/** Tope de espera por un borrado que no termina (sin red, por ejemplo). */
const RELEASE_TIMEOUT_MS = 10000

// Cada registro o baja sube la generación; un registro que al volver de un await
// ya no es el vigente se descarta.
let generation = 0
let request: AbortController | null = null
let releasing: Promise<void> = Promise.resolve()
let permission: Promise<boolean> | null = null
let lastToken: string | null = null

export function isPushAvailable(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('FirebaseMessaging')
}

function warn(action: string, error: unknown) {
  console.warn(`[push] ${action}:`, error)
}

/**
 * Pide permiso solo si nunca se preguntó. Android devuelve
 * `prompt-with-rationale` después de un "no": insistir en cada arranque molesta y
 * al segundo rechazo el sistema lo bloquea para siempre.
 */
function ensurePermission(): Promise<boolean> {
  if (!permission) {
    permission = FirebaseMessaging.checkPermissions()
      .then(({ receive }) =>
        receive === 'prompt' ? FirebaseMessaging.requestPermissions() : { receive }
      )
      .then(({ receive }) => receive === 'granted')
      .finally(() => {
        permission = null
      })
  }
  return permission
}

/** Registra este teléfono para la cuenta con sesión. Es seguro repetirlo. */
export async function registerPush(): Promise<void> {
  if (!isPushAvailable() || !ApiToken.isSet()) return

  const current = ++generation
  const isStale = () => current !== generation

  try {
    // Si se acaba de cerrar otra sesión, getToken() podría devolver el token que
    // se está borrando.
    await Promise.race([
      releasing,
      new Promise((resolve) => setTimeout(resolve, RELEASE_TIMEOUT_MS)),
    ])
    if (isStale()) return

    // El token va antes que el permiso: si Firebase no está configurado en este
    // build falla acá, y no se le pide permiso a la persona para nada.
    const { token } = await FirebaseMessaging.getToken()
    if (isStale() || !token) return
    lastToken = token
    localStorage.setItem(STORAGE_KEY, '1')

    if (!(await ensurePermission()) || isStale()) return

    request = new AbortController()
    await axios.post(
      'devices',
      { token, platform: Capacitor.getPlatform() },
      { signal: request.signal }
    )
  } catch (error) {
    if (!isStale()) warn('no se pudo registrar el dispositivo', error)
  }
}

/** Da de baja este teléfono. No rechaza nunca y no hace falta esperarla. */
export function releasePush(): Promise<void> {
  // Primero lo sincrónico: un registro en curso queda sin efecto ya mismo.
  generation++
  request?.abort()
  request = null
  lastToken = null

  if (!isPushAvailable() || !localStorage.getItem(STORAGE_KEY)) return releasing

  releasing = releasing
    .then(() => FirebaseMessaging.deleteToken())
    .then(() => localStorage.removeItem(STORAGE_KEY))
    .catch((error) => warn('no se pudo invalidar el token', error))

  return releasing
}

function refreshBell() {
  if (ApiToken.isSet()) useNotifications(store).fetchAll()
}

/**
 * Se llama una vez, al montar la app. El plugin retiene los eventos hasta que hay
 * un listener: así llega también el toque que abrió la app estando cerrada.
 */
export function setupPush(): void {
  if (!isPushAvailable()) return

  const listeners = [
    FirebaseMessaging.addListener('notificationActionPerformed', ({ notification }) => {
      const data = notification?.data as { link?: string } | undefined
      router
        .push(notificationRoute({ link: data?.link }))
        .catch((error) => warn('no se pudo abrir la notificación', error))
      refreshBell()
    }),

    // Con la app abierta: la campanita suma la novedad sin tener que recargar.
    FirebaseMessaging.addListener('notificationReceived', refreshBell),

    // FCM renovó el token. getToken() también dispara este evento con el que
    // acaba de entregar: ese ya se está registrando.
    FirebaseMessaging.addListener('tokenReceived', ({ token }) => {
      if (token !== lastToken) registerPush()
    }),

    // iOS: en un arranque en frío getToken() falla si APNs todavía no contestó.
    FirebaseMessaging.addListener('apnsTokenReceived', () => {
      if (!lastToken) registerPush()
    }),
  ]
  listeners.forEach((listener) => listener.catch((error) => warn('listener', error)))

  // Único punto que mira la sesión: cubre login, arranque con sesión, logout y el
  // 401 del middleware, que terminan todos en `currentUser`. Sincrónico para
  // cortar un registro en curso en el mismo momento en que se cierra la sesión.
  const { user } = useCurrentUser()
  watch(
    () => user.value?.id ?? null,
    (id) => {
      if (id) registerPush()
      else releasePush()
    },
    { immediate: true, flush: 'sync' }
  )
}
