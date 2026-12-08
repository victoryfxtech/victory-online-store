import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<{ updated?: string; error?: string }> }) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin");
  if (user.app_metadata?.role !== "admin") redirect("/");

  const [sellersResult, productsResult] = await Promise.all([
    supabase.from("seller_profiles").select("id,user_id,business_name,phone,state,city,status,created_at").order("created_at", { ascending: false }).limit(100),
    supabase.from("products").select("id,name,category,price,stock,status,admin_note,created_at,seller_id").order("created_at", { ascending: false }).limit(100)
  ]);

  const sellers = sellersResult.data || [];
  const products = productsResult.data || [];
  const errors = [sellersResult.error?.message, productsResult.error?.message].filter(Boolean);

  return <main className="container">
    <div className="eyebrow">Victory Online Store · Administration</div>
    <h1>Admin dashboard</h1>
    <p className="muted">Review seller applications and moderate product listings. Changes are checked against your signed-in admin session.</p>
    {params.updated === "1" && <div className="notice" role="status">Your review decision was saved.</div>}
    {params.error && <div className="notice" role="alert">{params.error}</div>}
    {errors.length > 0 && <div className="notice" role="alert">Some records could not be loaded: {errors.join(" · ")}. Confirm the admin RLS policies have been applied in Supabase.</div>}

    <div className="adminstats">
      <div className="panel"><span className="muted">Seller applications</span><strong>{sellers.length}</strong></div>
      <div className="panel"><span className="muted">Pending sellers</span><strong>{sellers.filter((s:any) => s.status === "pending").length}</strong></div>
      <div className="panel"><span className="muted">Product listings</span><strong>{products.length}</strong></div>
      <div className="panel"><span className="muted">Pending products</span><strong>{products.filter((p:any) => p.status === "pending").length}</strong></div>
    </div>

    <section className="panel">
      <div className="sectionhead"><div><div className="eyebrow">Marketplace trust</div><h2>Seller applications</h2></div></div>
      {!sellers.length ? <p className="empty">No seller applications found.</p> : <div className="tablewrap"><table><thead><tr><th>Business</th><th>Location</th><th>Contact</th><th>Status</th><th>Review</th></tr></thead><tbody>
        {sellers.map((seller:any) => <tr key={seller.id}>
          <td><strong>{seller.business_name}</strong><div className="muted">{seller.user_id}</div></td>
          <td>{[seller.city, seller.state].filter(Boolean).join(", ") || "—"}</td>
          <td>{seller.phone || "—"}</td><td><span className="tag">{seller.status}</span></td>
          <td><form action="/api/admin/review" method="post" className="reviewform"><input type="hidden" name="kind" value="seller"/><input type="hidden" name="id" value={seller.id}/><button className="button small" name="decision" value="approved" disabled={seller.status === "approved"}>Approve</button><button className="button secondary small" name="decision" value="rejected" disabled={seller.status === "rejected"}>Reject</button></form></td>
        </tr>)}
      </tbody></table></div>}
    </section>

    <section className="panel">
      <div className="sectionhead"><div><div className="eyebrow">Listing moderation</div><h2>Product submissions</h2></div><Link href="/shop">View public shop →</Link></div>
      {!products.length ? <p className="empty">No product submissions found.</p> : <div className="tablewrap"><table><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Review</th></tr></thead><tbody>
        {products.map((product:any) => <tr key={product.id}>
          <td><strong>{product.name}</strong>{product.admin_note && <div className="muted">Note: {product.admin_note}</div>}<div className="muted">Seller: {product.seller_id}</div></td>
          <td>{product.category}</td><td>₦{Number(product.price).toLocaleString("en-NG")}</td><td>{product.stock}</td><td><span className="tag">{product.status}</span></td>
          <td><form action="/api/admin/review" method="post" className="reviewform"><input type="hidden" name="kind" value="product"/><input type="hidden" name="id" value={product.id}/><button className="button small" name="decision" value="approved" disabled={product.status === "approved"}>Approve</button><button className="button secondary small" name="decision" value="rejected" disabled={product.status === "rejected"}>Reject</button></form></td>
        </tr>)}
      </tbody></table></div>}
    </section>
    <p className="muted">Signed in as {user.email}. <Link href="/">Return to storefront</Link>.</p>
  </main>;
}
