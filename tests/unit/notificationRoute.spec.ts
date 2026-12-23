import { getNotificationType, notificationRoute } from '@/utils/notificationRoute'

describe('notificationRoute', () => {
  it.each([
    [{ link: 'activities.index' }, '/talleres'],
    [{ link: 'courses.index' }, '/cursos'],
    [{ link: 'news.index' }, '/noticias'],
    [{ link: 'classifieds.index' }, '/classifieds'],
    [{ link: '/taller/oratoria-7' }, '/taller/oratoria-7'],
    // El link manda sobre el tipo
    [{ link: '/perfil', type: 'news' }, '/perfil'],
    // "home" (lo que manda el backend) y los desconocidos caen al tipo
    [{ link: 'home' }, '/'],
    [{ link: 'home', type: 'course' }, '/cursos'],
    [{ link: 'https://otro.sitio' }, '/'],
    [{ type: 'workshop' }, '/talleres'],
    [{ type: 'inventado' }, '/'],
    [{}, '/'],
  ])('%o → %s', (notification, route) => {
    expect(notificationRoute(notification)).toBe(route)
  })

  it('un tipo desconocido se presenta como general', () => {
    expect(getNotificationType({ type: 'inventado' })).toBe('general')
    expect(getNotificationType(undefined)).toBe('general')
    expect(getNotificationType({ type: 'update' })).toBe('update')
  })
})
