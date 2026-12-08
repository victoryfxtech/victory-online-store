import Link from "next/link";
import { createClient } from "@/lib/supabase-server";
export default async function Shop({searchParams}:{searchParams:Promise<{q?:string}>}) {
 const {q=""}=await searchParams; const supabase=await createClient();
 let query=supabase.from("products").select("id,name,price,category,city,image_url").eq("status","approved").eq("is_active",true).order("created_at",{ascending:false});
 if(q) query=query.ilike("name",`%${q}%`);
 const {data}=await query.limit(60);
 return <main className="container"><div className="sectionhead"><div><div className="eyebrow">Victory marketplace</div><h2>Shop products</h2><p className="muted">{q?`Results for “${q}”`:"Browse verified products from Nigerian sellers."}</p></div></div>{data?.length?<div className="grid">{data.map((p:any)=><article className="product" key={p.id}><div className="photo">{p.image_url?<img src={p.image_url} alt={p.name} style={{width:"100%",height:"100%",objectFit:"cover"}}/>:"📦"}</div><div className="info"><span className="tag">{p.category}</span><h3>{p.name}</h3><div className="price">₦{Number(p.price).toLocaleString("en-NG")}</div><p>📍 {p.city||"Nigeria"}</p><Link href={`/product/${p.id}`}>View product →</Link></div></article>)}</div>:<div className="panel empty">No approved products found.</div>}</main>;
}