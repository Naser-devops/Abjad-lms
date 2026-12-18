import { createSlice } from '@reduxjs/toolkit'

const roleKey = 'abjad-session-role'

export function readSessionRole() {
  try {
    const role = localStorage.getItem(roleKey)
    return ['student', 'instructor', 'admin'].includes(role) ? role : null
  } catch {
    return null
  }
}

export function rememberSessionRole(role) {
  try {
    if (role) localStorage.setItem(roleKey, role)
    else localStorage.removeItem(roleKey)
  } catch {
    // The active session still works for the current page.
  }
}

const authSlice = createSlice({
  name: 'auth',
  initialState: { status: 'checking', account: null, role: null },
  reducers: {
    signedIn(state, { payload }) {
      state.status = 'authenticated'
      state.account = payload.account
      state.role = payload.role
    },
    signedOut(state, { payload }) {
      state.status = payload || 'guest'
      state.account = null
      state.role = null
    },
    sessionCheckStarted(state) {
      state.status = 'checking'
    },
    sessionCheckFailed(state) {
      state.status = 'checkError'
    },
  },
})

export const { signedIn, signedOut, sessionCheckStarted, sessionCheckFailed } = authSlice.actions
export default authSlice.reducer
