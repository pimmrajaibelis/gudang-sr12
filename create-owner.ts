import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "./src/lib/password";

const prisma = new PrismaClient();

async function main() {
  const email = "owner@gudangsr12.com";
  const name = "Owner GudangSync";
  const password = "OWNER123";

  const passwordHash = await hashPassword(password);

  await prisma.user.upsert({
    where: { email },
    update: { name, passwordHash, role: "OWNER", active: true },
    create: { name, email, passwordHash, role: "OWNER", active: true },
  });

  console.log("AKUN OWNER BERHASIL DIBUAT");
  console.log("Email:", email);
  console.log("Password:", password);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
