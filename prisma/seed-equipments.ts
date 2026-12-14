import 'dotenv/config';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { equipments } from '../src/equipments/equipments.data.js';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('ต้องกำหนด DATABASE_URL');

const prisma = new PrismaClient({ adapter: new PrismaMariaDb(url) });

try {
  await prisma.$transaction(
    equipments.map((item) =>
      prisma.equipment.upsert({
        where: { id: item.id },
        create: {
          id: item.id,
          name: item.name,
          type: item.type,
          status: item.status,
          pricePerDay: item.pricePerDay,
          year: item.year,
          stock: item.stock,
        },
        update: {
          name: item.name,
          type: item.type,
          status: item.status,
          pricePerDay: item.pricePerDay,
          year: item.year,
          stock: item.stock,
        },
      }),
    ),
  );
  console.log('Seed equipments สำเร็จ:', equipments.length, 'รายการ');
} finally {
  await prisma.$disconnect();
}