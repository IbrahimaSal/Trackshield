import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { AuthModule } from './auth/auth.module.js'
import { EventsModule } from './events/events.module.js'
import { SyncModule } from './sync/sync.module.js'
import { UsersModule } from './users/users.module.js'

@Module({
  imports: [
    // Charge .env.local (dev) ou .env depuis la racine du monorepo (process.cwd() = apps/api/)
    ConfigModule.forRoot({
      envFilePath: ['../../.env.local', '../../.env'],
      isGlobal: true,
    }),
    AuthModule,
    UsersModule,
    EventsModule,
    SyncModule,
  ],
})
export class AppModule {}
