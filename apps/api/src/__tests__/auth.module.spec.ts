import { JwtService } from '@nestjs/jwt'
import { Test } from '@nestjs/testing'
import { AuthModule } from '../auth/auth.module.js'
import { AuthService } from '../auth/auth.service.js'
import { PrismaService } from '../prisma.service.js'

describe('AuthModule', () => {
  afterEach(() => { vi.unstubAllEnvs() })

  // Le fichier .env n'est chargé qu'après l'import des modules
  it('signe les jetons avec le secret présent au démarrage, pas à l’import', async () => {
    vi.stubEnv('JWT_SECRET', 'secret-charge-apres-import')
    const moduleRef = await Test.createTestingModule({ imports: [AuthModule] })
      .overrideProvider(PrismaService)
      .useValue({})
      .compile()

    const { access_token } = moduleRef.get(AuthService).login('user-123')

    expect(new JwtService().verify(access_token, { secret: 'secret-charge-apres-import' }))
      .toMatchObject({ sub: 'user-123' })
  })
})
