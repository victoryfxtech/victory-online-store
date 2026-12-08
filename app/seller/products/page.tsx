import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import ProductManager from "./product-manager";

export default async function SellerProductsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: seller, error: sellerError } = await supabase
    .from("seller_profiles")
    .select("id,business_name,status")
    .eq("user_id", user.id)
    .maybeSingle();

  if (sellerError) {
    return <main className="container"><div className="panel"><h1>Seller dashboard</h1><p>We could not load your seller profile. Please refresh and try again.</p><p className="muted">{sellerError.message}</p></div></main>;
  }

  if (!seller) {
    return <main className="container"><div className="panel"><div className="eyebrow">Seller centre</div><h1>Apply to become a seller</h1><p>You need to submit a seller application before adding products.</p><Link className="button" href="/seller">Open seller application</Link></div></main>;
  }

  if (seller.status !== "approved") {
    return <main className="container"><div className="eyebrow">Seller centre</div><h1>{seller.business_name}</h1><div className="panel"><span className="tag">Application: {seller.status}</span><h2>Your seller application is being reviewed</h2><p className="muted">You can add products after the Victory Online Store admin approves your seller account. Product listings will also require separate approval before they appear publicly.</p><Link href="/seller">View application</Link></div></main>;
  }

  const { data: products, error } = await supabase
    .from("products")
    .select("id,name,category,price,stock,status,created_at,admin_note")
    .eq("seller_id", seller.id)
    .order("created_at", { ascending: false });

  return <main className="container">
    <div className="eyebrow">Seller centre</div>
    <h1>{seller.business_name}</h1>
    <p className="muted">Add products and track their review status. Only admin-approved products are visible to shoppers.</p>
    <div className="notice">New products are submitted as pending. Do not advertise a listing as available on Victory until it has been approved.</div>
    <ProductManager sellerId={seller.id} initialProducts={products || []} loadError={error?.message || ""} />
  </main>;
}
