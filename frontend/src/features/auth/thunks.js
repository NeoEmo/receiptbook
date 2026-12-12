import { authApi } from '../../api/authApi'
import { baseApi } from '../../api/baseApi'
import { endSession, markAnonymous, setNotice, setSession, setToken } from './authSlice'
import { markSessionReady, refreshAccessToken } from './session'

async function loadCurrentUser(dispatch) {
  const request = dispatch(authApi.endpoints.getMe.initiate(undefined, { forceRefetch: true }))

  try {
    return await request.unwrap()
  } finally {
    request.unsubscribe()
  }
}

async function restoreSession(dispatch) {
  const token = await refreshAccessToken()
  // отпускаем запросы страницы сразу после refresh: токен уже есть,
  // а профиль догрузим следом (иначе getMe сам себя заждётся)
  markSessionReady()

  if (!token) {
    dispatch(markAnonymous())
    return false
  }

  dispatch(setToken(token))

  try {
    const user = await loadCurrentUser(dispatch)
    dispatch(setSession({ token, user }))
    return true
  } catch {
    dispatch(endSession())
    return false
  }
}

// StrictMode запускает эффект дважды — второй вызов должен дождаться первого, а не ротировать cookie заново
let bootstrapPromise = null

/**
 * Восстанавливает сессию при старте приложения по refresh-cookie.
 * @returns {Promise<boolean>} удалось ли восстановить сессию
 */
export const bootstrapSession = () => (dispatch) => {
  if (!bootstrapPromise) {
    bootstrapPromise = restoreSession(dispatch).finally(() => {
      bootstrapPromise = null
      markSessionReady()
    })
  }

  return bootstrapPromise
}

export const loginWithCredentials = (credentials) => async (dispatch) => {
  const { token } = await dispatch(authApi.endpoints.login.initiate(credentials)).unwrap()
  dispatch(setToken(token))

  try {
    const user = await loadCurrentUser(dispatch)
    dispatch(setSession({ token, user }))
    // списки могли быть загружены гостем: приватные записи появятся только после сброса кэша
    dispatch(baseApi.util.resetApiState())
    return user
  } catch (error) {
    dispatch(endSession())
    throw error
  }
}

export const loginWithGoogle = (idToken) => async (dispatch) => {
  const { token } = await dispatch(authApi.endpoints.googleLogin.initiate(idToken)).unwrap()
  dispatch(setToken(token))

  try {
    const user = await loadCurrentUser(dispatch)
    dispatch(setSession({ token, user }))
    dispatch(baseApi.util.resetApiState())
    return user
  } catch (error) {
    dispatch(endSession())
    throw error
  }
}

export const registerAccount = (values) => async (dispatch) => {
  return dispatch(
    authApi.endpoints.register.initiate({
      fullName: values.fullName,
      email: values.email,
      password: values.password,
    }),
  ).unwrap()
}

export const logoutSession = () => async (dispatch) => {
  try {
    await dispatch(authApi.endpoints.logout.initiate()).unwrap()
  } catch {
    // cookie могла уже истечь — локальную сессию всё равно очищаем
  }

  dispatch(endSession())
  dispatch(setNotice(null))
  dispatch(baseApi.util.resetApiState())
}

export const logoutEverywhere = () => async (dispatch) => {
  let completed = true

  try {
    await dispatch(authApi.endpoints.logoutAll.initiate()).unwrap()
  } catch {
    // локальную сессию очищаем в любом случае, но честно сообщаем, если сервер не ответил
    completed = false
  }

  dispatch(endSession())
  dispatch(
    setNotice(
      completed
        ? 'Вы вышли на всех устройствах'
        : 'Вы вышли на этом устройстве, но завершить остальные сессии не удалось',
    ),
  )
  dispatch(baseApi.util.resetApiState())
  return completed
}
