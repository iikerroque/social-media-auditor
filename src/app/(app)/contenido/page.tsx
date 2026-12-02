"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ImagePlus, Image as ImageIcon, Loader2, Pencil, Plus, Sparkles, Trash2, Heart, MessageCircle, Repeat2, Bookmark } from "lucide-react";
import { useData, useQuery } from "@/components/providers";
import { EmptyState, ErrorState, Field, Notice, PageHeader } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { NetworkIcon } from "@/components/network-icon";
import { SourceBadge } from "@/components/badges";
import { ContentAnalysisView, ContentCharts } from "@/components/audit/content-analysis";
import { analyzeContent } from "@/lib/ai/pipeline";
import { parseNumber } from "@/lib/csv";
import { FORMAT_LABELS, NETWORK_LABELS, POST_CATEGORY_LABELS } from "@/lib/labels";
import { NETWORKS, POST_CATEGORIES, POST_FORMATS, type Post, type PostCategory, type PostFormat, type Network, type Brand } from "@/lib/types";
import { fmtDate, fmtNumber, todayISO, uid } from "@/lib/utils";
import { MIN_POSTS_FOR_CONTENT } from "@/lib/scoring/benchmarks";
import { z } from "zod";

function ContentPage() {
  const router = useRouter();
  const params = useSearchParams();
  const { store, refresh, ai } = useData();
  const brands = useQuery((s) => s.listBrands());
  const brandId = params.get("marca") ?? brands.data?.[0]?.id ?? "";
  const brand = brands.data?.find((b) => b.id === brandId) ?? null;
  const posts = useQuery((s) => (brandId ? s.listPosts(brandId) : Promise.resolve([])), [brandId]);
  const [editing, setEditing] = React.useState<Post | null>(null);
  const [analyzing, setAnalyzing] = React.useState(false);

  const runAnalysis = async () => {
    if (!brand || !posts.data) return;
    setAnalyzing(true);
    const { analysis, warning } = await analyzeContent({ posts: posts.data, brand, useAi: !!ai?.available });
    await store.updateBrandContentAnalysis(brand.id, analysis);
    setAnalyzing(false);
    refresh();
    if (warning) toast.warning("La IA no pudo completar el análisis; se muestra el análisis del motor de reglas.", { description: warning });
    else toast.success("Análisis de contenido actualizado");
  };

  if (brands.loading && !brands.data) return <Skeleton className="h-96" />;
  if (brands.error) return <ErrorState message={brands.error} />;

  return (
    <>
      <PageHeader
        title="Análisis de contenido"
        description="Registra publicaciones de la marca para identificar pilares, temáticas, carencias y oportunidades editoriales."
        crumbs={[{ label: "Inicio", href: "/dashboard" }, { label: "Contenido" }]}
        actions={
          brand && (
            <>
              <Button variant="outline" onClick={runAnalysis} disabled={analyzing || !posts.data?.length}>
                {analyzing ? <Loader2 className="animate-spin" /> : <Sparkles />}
                {ai?.available ? "Analizar con IA" : "Analizar contenido"}
              </Button>
              <Button onClick={() => setEditing(emptyPost(brand.id))}>
                <Plus />
                Añadir publicación
              </Button>
            </>
          )
        }
      />
      {!brands.data?.length ? (
        <EmptyState icon={ImageIcon} title="Primero crea una marca" description="Las publicaciones se asocian a una marca. Crea una auditoría para dar de alta la marca." action={<Button asChild><Link href="/auditorias/nueva">Nueva auditoría</Link></Button>} />
      ) : (
        <>
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center">
            <span className="text-[13px] text-muted">Marca</span>
            <div className="sm:w-64">
              <Select value={brandId} onValueChange={(v) => router.replace(`/contenido?marca=${v}`)} options={brands.data.map((b) => ({ value: b.id, label: b.name }))} />
            </div>
            {posts.data && <span className="text-[13px] text-muted sm:ml-auto">{posts.data.length} publicaciones registradas</span>}
          </div>

          {posts.loading && !posts.data ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="aspect-[4/5]" />
              ))}
            </div>
          ) : !posts.data?.length ? (
            <EmptyState icon={ImagePlus} title="Sin publicaciones registradas" description={`Añade al menos ${MIN_POSTS_FOR_CONTENT} publicaciones con su formato, categoría, fecha y métricas para evaluar la estrategia de contenidos.`} action={<Button onClick={() => setEditing(emptyPost(brandId))}><Plus />Añadir publicación</Button>} />
          ) : (
            <div className="space-y-8">
              {posts.data.length < MIN_POSTS_FOR_CONTENT && <Notice tone="warn">Con menos de {MIN_POSTS_FOR_CONTENT} publicaciones la categoría «Estrategia de contenidos» no se puntúa en las auditorías.</Notice>}
              <ContentCharts posts={posts.data} />
              <section>
                <h2 className="mb-3 text-[15px] font-semibold text-ink">Publicaciones</h2>
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
                  {posts.data.map((p) => (
                    <PostCard key={p.id} post={p} onEdit={() => setEditing(p)} onDelete={async () => { await store.deletePost(p.id); toast.success("Publicación eliminada"); refresh(); }} />
                  ))}
                </div>
              </section>
              <section>
                <h2 className="mb-3 text-[15px] font-semibold text-ink">Diagnóstico editorial</h2>
                {brand?.content_analysis ? (
                  <ContentAnalysisView analysis={brand.content_analysis} />
                ) : (
                  <EmptyState icon={Sparkles} title="Aún no se ha analizado el contenido" description="Pulsa «Analizar» para identificar pilares, temáticas, carencias y oportunidades." action={<Button variant="outline" onClick={runAnalysis} disabled={analyzing}>Analizar ahora</Button>} />
                )}
              </section>
            </div>
          )}
        </>
      )}
      {editing && brand && <PostDialog post={editing} brand={brand} onClose={() => setEditing(null)} />}
    </>
  );
}

