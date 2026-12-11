import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { authErrorResponse } from "./auth";
import { SheetError } from "./sheet-source";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const fail = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });

/** Pesan pertama dari galat zod, untuk ditampilkan ke pengguna. */
export function firstIssue(error: { issues: { message: string }[] }, fallback = "Data tidak valid.") {
  return error.issues[0]?.message || fallback;
}

/** Ubah galat apa pun menjadi respons JSON yang rapi. */
export function apiError(error: unknown, fallback = "Terjadi kesalahan pada server.") {
  const denied = authErrorResponse(error);
  if (denied) return denied;
  if (error instanceof HttpError) return fail(error.message, error.status);
  if (error instanceof SheetError) return fail(error.message, error.status);
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return fail("SKU sudah digunakan produk lain.", 409);
  console.error(error);
  return fail(fallback, 500);
}
