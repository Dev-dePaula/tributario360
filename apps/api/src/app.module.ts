import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './common/prisma/prisma.module';
import { CompanyModule } from './company/company.module';
import { UserModule } from './user/user.module';
import { CatalogModule } from './catalog/catalog.module';
import { ReformModule } from './reform/reform.module';
import { MailModule } from './mail/mail.module';
import { InvitationModule } from './invitation/invitation.module';
import { MfaModule } from './mfa/mfa.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    CompanyModule,
    UserModule,
    CatalogModule,
    ReformModule,
    MailModule,
    InvitationModule,
    MfaModule,
  ],
})
export class AppModule {}
