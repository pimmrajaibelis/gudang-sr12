"use client";

import { createPortal } from "react-dom";
import type { ReactNode } from "react";

/**
 * Merender popup langsung ke <body> supaya selalu muncul di tengah layar, menutupi semuanya (seperti popup Profil).
 * Tanpa ini, popup `position:fixed` di dalam kontainer yang beranimasi/transform ikut terikat ke kontainer itu dan jatuh ke bagian bawah halaman.
 */
export default function Portal({ children }: { children: ReactNode }) {
  if (typeof document === "undefined") return null;
  return createPortal(children, document.body);
}
