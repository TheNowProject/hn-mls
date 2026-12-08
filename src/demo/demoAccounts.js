// @ts-check

// Client-side demo sign-in only. These credentials ship in the browser bundle and are not
// production authentication: they only decide which V5 role projection the visitor opens.

export const AUTH_SESSION_STORAGE_KEY = 'vmls:demo-auth-session:2026-12:v1'

/**
 * @typedef {{ username: string, email: string, password: string, displayName: string, roleId: string, memberCode: string }} DemoAccount
 */

/** @type {readonly Readonly<DemoAccount>[]} */
export const DEMO_ACCOUNTS = Object.freeze([
  { username: 'moigioi', email: 'moigioi@vmls.demo', password: 'MoiGioi@2026', displayName: 'Phạm Quang Minh', roleId: 'agent', memberCode: 'HV-MG-0208' },
  { username: 'sanmoigioi', email: 'san@vmls.demo', password: 'SanMoiGioi@2026', displayName: 'Đỗ Thu Hà', roleId: 'brokerage', memberCode: 'HV-SAN-0012' },
  { username: 'nguoiban', email: 'nguoiban@vmls.demo', password: 'NguoiBan@2026', displayName: 'Trần Văn An', roleId: 'seller', memberCode: 'TK-NB-0312' },
  { username: 'nguoimua', email: 'nguoimua@vmls.demo', password: 'NguoiMua@2026', displayName: 'Nguyễn Hoàng Mai', roleId: 'buyer', memberCode: 'TK-NM-0419' },
  { username: 'vanhanh', email: 'vanhanh@vmls.demo', password: 'VanHanh@2026', displayName: 'Vũ Minh Châu', roleId: 'vmls', memberCode: 'VH-HNRE-0001' },
].map((account) => Object.freeze(account)))

/** @param {string | null | undefined} username */
export function findDemoAccount(username) {
  return DEMO_ACCOUNTS.find((account) => account.username === username) ?? null
}

/**
 * @param {string} identifier Username or email, case-insensitive.
 * @param {string} password
 */
export function authenticateDemoAccount(identifier, password) {
  const key = String(identifier ?? '').trim().toLowerCase()
  if (!key || typeof password !== 'string') return null
  const account = DEMO_ACCOUNTS.find(({ username, email }) => username === key || email === key)
  return account && account.password === password ? account : null
}

/** @param {DemoAccount} account */
export function serializeAuthSession(account) {
  return JSON.stringify({ version: 1, username: account.username })
}

/**
 * Returns the signed-in account, or null for a missing, malformed, or unknown session.
 * @param {string | null} serialized
 */
export function restoreAuthSession(serialized) {
  if (typeof serialized !== 'string' || !serialized) return null
  try {
    const value = JSON.parse(serialized)
    return value?.version === 1 ? findDemoAccount(value.username) : null
  } catch {
    return null
  }
}
