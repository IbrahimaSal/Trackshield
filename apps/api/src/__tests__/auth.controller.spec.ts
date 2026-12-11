import { ConflictException, INestApplication, ValidationPipe } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { Test } from '@nestjs/testing'
import { ThrottlerModule } from '@nestjs/throttler'
import * as bcryptjs from 'bcryptjs'
import request from 'supertest'
import { AuthController } from '../auth/auth.controller.js'
import { AuthService } from '../auth/auth.service.js'
import { AUTH_RATE_LIMIT } from '../auth/auth-rate-limit.js'
import { PrismaService } from '../prisma.service.js'
import { UsersService } from '../users/users.service.js'

const PASSWORD = 'mot-de-passe-de-test'
const USER = {
  id: 'user-123',
  email: 'alice@example.com',
  passwordHash: bcryptjs.hashSync(PASSWORD, 4),
  createdAt: new Date('2024-01-01'),
}

describe('AuthController (Supertest)', () => {
  let app: INestApplication
  const jwt = new JwtService({ secret: 'secret-de-test' })
  const createUser = vi.fn()
  const findUnique = vi.fn(async ({ where }: { where: { email: string } }) =>
    where.email === USER.email ? USER : null)

  beforeEach(async () => {
    createUser.mockReset()
    const moduleRef = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([AUTH_RATE_LIMIT])],
      controllers: [AuthController],
      providers: [
        AuthService,
        { provide: JwtService, useValue: jwt },
        { provide: PrismaService, useValue: { user: { findUnique } } },
        { provide: UsersService, useValue: { createUser } },
      ],
    }).compile()
    app = moduleRef.createNestApplication()
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }))
    await app.init()
  })

  afterEach(async () => {
    await app.close()
  })

  describe('POST /auth/register', () => {
    it('crée le compte sans jamais renvoyer le mot de passe ni son empreinte', async () => {
      createUser.mockResolvedValue(USER)

      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: USER.email, password: PASSWORD })

      expect(response.status).toBe(201)
      expect(response.body).toEqual({ id: USER.id, email: USER.email, createdAt: USER.createdAt.toISOString() })
      expect(createUser).toHaveBeenCalledWith(USER.email, PASSWORD)
    })

    it('répond 409 si l’e-mail est déjà pris', async () => {
      createUser.mockRejectedValue(new ConflictException('Email already in use'))

      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: USER.email, password: PASSWORD })

      expect(response.status).toBe(409)
    })

    it.each([
      [{ email: 'pas-un-email', password: PASSWORD }],
      [{ email: USER.email, password: 'court' }],
      [{}],
    ])('répond 400 pour %j', async (body) => {
      const response = await request(app.getHttpServer()).post('/auth/register').send(body)

      expect(response.status).toBe(400)
      expect(createUser).not.toHaveBeenCalled()
    })
  })

  describe('POST /auth/login', () => {
    it('retourne un jeton au nom du compte', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: USER.email, password: PASSWORD })

      expect(response.status).toBe(200)
      expect(jwt.verify(response.body.access_token as string)).toMatchObject({ sub: USER.id })
    })

    it.each([
      ['un mauvais mot de passe', { email: USER.email, password: 'un-autre-mot-de-passe' }],
      ['un e-mail inconnu', { email: 'inconnu@example.com', password: PASSWORD }],
    ])('répond 401, avec le même message, pour %s', async (_cas, body) => {
      const response = await request(app.getHttpServer()).post('/auth/login').send(body)

      expect(response.status).toBe(401)
      expect(response.body.message).toBe('E-mail ou mot de passe incorrect')
    })

    it('bloque les essais de mot de passe à la chaîne', async () => {
      const attempt = () => request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: USER.email, password: 'un-autre-mot-de-passe' })

      for (let i = 0; i < AUTH_RATE_LIMIT.limit; i++) expect((await attempt()).status).toBe(401)

      expect((await attempt()).status).toBe(429)
    })

    it('répond 400 sans mot de passe', async () => {
      const response = await request(app.getHttpServer()).post('/auth/login').send({ email: USER.email })

      expect(response.status).toBe(400)
    })
  })
})
