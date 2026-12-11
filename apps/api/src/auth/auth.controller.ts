import { Body, Controller, HttpCode, HttpStatus, Post, UnauthorizedException, UseGuards } from '@nestjs/common'
import { ThrottlerGuard } from '@nestjs/throttler'
import { CreateUserDto } from '../users/dto/create-user.dto.js'
import { UsersService } from '../users/users.service.js'
import { AuthService } from './auth.service.js'
import { LoginDto } from './dto/login.dto.js'

interface RegisterResponse {
  id: string
  email: string
  createdAt: Date
}

@Controller('auth')
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() dto: CreateUserDto): Promise<RegisterResponse> {
    const user = await this.usersService.createUser(dto.email, dto.password)
    return { id: user.id, email: user.email, createdAt: user.createdAt }
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto): Promise<{ access_token: string }> {
    const user = await this.authService.validateCredentials(dto.email, dto.password)
    // Même message pour un e-mail inconnu : on ne dit pas quels comptes existent
    if (!user) throw new UnauthorizedException('E-mail ou mot de passe incorrect')
    return this.authService.login(user.id)
  }
}
