import { expect } from '@playwright/test'

// Seeded demo accounts, one per V5 runtime role (see src/demo/demoAccounts.js).
export const DEMO_LOGINS = Object.freeze({
  agent: { username: 'moigioi', email: 'moigioi@vmls.demo', password: 'MoiGioi@2026', name: 'Phạm Quang Minh', roleLabel: 'Môi giới' },
  brokerage: { username: 'sanmoigioi', email: 'san@vmls.demo', password: 'SanMoiGioi@2026', name: 'Đỗ Thu Hà', roleLabel: 'Sàn môi giới' },
  seller: { username: 'nguoiban', email: 'nguoiban@vmls.demo', password: 'NguoiBan@2026', name: 'Trần Văn An', roleLabel: 'Người bán' },
  buyer: { username: 'nguoimua', email: 'nguoimua@vmls.demo', password: 'NguoiMua@2026', name: 'Nguyễn Hoàng Mai', roleLabel: 'Người mua' },
  vmls: { username: 'vanhanh', email: 'vanhanh@vmls.demo', password: 'VanHanh@2026', name: 'Vũ Minh Châu', roleLabel: 'Vận hành HNRE' },
})

export async function logoutIfSignedIn(page) {
  const logout = page.getByTestId('logout')
  if (await logout.count()) {
    await logout.first().click()
    await expect(page.getByTestId('header-login')).toBeVisible()
  }
}

// Người mua and Người bán land on their dashboard; the other roles land on the app portal (#/ung-dung).
export const DASHBOARD_ROLE_IDS = Object.freeze(['buyer', 'seller'])

/** Signs in through the login dialog and waits for the account's home page. */
export async function signIn(page, roleId, { identifier } = {}) {
  const account = DEMO_LOGINS[roleId]
  if (!page.url().startsWith('http')) await page.goto('/')
  await logoutIfSignedIn(page)
  await page.goto('/#/dang-nhap')
  await page.getByTestId('login-identifier').fill(identifier ?? account.username)
  await page.getByTestId('login-password').fill(account.password)
  await page.getByTestId('login-password').press('Enter')
  if (DASHBOARD_ROLE_IDS.includes(roleId)) {
    await expect(page).toHaveURL(/#\/tong-quan$/)
    await expect(page.getByTestId('dash-account')).toContainText(account.name)
  } else {
    await expect(page).toHaveURL(/#\/ung-dung$/)
    await expect(page.getByTestId('header-account')).toContainText(account.name)
  }
}

/**
 * Signs in, then opens the account's workspace: the property dossier when the account can see one,
 * otherwise the property list.
 */
export async function loginAs(page, roleId, options = {}) {
  await signIn(page, roleId, options)
  if (DASHBOARD_ROLE_IDS.includes(roleId)) await page.goto(`/#/vai-tro/${roleId}/bat-dong-san`)
  else await page.getByTestId('header-workspace').click()
  await expect(page).toHaveURL(new RegExp(`#/vai-tro/${roleId}/bat-dong-san$`))
  await expect(page.getByTestId('app-shell')).toBeVisible()
  await expect(page.getByTestId('workspace-account')).toContainText(DEMO_LOGINS[roleId].name)
  const propertyRow = page.locator('[data-testid^="property-row-"]').first()
  if (await propertyRow.count()) {
    await propertyRow.click()
    await expect(page).toHaveURL(new RegExp(`#/vai-tro/${roleId}/ho-so/`))
  }
}

/** Agent flow: opens the notarized-declaration popup from the published property's dossier. */
export async function openDeclaration(page) {
  await page.getByTestId('open-declaration').click()
  await expect(page.getByTestId('declaration-dialog')).toBeVisible()
}

/** Agent flow: find the property in the listings search and open its selling-rights registration. */
export async function openRepresentationRegistration(page) {
  await page.goto('/#/tin-ban')
  await page.getByTestId('register-property-NPID-HN-10421').click()
  await expect(page).toHaveURL(/#\/vai-tro\/agent\/dang-ky\/NPID-HN-10421$/)
  await expect(page.getByTestId('representation-request-form')).toBeVisible()
}
