import Link from "next/link";
import { createClient } from "@/lib/supabase-server";
export const revalidate = 0;
export default async function Home() {
  const supabase = await createClient();
  const { data: products } = await supabase.from("products").select("id,name,description,price,category,city,image_url").eq("status","approved").eq("is_active",true).order("created_at",{ascending:false}).limit(12);
  return <main className="container">
    <section className="hero"><div><div className="eyebrow">Nigeria's community marketplace</div><h1>Shop better.<br/>Sell smarter.</h1><p>Discover products from independent sellers across Nigeria. Choose convenient pickup stations or get your order delivered to your door.</p><form className="search" action="/shop"><input name="q" placeholder="What are you looking for today?"/><button className="button">Search products</button></form><p><Link href="/seller" style={{color:"#f4ae28",fontWeight:800}}>Start selling on Victory →</Link></p></div><div className="heroart">🛍️</div></section>
    <div className="sectionhead"><div><div className="eyebrow">Explore the marketplace</div><h2>Recently approved products</h2></div><Link href="/shop">View all →</Link></div>
    {products?.length ? <div className="grid">{products.map((p:any)=><article className="product" key={p.id}><div className="photo">{p.image_url?<img src={p.image_url} alt={p.name} style={{width:"100%",height:"100%",objectFit:"cover"}}/>:"📦"}</div><div className="info"><span className="tag">{p.category}</span><h3>{p.name}</h3><div className="price">₦{Number(p.price).toLocaleString("en-NG")}</div><p>📍 {p.city || "Nigeria"}</p><Link href={`/product/${p.id}`}>View product →</Link></div></article>)}</div>:<div className="panel empty">Products approved by the Victory team will appear here. <br/><Link href="/seller">Are you a seller? Submit your first product.</Link></div>}
    <section className="panel" style={{display:"flex",justifyContent:"space-between",gap:20,alignItems:"center",flexWrap:"wrap"}}><div><h2>Have products to sell?</h2><p className="muted">Create a seller account and reach buyers across Nigeria.</p></div><Link className="button" href="/seller">Become a seller</Link></section>
  </main>;
}