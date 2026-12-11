import { randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'

const PASSWORD = 'mot-de-passe-de-test'

test('créer un compte, se connecter, puis lire son compte avec le jeton reçu', async ({ request }) => {
  const account = { email: `e2e-${randomUUID()}@example.com`, password: PASSWORD }

  const registered = await request.post('/api/auth/register', { data: account })
  expect(registered.status()).toBe(201)
  expect((await request.post('/api/auth/register', { data: account })).status()).toBe(409)

  const login = await request.post('/api/auth/login', { data: account })
  expect(login.status()).toBe(200)
  const { access_token: token } = await login.json() as { access_token: string }

  const me = await request.get('/api/users/me', { headers: { Authorization: `Bearer ${token}` } })
  expect(me.status()).toBe(200)
  expect(await me.json()).toMatchObject({ email: account.email })
})

test('un mauvais mot de passe est refusé, et la route du compte reste fermée sans jeton', async ({ request }) => {
  const email = `e2e-${randomUUID()}@example.com`
  await request.post('/api/auth/register', { data: { email, password: PASSWORD } })

  const login = await request.post('/api/auth/login', { data: { email, password: 'un-autre-mot-de-passe' } })

  expect(login.status()).toBe(401)
  expect((await request.get('/api/users/me')).status()).toBe(401)
})
