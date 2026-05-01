import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { KnexModule } from 'nestjs-knex';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [
    HttpModule,
    ConfigModule.forRoot(),
    ScheduleModule.forRoot(),
    KnexModule.forRoot(
      {
        config: {
          client: process.env.client,
          connection: {
            host: process.env.host,
            user: process.env.user,
            password: process.env.password,
            database: process.env.database,
          },
          pool: {
            min: 0,
            max: 100,
            afterCreate: (conn: any, done: any) => {
              conn.query('SET NAMES utf8', (err: any) => {
                done(err, conn);
              });
            },
          },
        },
      },
      'hosxp',
    ),

        KnexModule.forRoot(
      {
        config: {
          client: process.env.client,
          connection: {
            host: process.env.host_hygge,
            user: process.env.user_hygge,
            password: process.env.password_hygge,
            database: process.env.database_hygge,
          },
          pool: {
            min: 0,
            max: 100,
            afterCreate: (conn: any, done: any) => {
              conn.query('SET NAMES utf8', (err: any) => {
                done(err, conn);
              });
            },
          },
        },
      },
      'hygge',
    ),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
