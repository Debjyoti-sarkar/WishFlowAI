// LOCAL ONLY: creates a confirmed test user on the local Supabase stack for Maestro runs.
// Usage: node scripts/seed-e2e-user.mjs  (prints E2E_EMAIL / E2E_PASSWORD)
import { execSync } from "node:child_process";
const status = JSON.parse(execSync("supabase status -o json 2>/dev/null", { cwd: new URL("../../..", import.meta.url).pathname }).toString());
if (!status.API_URL.startsWith("http://127.0.0.1")) throw new Error("Refusing to seed a non-local project");
const email = process.env.E2E_EMAIL ?? "e2e@wishflow.test";
const password = process.env.E2E_PASSWORD ?? "E2e-Passw0rd!";
const headers = { apikey: status.SERVICE_ROLE_KEY, Authorization: `Bearer ${status.SERVICE_ROLE_KEY}`, "Content-Type": "application/json" };
const list = await (await fetch(`${status.API_URL}/auth/v1/admin/users?per_page=1000`, { headers })).json();
for (const u of list.users ?? []) if (u.email === email) await fetch(`${status.API_URL}/auth/v1/admin/users/${u.id}`, { method: "DELETE", headers });
const res = await fetch(`${status.API_URL}/auth/v1/admin/users`, { method: "POST", headers,
  body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { full_name: "E2E Tester", timezone: "Asia/Kolkata" } }) });
if (!res.ok) throw new Error(`seed failed: ${res.status} ${await res.text()}`);
console.log(`E2E_EMAIL=${email}\nE2E_PASSWORD=${password}`);
