"use client";

import { postsInPeriod, uid } from "../utils";
import type { ActionItem, ActionPlan, Audit, Brand, Report } from "../types";
import { buildDemoDataset, type DemoDataset } from "./demo";
import type { AuditDraftInput, DataStore } from "./store";

const KEY = "sma-demo-data-v2";

/**
 * Almacenamiento del modo demo: los datos viven en el navegador (localStorage).
 * Se inicializa con la marca ficticia NOVA Studio. Si localStorage no está
 * disponible, se mantiene en memoria durante la sesión.
 */
export class LocalStore implements DataStore {
  readonly kind = "local" as const;
  private mem: DemoDataset | null = null;

  private load(): DemoDataset {
    if (this.mem) return this.mem;
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        this.mem = JSON.parse(raw) as DemoDataset;
        return this.mem;
      }
    } catch {
      /* almacenamiento no disponible */
    }
    this.mem = buildDemoDataset();
    this.persist();
    return this.mem;
  }

  private persist() {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(this.mem));
    } catch {
      /* cuota superada o almacenamiento bloqueado: se mantiene en memoria */
    }
  }

  private mutate<T>(fn: (d: DemoDataset) => T): T {
    const d = this.load();
    const r = fn(d);
    this.persist();
    return r;
  }

  async reset() {
    this.mem = buildDemoDataset();
    this.persist();
  }

  async listBrands() {
    return [...this.load().brands].sort((a, b) => a.name.localeCompare(b.name));
  }
  async getBrand(id: string) {
    return this.load().brands.find((b) => b.id === id) ?? null;
  }
  async createBrand(input: Omit<Brand, "id" | "created_at" | "is_demo" | "content_analysis">) {
    return this.mutate((d) => {
      const b: Brand = { ...input, id: uid(), created_at: new Date().toISOString(), is_demo: false, content_analysis: null };
      d.brands.push(b);
      return b;
    });
  }
  async updateBrandContentAnalysis(id: string, analysis: Brand["content_analysis"]) {
    this.mutate((d) => {
      const b = d.brands.find((x) => x.id === id);
      if (b) b.content_analysis = analysis;
    });
  }

  async listAudits() {
    const d = this.load();
    return [...d.audits]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((a) => ({ ...a, brand_name: d.brands.find((b) => b.id === a.brand_id)?.name ?? "—" }));
  }

  async getAuditBundle(id: string) {
    const d = this.load();
    const audit = d.audits.find((a) => a.id === id);
    if (!audit) return null;
    const brand = d.brands.find((b) => b.id === audit.brand_id);
    if (!brand) return null;
    return {
      brand,
      audit,
      profiles: d.profiles.filter((p) => p.audit_id === id),
      competitors: d.competitors.filter((c) => c.audit_id === id),
      metrics: d.metrics.filter((m) => m.audit_id === id),
      posts: postsInPeriod(d.posts.filter((p) => p.brand_id === brand.id), audit),
    };
  }

  async saveAuditDraft(input: AuditDraftInput) {
    return this.mutate((d) => {
      const now = new Date().toISOString();
      let brand = input.brand.id ? d.brands.find((b) => b.id === input.brand.id) : undefined;
      if (brand) Object.assign(brand, { ...input.brand, id: brand.id });
      else {
        brand = { ...input.brand, id: uid(), created_at: now, is_demo: false, content_analysis: null };
        d.brands.push(brand);
      }
      let audit = input.audit.id ? d.audits.find((a) => a.id === input.audit.id) : undefined;
      if (audit) Object.assign(audit, { ...input.audit, id: audit.id, brand_id: brand.id, updated_at: now });
      else {
        audit = {
          id: uid(),
          brand_id: brand.id,
          title: input.audit.title,
          period_start: input.audit.period_start,
          period_end: input.audit.period_end,
          status: "draft",
          global_score: null,
          is_demo: false,
          created_at: now,
          updated_at: now,
        } satisfies Audit;
        d.audits.push(audit);
      }
      const id = audit.id;
      d.profiles = d.profiles.filter((p) => p.audit_id !== id).concat(input.profiles.map((p) => ({ ...p, id: uid(), audit_id: id })));
      d.competitors = d.competitors.filter((p) => p.audit_id !== id).concat(input.competitors.map((p) => ({ ...p, id: uid(), audit_id: id })));
      d.metrics = d.metrics.filter((p) => p.audit_id !== id).concat(input.metrics.map((p) => ({ ...p, id: uid(), audit_id: id })));
      return id;
    });
  }

  async setAuditStatus(id: string, status: Audit["status"], globalScore?: number | null) {
    this.mutate((d) => {
      const a = d.audits.find((x) => x.id === id);
      if (!a) return;
      a.status = status;
      a.updated_at = new Date().toISOString();
      if (globalScore !== undefined) a.global_score = globalScore;
    });
  }

  async deleteAudit(id: string) {
    this.mutate((d) => {
      d.audits = d.audits.filter((a) => a.id !== id);
      d.profiles = d.profiles.filter((x) => x.audit_id !== id);
      d.competitors = d.competitors.filter((x) => x.audit_id !== id);
      d.metrics = d.metrics.filter((x) => x.audit_id !== id);
      d.results = d.results.filter((x) => x.audit_id !== id);
      const planIds = d.plans.filter((p) => p.audit_id === id).map((p) => p.id);
      d.plans = d.plans.filter((p) => p.audit_id !== id);
      d.items = d.items.filter((i) => !planIds.includes(i.plan_id));
      d.reports = d.reports.filter((r) => r.audit_id !== id);
    });
  }

  async listResults() {
    return this.load().results;
  }
  async getResult(auditId: string) {
    return this.load().results.find((r) => r.audit_id === auditId) ?? null;
  }
  async saveResult(result: Parameters<DataStore["saveResult"]>[0]) {
    this.mutate((d) => {
      d.results = d.results.filter((r) => r.audit_id !== result.audit_id).concat(result);
    });
  }

  async getPlan(auditId: string) {
    const d = this.load();
    const plan = d.plans.find((p) => p.audit_id === auditId);
    if (!plan) return null;
    return { plan, items: d.items.filter((i) => i.plan_id === plan.id).sort((a, b) => a.position - b.position) };
  }
  async listPlans() {
    const d = this.load();
    return d.plans.map((plan) => ({ plan, items: d.items.filter((i) => i.plan_id === plan.id) }));
  }
  async savePlan(plan: ActionPlan, items: ActionItem[]) {
    this.mutate((d) => {
      const old = d.plans.filter((p) => p.audit_id === plan.audit_id).map((p) => p.id);
      d.plans = d.plans.filter((p) => p.audit_id !== plan.audit_id).concat(plan);
      d.items = d.items.filter((i) => !old.includes(i.plan_id)).concat(items);
    });
  }
  async updateItemStatus(itemId: string, status: ActionItem["status"]) {
    this.mutate((d) => {
      const it = d.items.find((i) => i.id === itemId);
      if (it) it.status = status;
    });
  }

  async listPosts(brandId?: string) {
    return this.load()
      .posts.filter((p) => !brandId || p.brand_id === brandId)
      .sort((a, b) => b.published_at.localeCompare(a.published_at));
  }
  async savePost(post: Parameters<DataStore["savePost"]>[0]) {
    return this.mutate((d) => {
      const i = d.posts.findIndex((p) => p.id === post.id);
      if (i >= 0) d.posts[i] = post;
      else d.posts.push(post);
      return post;
    });
  }
  async deletePost(id: string) {
    this.mutate((d) => {
      d.posts = d.posts.filter((p) => p.id !== id);
    });
  }

  async listReports() {
    return [...this.load().reports].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  async getReport(id: string) {
    return this.load().reports.find((r) => r.id === id) ?? null;
  }
  async createReport(report: Omit<Report, "id" | "created_at">) {
    return this.mutate((d) => {
      const r: Report = { ...report, id: uid(), created_at: new Date().toISOString() };
      d.reports.push(r);
      return r;
    });
  }
  async deleteReport(id: string) {
    this.mutate((d) => {
      d.reports = d.reports.filter((r) => r.id !== id);
    });
  }
}
