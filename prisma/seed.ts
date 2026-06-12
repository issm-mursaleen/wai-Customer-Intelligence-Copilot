import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const hash = await bcrypt.hash("123", 10);
  await prisma.user.upsert({
    where: { email: "demo@issm.ai" },
    update: { password: hash },
    create: { email: "demo@issm.ai", name: "Alex Rivera", password: hash },
  });
  console.log("Seeded demo user: demo@issm.ai / 123");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
