import type {
  ActionItem,
  ActionPlan,
  ActionStatus,
  Audit,
  AuditBundle,
  AuditResult,
  Brand,
  Competitor,
  ContentAnalysis,
  Metric,
  Post,
  Report,
  SocialProfile,
} from "../types";

export interface AuditDraftInput {
  brand: Omit<Brand, "id" | "created_at" | "is_demo" | "content_analysis"> & { id?: string };
  audit: { id?: string; title: string; period_start: string | null; period_end: string | null };
  profiles: Omit<SocialProfile, "id" | "audit_id">[];
  competitors: Omit<Competitor, "id" | "audit_id">[];
  metrics: Omit<Metric, "id" | "audit_id">[];
}

export interface AuditListItem extends Audit {
  brand_name: string;
}

/** Interfaz común a los dos modos de persistencia (demo local y Supabase). */
export interface DataStore {
  readonly kind: "local" | "supabase";
  listBrands(): Promise<Brand[]>;
  getBrand(id: string): Promise<Brand | null>;
  updateBrandContentAnalysis(id: string, analysis: ContentAnalysis): Promise<void>;
  createBrand(input: Omit<Brand, "id" | "created_at" | "is_demo" | "content_analysis">): Promise<Brand>;

  listAudits(): Promise<AuditListItem[]>;
  getAuditBundle(id: string): Promise<AuditBundle | null>;
  saveAuditDraft(input: AuditDraftInput): Promise<string>;
  setAuditStatus(id: string, status: Audit["status"], globalScore?: number | null): Promise<void>;
  deleteAudit(id: string): Promise<void>;

  listResults(): Promise<AuditResult[]>;
  getResult(auditId: string): Promise<AuditResult | null>;
  saveResult(result: AuditResult): Promise<void>;

  getPlan(auditId: string): Promise<{ plan: ActionPlan; items: ActionItem[] } | null>;
  listPlans(): Promise<{ plan: ActionPlan; items: ActionItem[] }[]>;
  savePlan(plan: ActionPlan, items: ActionItem[]): Promise<void>;
  updateItemStatus(itemId: string, status: ActionStatus): Promise<void>;

  listPosts(brandId?: string): Promise<Post[]>;
  savePost(post: Post): Promise<Post>;
  deletePost(id: string): Promise<void>;

  listReports(): Promise<Report[]>;
  getReport(id: string): Promise<Report | null>;
  createReport(report: Omit<Report, "id" | "created_at">): Promise<Report>;
  deleteReport(id: string): Promise<void>;

  reset?(): Promise<void>;
}
