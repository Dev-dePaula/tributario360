import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';

const prisma = new PrismaClient();

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword || adminPassword.length < 12) {
    throw new Error('Defina SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD (mínimo de 12 caracteres) antes de executar o seed.');
  }

  const now = new Date();
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  let tenant = await prisma.tenant.findUnique({ where: { slug: 'tributario360-admin' } });

  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        id: randomUUID(),
        name: 'Tributário360 Administração',
        slug: 'tributario360-admin',
        status: 'ACTIVE',
        createdAt: now,
        updatedAt: now,
      },
    });
    console.log('Tenant administrativo criado.');
  } else {
    tenant = await prisma.tenant.update({
      where: { id: tenant.id },
      data: { name: 'Tributário360 Administração', status: 'ACTIVE', updatedAt: now },
    });
    console.log('Tenant administrativo atualizado.');
  }

  const existingUser = await prisma.user.findUnique({ where: { email: adminEmail } });

  if (!existingUser) {
    await prisma.user.create({
      data: {
        id: randomUUID(),
        tenantId: tenant.id,
        name: 'Administrador Tributário',
        email: adminEmail,
        passwordHash,
        role: 'SUPER_ADMIN',
        status: 'ACTIVE',
        createdAt: now,
        updatedAt: now,
      },
    });
    console.log(`Usuário SUPER_ADMIN criado para ${adminEmail}.`);
  } else {
    await prisma.user.update({
      where: { id: existingUser.id },
      data: {
        tenantId: tenant.id,
        name: 'Administrador Tributário',
        passwordHash,
        role: 'SUPER_ADMIN',
        status: 'ACTIVE',
        updatedAt: now,
      },
    });
    console.log(`Usuário SUPER_ADMIN atualizado para ${adminEmail}.`);
  }
}

main()
  .catch((error) => {
    console.error('Erro ao executar seed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
