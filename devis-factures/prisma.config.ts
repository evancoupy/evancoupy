import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // SQLite local par défaut : aucune configuration requise.
    // Pour PostgreSQL/Supabase : changer le provider du schema + DATABASE_URL.
    url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
  },
});
