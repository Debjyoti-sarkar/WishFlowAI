import type { Automation, AutomationRun } from "@wishflow/shared";
import { supabase } from "../supabase";
import { cachedFetch } from "./cache";
import { unwrap } from "./errors";

export type AutomationInput = Omit<Automation, "id" | "user_id" | "last_run_at" | "created_at" | "updated_at">;

export const listAutomations = () => cachedFetch("automations", async () =>
  unwrap(await supabase.from("automations").select("*").order("created_at", { ascending: false })) as Automation[]);

export const getAutomation = async (id: string) =>
  unwrap(await supabase.from("automations").select("*").eq("id", id).single()) as Automation;

export const createAutomation = async (a: AutomationInput) =>
  unwrap(await supabase.from("automations").insert(a).select().single()) as Automation;

export const updateAutomation = async (id: string, a: Partial<AutomationInput>) =>
  unwrap(await supabase.from("automations").update(a).eq("id", id).select().single()) as Automation;

export const deleteAutomation = async (id: string) => { unwrap(await supabase.from("automations").delete().eq("id", id)); };

export type RunRow = AutomationRun & { contact: { name: string } | null; automation: { name: string } | null };
export const listRuns = async (automationId?: string) => {
  let q = supabase.from("automation_runs").select("*, contact:contacts(name), automation:automations(name)")
    .order("created_at", { ascending: false }).limit(100);
  if (automationId) q = q.eq("automation_id", automationId);
  return unwrap(await q) as RunRow[];
};
