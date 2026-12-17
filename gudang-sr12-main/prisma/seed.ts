/**
 * Membuat akun Owner pertama.
 *   SEED_OWNER_EMAIL=you@toko.com SEED_OWNER_PASSWORD='MinimalDelapan1' SEED_OWNER_NAME='Nama Anda' npm run seed
 * Jika email sudah ada, role dijadikan OWNER dan password diperbarui.
 */
import { PrismaClient } from "@prisma/client";
import { hashPassword, passwordIssue } from "../src/lib/password";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.SEED_OWNER_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_OWNER_PASSWORD ?? "";
  const name = process.env.SEED_OWNER_NAME?.trim() || "Owner";
  if (!email) throw new Error("Isi SEED_OWNER_EMAIL.");
  const issue = passwordIssue(password);
  if (issue) throw new Error(`SEED_OWNER_PASSWORD: ${issue}`);
  const passwordHash = await hashPassword(password);
  await prisma.user.upsert({
    where: { email },
    update: { role: "OWNER", active: true, passwordHash, name },
    create: { email, name, role: "OWNER", passwordHash },
  });
  console.log(`Owner siap: ${email}`);
}

main().catch((e) => { console.error(e.message ?? e); process.exit(1); }).finally(() => prisma.$disconnect());
