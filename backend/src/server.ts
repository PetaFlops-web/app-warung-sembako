import "dotenv/config";
import { app } from "./app.js";
import { prisma } from "./config/prisma.js";

const PORT = process.env["PORT"] ?? "";

const server = app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});

// Tutup rapi saat docker stop/restart (SIGTERM)
function shutdown(signal: string) {
  console.log(`${signal} diterima, menutup server...`);
  // Paksa keluar kalau belum selesai dalam 8 detik (sebelum Docker SIGKILL ~10 dtk).
  const paksa = setTimeout(() => process.exit(1), 8000);
  paksa.unref();
  server.close(() => {
    void prisma.$disconnect().finally(() => process.exit(0));
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
