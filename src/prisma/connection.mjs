import { PrismaMariaDb } from '@prisma/adapter-mariadb';

// Shared by the Nest service and standalone scripts such as the seeder.
export function createDatabaseAdapter() {
  return new PrismaMariaDb({
    host: process.env.DATABASE_HOST,
    port: Number(process.env.DATABASE_PORT || 3306),
    user: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
    database: process.env.DATABASE_NAME,
    connectionLimit: 5,
  });
}
