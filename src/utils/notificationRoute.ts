/**
 * A dónde lleva una notificación al tocarla. Lo comparten el panel de la
 * campanita y el toque de un push (src/uses/pushNotifications.ts): los dos traen
 * el mismo `link` del backend y tienen que terminar en la misma pantalla.
 */
import type { AppNotification } from '@/uses/notifications'

// "update" es local (la actualización OTA pendiente), no viene de la API.
export type NotificationType = 'news' | 'workshop' | 'classified' | 'course' | 'update' | 'general'

const TYPES: NotificationType[] = ['news', 'workshop', 'classified', 'course', 'update']

export function getNotificationType(notification?: AppNotification): NotificationType {
  const type = (notification?.type || 'general') as NotificationType
  return TYPES.includes(type) ? type : 'general'
}

const ROUTE_BY_LINK: Record<string, string> = {
  'activities.index': '/talleres',
  'courses.index': '/cursos',
  'news.index': '/noticias',
  'classifieds.index': '/classifieds',
}

const ROUTE_BY_TYPE: Record<NotificationType, string> = {
  news: '/noticias',
  workshop: '/talleres',
  classified: '/classifieds',
  course: '/cursos',
  update: '/', // no se usa: las de tipo update siempre traen `action`
  general: '/',
}

/** Nombre conocido → ruta interna ("/talleres") → sección según el tipo. */
export function notificationRoute(notification: AppNotification): string {
  const link = notification.link
  return (
    (link && ROUTE_BY_LINK[link]) ||
    (link?.startsWith('/') ? link : null) ||
    ROUTE_BY_TYPE[getNotificationType(notification)]
  )
}
