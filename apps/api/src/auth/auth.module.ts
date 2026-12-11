import { Module } from '@nestjs/common'
import { JwtModule } from '@nestjs/jwt'
import { PassportModule } from '@nestjs/passport'
import { ThrottlerModule } from '@nestjs/throttler'
import { PrismaService } from '../prisma.service.js'
import { UsersModule } from '../users/users.module.js'
import { AUTH_RATE_LIMIT } from './auth-rate-limit.js'
import { AuthController } from './auth.controller.js'
import { AuthService } from './auth.service.js'
import { jwtSecret } from './jwt-secret.js'
import { JwtStrategy } from './jwt.strategy.js'
import { JwtAuthGuard } from './jwt-auth.guard.js'

@Module({
  imports: [
    PassportModule,
    ThrottlerModule.forRoot([AUTH_RATE_LIMIT]),
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: jwtSecret(),
        signOptions: {
          expiresIn: process.env['JWT_EXPIRES_IN'] ?? '7d',
        },
      }),
    }),
    UsersModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, JwtAuthGuard, PrismaService],
  exports: [AuthService, JwtAuthGuard],
})
export class AuthModule {}
