"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { ActionItem, ActionPlan, Audit, AuditResult, Brand, Competitor, Metric, Post, Report, SocialProfile } from "../types";
import type { AuditDraftInput, AuditListItem, DataStore } from "./store";
import { postsInPeriod } from "../utils";

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

/**
 * Persistencia en Supabase. Todas las consultas se ejecutan con la sesión del
 * usuario, de modo que las políticas RLS limitan los datos a su propietario.
 */
export class SupabaseStore implements DataStore {
  readonly kind = "supabase" as const;
  constructor(private sb: SupabaseClient) {}

  async listBrands() {
    return check(await this.sb.from("brands").select("*").order("name")) as Brand[];
  }
  async getBrand(id: string) {
    return check(await this.sb.from("brands").select("*").eq("id", id).maybeSingle()) as Brand | null;
  }
  async createBrand(input: Omit<Brand, "id" | "created_at" | "is_demo" | "content_analysis">) {
    const { user_id: _u, ...rest } = input as Brand;
    void _u;
    return check(await this.sb.from("brands").insert(rest).select("*").single()) as Brand;
  }
  async updateBrandContentAnalysis(id: string, analysis: Brand["content_analysis"]) {
    check(await this.sb.from("brands").update({ content_analysis: analysis }).eq("id", id));
  }

  async listAudits() {
    const rows = check(await this.sb.from("audits").select("*, brands(name)").order("created_at", { ascending: false })) as (Audit & {
      brands: { name: string } | null;
    })[];
    return rows.map(({ brands, ...a }) => ({ ...a, brand_name: brands?.name ?? "—" })) as AuditListItem[];
  }

  async getAuditBundle(id: string) {
    const audit = check(await this.sb.from("audits").select("*").eq("id", id).maybeSingle()) as Audit | null;
    if (!audit) return null;
    const [brand, profiles, competitors, metrics, posts] = await Promise.all([
      this.getBrand(audit.brand_id),
      this.sb.from("social_profiles").select("*").eq("audit_id", id),
      this.sb.from("competitors").select("*").eq("audit_id", id),
      this.sb.from("metrics").select("*").eq("audit_id", id),
      this.sb.from("posts").select("*").eq("brand_id", audit.brand_id).order("published_at", { ascending: false }),
    ]);
    if (!brand) return null;
    return {
      brand,
      audit,
      profiles: check(profiles) as SocialProfile[],
      competitors: check(competitors) as Competitor[],
      metrics: check(metrics) as Metric[],
      posts: postsInPeriod(check(posts) as Post[], audit),
    };
  }

  async saveAuditDraft(input: AuditDraftInput) {
    const { id: brandId, user_id: _u, ...brandFields } = input.brand as AuditDraftInput["brand"] & { user_id?: string };
    void _u;
    const brand = brandId
      ? (check(await this.sb.from("brands").update(brandFields).eq("id", brandId).select("*").single()) as Brand)
      : (check(await this.sb.from("brands").insert(brandFields).select("*").single()) as Brand);

    const auditFields = { title: input.audit.title, period_start: input.audit.period_start, period_end: input.audit.period_end, brand_id: brand.id };
    const audit = input.audit.id
      ? (check(await this.sb.from("audits").update({ ...auditFields, updated_at: new Date().toISOString() }).eq("id", input.audit.id).select("*").single()) as Audit)
      : (check(await this.sb.from("audits").insert({ ...auditFields, status: "draft" }).select("*").single()) as Audit);

    const id = audit.id;
    // Se reemplazan los registros hijos para reflejar exactamente el asistente.
    for (const table of ["social_profiles", "competitors", "metrics"] as const) {
      check(await this.sb.from(table).delete().eq("audit_id", id));
    }
    if (input.profiles.length) check(await this.sb.from("social_profiles").insert(input.profiles.map((p) => ({ ...p, audit_id: id }))));
    if (input.competitors.length) check(await this.sb.from("competitors").insert(input.competitors.map((p) => ({ ...p, audit_id: id }))));
    if (input.metrics.length) check(await this.sb.from("metrics").insert(input.metrics.map((p) => ({ ...p, audit_id: id }))));
    return id;
  }

  async setAuditStatus(id: string, status: Audit["status"], globalScore?: number | null) {
    const patch: Partial<Audit> = { status, updated_at: new Date().toISOString() };
    if (globalScore !== undefined) patch.global_score = globalScore;
    check(await this.sb.from("audits").update(patch).eq("id", id));
  }

  async deleteAudit(id: string) {
    check(await this.sb.from("audits").delete().eq("id", id));
  }

  async listResults() {
    return check(await this.sb.from("audit_results").select("*")) as AuditResult[];
  }
  async getResult(auditId: string) {
    return check(await this.sb.from("audit_results").select("*").eq("audit_id", auditId).maybeSingle()) as AuditResult | null;
  }
  async saveResult(result: AuditResult) {
    check(await this.sb.from("audit_results").upsert(result, { onConflict: "audit_id" }));
  }

  async getPlan(auditId: string) {
    const plan = check(await this.sb.from("action_plans").select("*").eq("audit_id", auditId).maybeSingle()) as ActionPlan | null;
    if (!plan) return null;
    const items = check(await this.sb.from("action_items").select("*").eq("plan_id", plan.id).order("position")) as ActionItem[];
    return { plan, items };
  }
  async listPlans() {
    const plans = check(await this.sb.from("action_plans").select("*")) as ActionPlan[];
    const items = check(await this.sb.from("action_items").select("*")) as ActionItem[];
    return plans.map((plan) => ({ plan, items: items.filter((i) => i.plan_id === plan.id) }));
  }
  async savePlan(plan: ActionPlan, items: ActionItem[]) {
    check(await this.sb.from("action_plans").delete().eq("audit_id", plan.audit_id));
    check(await this.sb.from("action_plans").insert(plan));
    if (items.length) check(await this.sb.from("action_items").insert(items));
  }
  async updateItemStatus(itemId: string, status: ActionItem["status"]) {
    check(await this.sb.from("action_items").update({ status }).eq("id", itemId));
  }

  async listPosts(brandId?: string) {
    let q = this.sb.from("posts").select("*").order("published_at", { ascending: false });
    if (brandId) q = q.eq("brand_id", brandId);
    return check(await q) as Post[];
  }
  async savePost(post: Post) {
    return check(await this.sb.from("posts").upsert(post).select("*").single()) as Post;
  }
  async deletePost(id: string) {
    check(await this.sb.from("posts").delete().eq("id", id));
  }

  async listReports() {
    return check(await this.sb.from("reports").select("*").order("created_at", { ascending: false })) as Report[];
  }
  async getReport(id: string) {
    return check(await this.sb.from("reports").select("*").eq("id", id).maybeSingle()) as Report | null;
  }
  async createReport(report: Omit<Report, "id" | "created_at">) {
    return check(await this.sb.from("reports").insert(report).select("*").single()) as Report;
  }
  async deleteReport(id: string) {
    check(await this.sb.from("reports").delete().eq("id", id));
  }
}
