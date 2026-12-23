import { vi } from 'vitest'

const m = vi.hoisted(() => ({
  native: true,
  available: true,
  listeners: {} as Record<string, (event: any) => void>,
  plugin: {
    addListener: vi.fn(),
    checkPermissions: vi.fn(),
    requestPermissions: vi.fn(),
    getToken: vi.fn(),
    deleteToken: vi.fn(),
  },
  post: vi.fn(),
  push: vi.fn(),
  fetchAll: vi.fn(),
}))

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => m.native,
    isPluginAvailable: () => m.available,
    getPlatform: () => 'android',
  },
}))
vi.mock('@capacitor-firebase/messaging', () => ({ FirebaseMessaging: m.plugin }))
vi.mock('@/libs/axios', () => ({ default: { post: m.post } }))
vi.mock('@/router', () => ({ default: { push: m.push } }))
vi.mock('@/store', () => ({ default: {} }))
vi.mock('@/uses/notifications', () => ({ useNotifications: () => ({ fetchAll: m.fetchAll }) }))

const flush = () => new Promise((resolve) => setTimeout(resolve))

function deferred<T = any>() {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((a, b) => {
    resolve = a
    reject = b
  })
  return { promise, resolve, reject }
}

let User: any

/** Módulo nuevo por test: el estado (generación, token) es de módulo. */
async function boot(session = false) {
  vi.resetModules()
  localStorage.clear()
  User = (await import('@/utils/user')).default
  if (session) login(1)
  const push = await import('@/uses/pushNotifications')
  push.setupPush()
  await flush()
  return push
}

const login = (id: number) => User.set({ accessToken: `t${id}`, user: { id } })

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  m.native = true
  m.available = true
  m.listeners = {}
  m.plugin.addListener.mockImplementation(async (name, fn) => {
    m.listeners[name] = fn
  })
  m.plugin.checkPermissions.mockResolvedValue({ receive: 'granted' })
  m.plugin.requestPermissions.mockResolvedValue({ receive: 'granted' })
  m.plugin.getToken.mockResolvedValue({ token: 'tok' })
  m.plugin.deleteToken.mockResolvedValue(undefined)
  m.post.mockResolvedValue({})
  m.push.mockResolvedValue(undefined)
})

describe('sin plugin', () => {
  it.each([
    ['web', false, true],
    ['shell viejo con el JS nuevo por OTA', true, false],
  ])('%s: no toca nada', async (_, native, available) => {
    m.native = native
    m.available = available
    await boot(true)
    User.refresh()
    await flush()

    Object.values(m.plugin).forEach((fn) => expect(fn).not.toHaveBeenCalled())
    expect(m.post).not.toHaveBeenCalled()
  })
})

describe('registro', () => {
  it('anónimo: ni token ni permiso; al iniciar sesión se registra', async () => {
    await boot()
    expect(m.plugin.getToken).not.toHaveBeenCalled()
    expect(m.plugin.deleteToken).not.toHaveBeenCalled()

    login(1)
    await flush()
    expect(m.post).toHaveBeenCalledTimes(1)
    expect(m.post.mock.calls[0].slice(0, 2)).toEqual(['devices', { token: 'tok', platform: 'android' }])
  })

  it('arranque con sesión: se registra; refrescar el perfil no repite', async () => {
    await boot(true)
    User.set({ id: 1, name: 'Ada' })
    await flush()
    expect(m.post).toHaveBeenCalledTimes(1)
  })

  it('pregunta el permiso una sola vez y respeta el rechazo', async () => {
    m.plugin.checkPermissions.mockResolvedValue({ receive: 'prompt' })
    m.plugin.requestPermissions.mockResolvedValue({ receive: 'denied' })
    await boot(true)
    expect(m.plugin.requestPermissions).toHaveBeenCalledTimes(1)
    expect(m.post).not.toHaveBeenCalled()

    m.plugin.checkPermissions.mockResolvedValue({ receive: 'prompt-with-rationale' })
    await boot(true)
    expect(m.plugin.requestPermissions).toHaveBeenCalledTimes(1)
  })

  it('Firebase sin configurar: no pide permiso ni rompe', async () => {
    m.plugin.getToken.mockRejectedValue(new Error('Default FirebaseApp is not initialized'))
    await boot(true)
    expect(m.plugin.checkPermissions).not.toHaveBeenCalled()
    expect(m.post).not.toHaveBeenCalled()
  })

  it('token renovado: se registra el nuevo; el eco del actual se ignora', async () => {
    await boot(true)
    m.listeners.tokenReceived({ token: 'tok' })
    await flush()
    expect(m.post).toHaveBeenCalledTimes(1)

    m.plugin.getToken.mockResolvedValue({ token: 'nuevo' })
    m.listeners.tokenReceived({ token: 'nuevo' })
    await flush()
    expect(m.post).toHaveBeenCalledTimes(2)
    expect(m.post.mock.calls[1][1].token).toBe('nuevo')
  })

  it('iOS: si APNs no había contestado, reintenta cuando llega', async () => {
    m.plugin.getToken.mockRejectedValueOnce(new Error('No APNS token specified'))
    await boot(true)
    expect(m.post).not.toHaveBeenCalled()
    m.listeners.apnsTokenReceived({ token: 'apns' })
    await flush()
    expect(m.post).toHaveBeenCalledTimes(1)
  })
})