function emptyPost(brandId: string): Post {
  return { id: "", brand_id: brandId, network: "instagram", image_url: null, text: "", format: "imagen", category: "educativo", published_at: todayISO(), likes: null, comments: null, shares: null, saves: null, reach: null, views: null, source: "manual", created_at: "" };
}

function PostCard({ post, onEdit, onDelete }: { post: Post; onEdit: () => void; onDelete: () => Promise<void> }) {
  return (
    <Card className="group flex flex-col overflow-hidden transition-shadow hover:shadow-pop">
      <div className="relative aspect-square bg-muted-bg">
        {post.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.image_url} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-muted">
            <ImageIcon className="h-6 w-6" />
          </div>
        )}
        <div className="absolute left-2 top-2 flex gap-1">
          <NetworkIcon network={post.network} size="sm" />
          <Badge variant="dark">{FORMAT_LABELS[post.format]}</Badge>
        </div>
        <div className="absolute right-2 top-2 flex gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
          <Button size="icon-sm" variant="outline" aria-label="Editar" onClick={onEdit}>
            <Pencil />
          </Button>
          <ConfirmDialog trigger={<Button size="icon-sm" variant="outline" aria-label="Eliminar"><Trash2 /></Button>} title="¿Eliminar la publicación?" description="Se eliminará del registro de contenido de la marca." confirmLabel="Eliminar" destructive onConfirm={onDelete} />
        </div>
      </div>
      <CardContent className="flex flex-1 flex-col gap-2 p-3">
        <div className="flex items-center justify-between text-[11.5px] text-muted">
          <span>{POST_CATEGORY_LABELS[post.category]}</span>
          <span>{fmtDate(post.published_at)}</span>
        </div>
        <p className="line-clamp-3 text-[12.5px] leading-snug text-ink-soft">{post.text || <span className="text-muted">Sin texto</span>}</p>
        <div className="mt-auto flex items-center gap-3 pt-1 text-[11.5px] tabular-nums text-muted">
          <span className="flex items-center gap-1"><Heart className="h-3 w-3" />{fmtNumber(post.likes, true)}</span>
          <span className="flex items-center gap-1"><MessageCircle className="h-3 w-3" />{fmtNumber(post.comments, true)}</span>
          <span className="flex items-center gap-1"><Repeat2 className="h-3 w-3" />{fmtNumber(post.shares, true)}</span>
          <span className="flex items-center gap-1"><Bookmark className="h-3 w-3" />{fmtNumber(post.saves, true)}</span>
          <span className="ml-auto"><SourceBadge source={post.source} /></span>
        </div>
      </CardContent>
    </Card>
  );
}

/** Reduce la imagen a 480 px (JPEG) para almacenarla de forma ligera. */
async function resizeImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error("No se pudo leer la imagen"));
      i.src = url;
    });
    const scale = Math.min(1, 480 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale);
    c.height = Math.round(img.height * scale);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.78);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const postSchema = z.object({
  text: z.string().max(5000, "Máximo 5000 caracteres"),
  published_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida"),
});

