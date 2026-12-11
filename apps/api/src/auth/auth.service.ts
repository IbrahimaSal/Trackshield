import { randomUUID } from 'node:crypto'
import { Injectable } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import * as bcryptjs from 'bcryptjs'
import { PrismaService } from '../prisma.service.js'

interface LoginResult {
  access_token: string
}

interface ValidatedUser {
  id: string
}

// Empreinte d'un mot de passe que personne ne connaît : un e-mail inconnu prend ainsi
// le même temps de réponse qu'un mauvais mot de passe
const UNKNOWN_USER_HASH = bcryptjs.hashSync(randomUUID(), 10)

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async validateUser(userId: string): Promise<ValidatedUser | null> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } })
    if (!user) return null
    return { id: user.id }
  }

  async validateCredentials(email: string, password: string): Promise<ValidatedUser | null> {
    const user = await this.prisma.user.findUnique({ where: { email } })
    const matches = await bcryptjs.compare(password, user?.passwordHash ?? UNKNOWN_USER_HASH)
    return user && matches ? { id: user.id } : null
  }

  login(userId: string): LoginResult {
    return {
      access_token: this.jwtService.sign({ sub: userId }),
    }
  }
}
