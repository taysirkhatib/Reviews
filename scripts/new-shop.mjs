// npm run new-shop <slug>: starts tenants/<slug>/ as a copy of tenants/_template (the neutral look) for the shop
// with that address in super admin. Then give it the shop's look (tenants/README.md).
import { cpSync, existsSync } from "node:fs";

const slug = process.argv[2] || "";
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length < 2 || slug.length > 40) {
  console.error("Usage: npm run new-shop <slug>   (the shop's address name: lowercase letters, digits and dashes)");
  process.exit(1);
}
if (["www", "admin", "app", "api", "mail", "demo", "staging", "rately", "status", "help"].includes(slug)) {
  console.error(`"${slug}" is kept for Rately (the same names as in supabase/migrations/001_shops.sql).`);
  process.exit(1);
}
if (existsSync(`tenants/${slug}`)) {
  console.error(`tenants/${slug} already exists.`);
  process.exit(1);
}
cpSync("tenants/_template", `tenants/${slug}`, { recursive: true });
console.log(`Made tenants/${slug}/. Try it with VITE_SHOP=${slug} in .env and npm run dev; build it with npm run build ${slug}.`);
