import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Paquets Node natifs / avec fichiers de données : ne pas les bundler.
  serverExternalPackages: ["pdfkit", "swissqrbill", "better-sqlite3"],
  turbopack: {
    // Le dossier parent contient un autre projet (site Vite) : on fixe la racine ici.
    root: path.join(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
