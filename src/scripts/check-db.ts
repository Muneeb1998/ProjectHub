import 'reflect-metadata';
import { PrismaService } from '../prisma/prisma.service.js';

const prisma = new PrismaService();

try {
  await prisma.$queryRaw`SELECT 1`;
  console.log('Prisma connected to MySQL successfully.');
} catch (error: unknown) {
  console.error('Database connection failed:', error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
