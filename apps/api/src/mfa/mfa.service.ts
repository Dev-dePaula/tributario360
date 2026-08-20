import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { generateSecret, generateURI, verify } from 'otplib';
import * as QRCode from 'qrcode';
import { randomBytes, randomUUID } from 'crypto';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../common/prisma/prisma.service';
import { decryptSecret, encryptSecret } from '../common/mfa-crypto.util';
import { DisableMfaDto, EnableMfaDto } from './dto/mfa.dto';

const BACKUP_CODE_COUNT = 10;

@Injectable()
export class MfaService {
  constructor(private readonly prisma: PrismaService) {}

  async setup(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Usuário não encontrado.');
    if (user.mfaEnabled) throw new BadRequestException('A autenticação em dois fatores já está ativa.');

    const secret = generateSecret();
    await this.prisma.user.update({ where: { id: userId }, data: { mfaSecret: encryptSecret(secret) } });

    const otpauthUrl = generateURI({ issuer: 'Tributário360', label: user.email, secret });
    const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl);

    return { qrCodeDataUrl };
  }

  async enable(userId: string, dto: EnableMfaDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user?.mfaSecret) throw new BadRequestException('Inicie a configuração do MFA antes de confirmar o código.');
    if (user.mfaEnabled) throw new BadRequestException('A autenticação em dois fatores já está ativa.');

    const secret = decryptSecret(user.mfaSecret);
    const result = await verify({ token: dto.code, secret });
    if (!result.valid) throw new UnauthorizedException('Código inválido.');

    const codes = Array.from({ length: BACKUP_CODE_COUNT }, () => randomBytes(5).toString('hex'));
    const hashedCodes = await Promise.all(codes.map((code) => bcrypt.hash(code, 10)));

    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: userId }, data: { mfaEnabled: true, mfaVerifiedAt: new Date() } }),
      this.prisma.mfaBackupCode.deleteMany({ where: { userId } }),
      ...hashedCodes.map((codeHash) => this.prisma.mfaBackupCode.create({ data: { id: randomUUID(), userId, codeHash } })),
    ]);

    return { backupCodes: codes };
  }

  async disable(userId: string, dto: DisableMfaDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Usuário não encontrado.');

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) throw new UnauthorizedException('Senha inválida.');

    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: userId }, data: { mfaEnabled: false, mfaSecret: null, mfaVerifiedAt: null } }),
      this.prisma.mfaBackupCode.deleteMany({ where: { userId } }),
    ]);

    return { message: 'Autenticação em dois fatores desativada.' };
  }
}