const METRICS = [["likes", "Me gusta"], ["comments", "Comentarios"], ["shares", "Compartidos"], ["saves", "Guardados"], ["reach", "Alcance"], ["views", "Visualizaciones"]] as const;

function PostDialog({ post, brand, onClose }: { post: Post; brand: Brand; onClose: () => void }) {
  const { store, refresh } = useData();
  const [p, setP] = React.useState(post);
  const [nums, setNums] = React.useState<Record<string, string>>(Object.fromEntries(METRICS.map(([k]) => [k, post[k] === null ? "" : String(post[k])])));
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);

  const save = async () => {
    const errs: Record<string, string> = {};
    const r = postSchema.safeParse(p);
    if (!r.success) r.error.issues.forEach((i) => (errs[String(i.path[0])] = i.message));
    if (!p.text.trim() && !p.image_url) errs.text = "Añade el texto o una imagen de la publicación";
    const values: Record<string, number | null> = {};
    METRICS.forEach(([k, label]) => {
      const n = parseNumber(nums[k]);
      if (n !== null && (Number.isNaN(n) || n < 0 || !Number.isInteger(n))) errs[k] = `${label}: número entero ≥ 0`;
      values[k] = n === null || Number.isNaN(n) ? null : n;
    });
    if (Object.keys(errs).length) return setErrors(errs);
    setSaving(true);
    try {
      await store.savePost({ ...p, ...values, id: p.id || uid(), created_at: p.created_at || new Date().toISOString(), source: p.source === "demo" ? "demo" : "manual" } as Post);
      toast.success(p.id ? "Publicación actualizada" : "Publicación añadida");
      refresh();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo guardar");
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{p.id ? "Editar publicación" : "Nueva publicación"}</DialogTitle>
          <DialogDescription>{brand.name}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 md:grid-cols-[180px_1fr]">
          <div>
            <button type="button" onClick={() => fileRef.current?.click()} className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-md border border-dashed border-line bg-background text-muted transition-colors hover:border-ink/30">
              {p.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.image_url} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="flex flex-col items-center gap-1 text-[12px]"><ImagePlus className="h-5 w-5" />Imagen o miniatura</span>
              )}
            </button>
            {p.image_url && <button type="button" className="mt-1 text-[12px] text-muted underline" onClick={() => setP({ ...p, image_url: null })}>Quitar imagen</button>}
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (f.size > 10 * 1024 * 1024) return toast.error("La imagen supera los 10 MB");
              try { setP({ ...p, image_url: await resizeImage(f) }); } catch (err) { toast.error(err instanceof Error ? err.message : "Imagen no válida"); }
              e.target.value = "";
            }} />
          </div>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Red"><Select value={p.network} onValueChange={(v) => setP({ ...p, network: v as Network })} options={NETWORKS.map((n) => ({ value: n, label: NETWORK_LABELS[n] }))} /></Field>
              <Field label="Fecha" error={errors.published_at}><Input type="date" value={p.published_at} onChange={(e) => setP({ ...p, published_at: e.target.value })} /></Field>
              <Field label="Formato"><Select value={p.format} onValueChange={(v) => setP({ ...p, format: v as PostFormat })} options={POST_FORMATS.map((f) => ({ value: f, label: FORMAT_LABELS[f] }))} /></Field>
              <Field label="Categoría" help="Pilar de contenido al que pertenece la publicación."><Select value={p.category} onValueChange={(v) => setP({ ...p, category: v as PostCategory })} options={POST_CATEGORIES.map((f) => ({ value: f, label: POST_CATEGORY_LABELS[f] }))} /></Field>
            </div>
            <Field label="Texto" error={errors.text} hint={`${p.text.length} caracteres`}><Textarea rows={4} value={p.text} onChange={(e) => setP({ ...p, text: e.target.value })} /></Field>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3 md:grid-cols-6">
          {METRICS.map(([k, label]) => (
            <Field key={k} label={label} error={errors[k]}>
              <Input inputMode="numeric" value={nums[k]} aria-invalid={!!errors[k]} onChange={(e) => setNums({ ...nums, [k]: e.target.value })} />
            </Field>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={save} disabled={saving}>{saving && <Loader2 className="animate-spin" />}Guardar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function Page() {
  return (
    <React.Suspense>
      <ContentPage />
    </React.Suspense>
  );
}
