const { PrismaClient } = require("@prisma/client");
const { randomBytes, scrypt: sc } = require("crypto");
const { promisify } = require("util");

const prisma = new PrismaClient();
const scrypt = promisify(sc);

async function main() {
  const email = process.env.OWNER_EMAIL;
  const password = process.env.OWNER_PASSWORD;
  const name = process.env.OWNER_NAME;

  if (!password || password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new Error("Password minimal 8 karakter dan harus mengandung huruf serta angka.");
  }

  const N = 16384;
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64, { N, r: 8, p: 1 });

  const passwordHash = `scrypt$${N}$${salt.toString("base64")}$${key.toString("base64")}`;

  const user = await prisma.user.upsert({
    where: { email },
    update: { name, passwordHash, role: "OWNER", active: true },
    create: { email, name, passwordHash, role: "OWNER", active: true }
  });

  console.log("OWNER BERHASIL DISIMPAN!");
  console.log("Email:", user.email);
  console.log("Role:", user.role);
}

main()
  .catch(err => { console.error(err); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
