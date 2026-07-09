"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Play, Eye, Search, TrendingUp } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const categories = [{n:"全部",s:"all"},{n:"服饰时尚",s:"fashion"},{n:"美妆护肤",s:"beauty"},{n:"食品饮料",s:"food"},{n:"3C数码",s:"3c"},{n:"家居生活",s:"home"},{n:"运动户外",s:"sport"}];
const types = ["全部","商品展示","UGC种草","知识科普","产品测评","好物推荐","穿搭展示","对比评测"];

const mock = Array.from({length:20},(_,i)=>({id:`${i+1}`,title:["夏季连衣裙","护肤成分解析","网红零食开箱","蓝牙耳机测评","北欧风家居","瑜伽服穿搭","口红试色","智能手表评测","秋季卫衣新品","香水礼盒开箱"][i%10],category:categories[(i%6)+1].n,type:types[(i%7)+1],views:(Math.random()*5+0.5).toFixed(1),gradient:["from-pink-200 to-rose-300","from-purple-200 to-violet-300","from-amber-200 to-orange-300","from-slate-200 to-gray-300","from-emerald-200 to-teal-300","from-blue-200 to-cyan-300"][i%6]}));

export default function TemplatesPage() {
  const [cat,setCat]=useState("all");const [tp,setTp]=useState("全部");const [s,setS]=useState("");
  const f=mock.filter(t=>(cat==="all"||t.category===categories.find(c=>c.s===cat)?.n)&&(tp==="全部"||t.type===tp)&&(!s||t.title.includes(s)));
  return (
    <div className="min-h-screen bg-background">
      <div className="border-b bg-card"><div className="container mx-auto px-4 py-12">
        <motion.div initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} className="max-w-3xl">
          <Badge variant="secondary" className="mb-3 gap-1.5"><TrendingUp className="h-3 w-3"/>电商模板库</Badge>
          <h1 className="text-3xl md:text-4xl font-bold mb-3">精选电商视频模板</h1>
          <p className="text-muted-foreground">覆盖服饰、美妆、食品、3C、家居等全品类</p>
        </motion.div>
        <div className="mt-8 relative max-w-md"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/><Input className="pl-10" placeholder="搜索模板..." value={s} onChange={e=>setS(e.target.value)}/></div>
      </div></div>
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-wrap items-center gap-2 mb-6">{categories.map(c=>(<button key={c.s} onClick={()=>setCat(c.s)} className={cn("px-4 py-2 text-sm font-medium rounded-full transition-all",cat===c.s?"bg-primary text-primary-foreground":"bg-secondary text-muted-foreground hover:text-foreground")}>{c.n}</button>))}</div>
        <div className="flex flex-wrap items-center gap-2 mb-8">{types.map(t=>(<button key={t} onClick={()=>setTp(t)} className={cn("px-3 py-1.5 text-xs rounded-lg border",tp===t?"border-primary text-primary bg-accent":"border-border text-muted-foreground")}>{t}</button>))}</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {f.map((t,i)=>(<motion.div key={t.id} initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{delay:i*0.03}}>
            <Link href={`/templates/${t.id}`}><div className="group rounded-xl border bg-card overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all">
              <div className={`relative aspect-video bg-gradient-to-br ${t.gradient} flex items-center justify-center`}>
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/30"><div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90"><Play className="h-5 w-5 fill-foreground ml-0.5"/></div></div>
                <span className="text-2xl font-bold text-white/60">{t.category.slice(0,2)}</span>
              </div>
              <div className="p-4"><Badge variant="secondary" className="text-xs mb-2">{t.type}</Badge><h3 className="font-medium text-sm mb-2">{t.title}</h3><div className="flex items-center gap-1 text-xs text-muted-foreground"><Eye className="h-3 w-3"/>{t.views}万次</div></div>
            </div></Link>
          </motion.div>))}
        </div>
      </div>
    </div>
  );
}
