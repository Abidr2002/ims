import { PrismaClient } from "@prisma/client";
import { runIdempotentSeed } from "./seedHistorical.js";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Database IMS...");
  await runIdempotentSeed(prisma);
  console.log("Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("Error seeding database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
