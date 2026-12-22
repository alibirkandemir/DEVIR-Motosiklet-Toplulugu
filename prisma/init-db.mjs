import mysql from "mysql2/promise";
import fs from "node:fs";
import path from "node:path";

function loadDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const envPath = path.join(process.cwd(), ".env");
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, "utf-8");
    const match = content.match(/^DATABASE_URL\s*=\s*"?([^"\r\n]+)"?/m);
    if (match) return match[1];
  }
  return "mysql://root:@127.0.0.1:3306/devir_moto_db";
}

async function main() {
  const dbUrl = loadDatabaseUrl();
  const parsed = new URL(dbUrl);
  const dbName = parsed.pathname.replace(/^\//, "") || "devir_moto_db";

  const connection = await mysql.createConnection({
    host: parsed.hostname || "localhost",
    port: parsed.port ? Number(parsed.port) : 3306,
    user: decodeURIComponent(parsed.username || "root"),
    password: decodeURIComponent(parsed.password || ""),
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    console.log(`[db:init] MySQL database '${dbName}' is ready (utf8mb4_unicode_ci).`);
  } finally {
    await connection.end();
  }
}

main().catch((err) => {
  console.error("[db:init] Failed to initialize MySQL database:", err.message);
  process.exit(1);
});