describe('fin de sesión', () => {
  it('invalida el token local', async () => {
    await boot(true)
    User.refresh() // lo que hacen el logout y el 401
    await flush()
    expect(m.plugin.deleteToken).toHaveBeenCalledTimes(1)

    // iOS puede emitir un token nuevo después de borrar: sin sesión no se manda.
    m.listeners.tokenReceived({ token: 'otro' })
    await flush()
    expect(m.post).toHaveBeenCalledTimes(1)
  })

  it('si no se pudo borrar, no rompe y reintenta en el próximo arranque', async () => {
    m.plugin.deleteToken.mockRejectedValueOnce(new Error('sin red'))
    const push = await boot(true)
    User.refresh()
    await flush()
    await push.releasePush()
    expect(m.plugin.deleteToken).toHaveBeenCalledTimes(2)

    // Ya borrado: no se vuelve a llamar
    await push.releasePush()
    expect(m.plugin.deleteToken).toHaveBeenCalledTimes(2)
  })

  it.each(['getToken', 'checkPermissions'] as const)(
    'cerrar sesión durante %s: no llega a registrarse',
    async (step) => {
      const wait = deferred()
      m.plugin[step].mockReturnValueOnce(wait.promise)
      await boot(true)
      User.refresh()
      wait.resolve({ token: 'tok', receive: 'granted' })
      await flush()
      expect(m.post).not.toHaveBeenCalled()
    }
  )

  it('cerrar sesión con el POST en curso: lo aborta y borra el token', async () => {
    m.post.mockReturnValueOnce(deferred().promise)
    await boot(true)
    const { signal } = m.post.mock.calls[0][2]
    expect(signal.aborted).toBe(false)
    User.refresh()
    expect(signal.aborted).toBe(true)
    await flush()
    expect(m.plugin.deleteToken).toHaveBeenCalledTimes(1)
  })

  it('entrar con otra cuenta espera a que termine el borrado', async () => {
    const wait = deferred<void>()
    m.plugin.deleteToken.mockReturnValueOnce(wait.promise)
    await boot(true)
    User.refresh()
    login(2)
    await flush()
    expect(m.plugin.getToken).toHaveBeenCalledTimes(1)

    wait.resolve()
    await flush()
    expect(m.plugin.getToken).toHaveBeenCalledTimes(2)
    expect(m.post).toHaveBeenCalledTimes(2)
    // El borrado terminó antes del registro nuevo: la marca queda puesta
    expect(Object.keys(localStorage).some((k) => k.endsWith('_PUSH_TOKEN'))).toBe(true)
  })
})

describe('recepción', () => {
  it('con la app abierta refresca la campanita', async () => {
    await boot(true)
    m.listeners.notificationReceived({})
    expect(m.fetchAll).toHaveBeenCalledTimes(1)
  })

  it.each([
    [{ link: '/talleres' }, '/talleres'],
    [{ link: 'home' }, '/'],
    [undefined, '/'],
  ])('tocarla con data %o abre %s', async (data, route) => {
    await boot(true)
    m.listeners.notificationActionPerformed({ actionId: 'tap', notification: { data } })
    expect(m.push).toHaveBeenCalledWith(route)
  })
})
