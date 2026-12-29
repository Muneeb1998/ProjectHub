import { PrismaClient } from '@prisma/client';
import { createDatabaseAdapter } from '../src/prisma/connection.mjs';

const permissions = [
  { key: 'settings.company.view', category: 'settings.company' },
  { key: 'settings.company.update', category: 'settings.company' },
  { key: 'settings.invitations.view', category: 'settings.invitations' },
  { key: 'settings.invitations.create', category: 'settings.invitations' },
  { key: 'settings.invitations.resend', category: 'settings.invitations' },
  { key: 'settings.invitations.revoke', category: 'settings.invitations' },
  { key: 'settings.roles.view', category: 'settings.roles' },
  { key: 'settings.members.view', category: 'settings.members' },
  { key: 'settings.members.remove', category: 'settings.members' },
  { key: 'settings.members.change_role', category: 'settings.members' },
];

const prisma = new PrismaClient({ adapter: createDatabaseAdapter() });

try {
  for (const permission of permissions) {
    await prisma.permission.upsert({
      where: { key: permission.key },
      create: permission,
      update: { category: permission.category },
    });
  }

  process.stdout.write(`Seeded ${permissions.length} permission catalog entries.\n`);
} catch {
  process.stderr.write('Permission catalog seeding failed.\n');
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
