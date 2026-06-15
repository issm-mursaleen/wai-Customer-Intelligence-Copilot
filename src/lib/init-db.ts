import fs from "fs";
import path from "path";

let done = false;

// On Vercel the deployment root is read-only but /tmp is writable.
// Copy the pre-seeded base.db to /tmp once per cold-start so SQLite has a
// writable file without needing any external database service.
export async function initDb(): Promise<void> {
  if (done) return;
  done = true;

  if (process.env.NODE_ENV !== "production") return;

  const tmpPath = "/tmp/wai.db";
  if (!fs.existsSync(tmpPath)) {
    const basePath = path.join(process.cwd(), "prisma", "base.db");
    if (fs.existsSync(basePath)) {
      fs.copyFileSync(basePath, tmpPath);
    }
  }
}
