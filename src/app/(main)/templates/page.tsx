"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Play, Search, TrendingUp, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { BOUTIQUE_TEMPLATES } from "@/lib/ecommerce-templates";

interface TemplateItem {
  id: string;
  title: string;
  description?: string | null;
  tags: string[];
  thumbnailUrl?: string | null;
  usageCount: number;
  config: { type?: string } & Record<string, unknown>;
  category?: { name: string; slug: string } | null;
  /** 静态精品模板：跳创作页带 boutique 参数 */
  boutiqueHref?: string;
}

function boutiqueAsItems(): TemplateItem[] {
  return BOUTIQUE_TEMPLATES.map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description,
    tags: t.tags,
    thumbnailUrl: null,
    usageCount: 12000,
    config: { type: t.videoType, boutiqueId: t.id },
    category: { name: t.categoryLabel, slug: `ecom-${t.category}` },
    boutiqueHref: `/create?boutique=${encodeURIComponent(t.id)}`,
  }));
}

const gradients = [
  "from-pink-200 to-rose-300", "from-purple-200 to-violet-300", "from-amber-200 to-orange-300",
  "from-slate-200 to-gray-300", "from-emerald-200 to-teal-300", "from-blue-200 to-cyan-300",
];

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [cat, setCat] = useState("all");
  const [tp, setTp] = useState("全部");
  const [s, setS] = useState("");

  useEffect(() => {
    fetch("/api/templates?pageSize=100")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(({ data }) => {
        const fromDb: TemplateItem[] = data || [];
        // DB 为空时展示静态精品模板；有数据时仍在顶部合并 boutique 冷启动条目（按 id 去重）
        const boutique = boutiqueAsItems();
        const ids = new Set(fromDb.map((t) => t.id));
        const boutiqueIds = new Set(
          fromDb
            .map((t) => t.config?.boutiqueId)
            .filter(Boolean)
            .map(String)
        );
        const extras = boutique.filter(
          (b) => !ids.has(b.id) && !boutiqueIds.has(b.id)
        );
        setTemplates([...extras, ...fromDb]);
      })
      .catch(() => setTemplates(boutiqueAsItems()))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const seen = new Map<string, string>();
    templates.forEach(t => { if (t.category) seen.set(t.category.slug, t.category.name); });
    return [{ n: "全部", s: "all" }, ...Array.from(seen, ([slug, name]) => ({ n: name, s: slug }))];
  }, [templates]);

  const types = useMemo(() => {
    const seen = new Set<string>();
    templates.forEach(t => { if (t.config?.type) seen.add(String(t.config.type)); });
    return ["全部", ...Array.from(seen)];
  }, [templates]);

  const filtered = templates.filter(t =>
    (cat === "all" || t.category?.slug === cat) &&
    (tp === "全部" || t.config?.type === tp) &&
    (!s || t.title.includes(s) || t.tags.some(tag => tag.includes(s)))
  );

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b bg-card"><div className="container mx-auto px-4 py-12">
        <motion.div initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} className="max-w-3xl">
          <Badge variant="secondary" className="mb-3 gap-1.5"><TrendingUp className="h-3 w-3"/>电商模板库</Badge>
          <h1 className="text-3xl md:text-4xl font-bold mb-3">精选电商视频模板</h1>
          <p className="text-muted-foreground">覆盖服饰、美妆、食品、3C、家居等全品类，一键复用精品分镜脚本</p>
        </motion.div>
        <div className="mt-8 relative max-w-md"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/><Input className="pl-10" placeholder="搜索模板..." value={s} onChange={e=>setS(e.target.value)}/></div>
      </div></div>
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-wrap items-center gap-2 mb-6">{categories.map(c=>(<button key={c.s} onClick={()=>setCat(c.s)} className={cn("px-4 py-2 text-sm font-medium rounded-full transition-all",cat===c.s?"bg-primary text-primary-foreground":"bg-secondary text-muted-foreground hover:text-foreground")}>{c.n}</button>))}</div>
        <div className="flex flex-wrap items-center gap-2 mb-8">{types.map(t=>(<button key={t} onClick={()=>setTp(t)} className={cn("px-3 py-1.5 text-xs rounded-lg border",tp===t?"border-primary text-primary bg-accent":"border-border text-muted-foreground")}>{t}</button>))}</div>
        {loading ? (
          <div className="flex items-center justify-center py-24"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-24 text-muted-foreground text-sm">
            暂无模板（可运行 npx tsx scripts/seed-ecommerce-templates.ts 导入精品模板）
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filtered.map((t, i) => (
              <motion.div key={t.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.03, 0.3) }}>
                <Link href={t.boutiqueHref || `/templates/${t.id}`}>
                  <div className="group rounded-xl border bg-card overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all">
                    <div className={`relative aspect-video bg-gradient-to-br ${gradients[i % gradients.length]} flex items-center justify-center overflow-hidden`}>
                      {t.thumbnailUrl && <img src={t.thumbnailUrl} alt={t.title} className="absolute inset-0 w-full h-full object-cover" />}
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/30">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90">
                          <Play className="h-5 w-5 fill-foreground ml-0.5" />
                        </div>
                      </div>
                      {!t.thumbnailUrl && (
                        <span className="text-2xl font-bold text-white/60">
                          {(t.category?.name || t.title).slice(0, 2)}
                        </span>
                      )}
                    </div>
                    <div className="p-4">
                      <div className="flex items-center gap-1.5 mb-2">
                        {t.config?.type && <Badge variant="secondary" className="text-xs">{String(t.config.type)}</Badge>}
                        {t.category && <Badge variant="outline" className="text-xs">{t.category.name}</Badge>}
                      </div>
                      <h3 className="font-medium text-sm mb-2">{t.title}</h3>
                      <div className="text-xs text-muted-foreground">
                        {t.boutiqueHref ? "一键填入创作页" : `${(t.usageCount / 10000).toFixed(1)}万次使用`}
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
