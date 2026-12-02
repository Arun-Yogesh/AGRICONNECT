import { prisma } from "../src/lib/prisma";
import { seedDatabaseIfEmpty } from "../src/lib/seed-data";

async function main() {
  await seedDatabaseIfEmpty();
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
