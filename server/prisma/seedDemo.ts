import { PrismaClient } from "@prisma/client";
import {
  cleanDatabase,
  seedDefaultUsers,
  seedHistoricalData
} from "./seedHistorical.js";

const prisma = new PrismaClient();

async function main() {
  console.log("==================================================");
  console.log("   IMS COMPREHENSIVE DATA SEEDER & SIMULATION     ");
  console.log("==================================================");

  await cleanDatabase(prisma);
  const users = await seedDefaultUsers(prisma);
  await seedHistoricalData(prisma, users);

  console.log("==================================================");
  console.log("   DATA SEEDER SELESAI DENGAN SUKSES!             ");
  console.log("==================================================");
}

main()
  .catch((e) => {
    console.error("Gagal menjalankan data seeder:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
