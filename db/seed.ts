import "dotenv/config";
import { db } from "./index";
import { seedSchool } from "./seed-school";

// Usage: npm run db:seed            (fails if data exists)
//        npm run db:seed -- --reset (wipes every table first)
async function main() {
  const summary = await seedSchool(db, {
    reset: process.argv.includes("--reset"),
  });
  console.log("Seeded sample school:", summary);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
