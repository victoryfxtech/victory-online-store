import Link from "next/link";
import { createClient } from "@/lib/supabase-server";

export default async function Seller({ searchParams }: { searchParams: Promise<{ submitted?: string }> }) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return <main className="container"><div className="panel"><h1>Become a Victory seller</h1><p>Create an account or sign in before submitting your seller application.</p><Link className="button" href="/login">Sign in / Register</Link></div></main>;

  const { data: profile, error } = await supabase.from("seller_profiles").select("*").eq("user_id", user.id).maybeSingle();

  return <main className="container">
    <div className="eyebrow">Seller centre</div><h1>Sell on Victory</h1>
    <p className="muted">Your seller account and products are reviewed to protect buyers.</p>
    {params.submitted === "1" && <div className="notice">Your seller application has been submitted successfully. You can check its review status below.</div>}
    {error && <div className="notice">We could not load your application: {error.message}</div>}
    <div className="notice">Products are not published automatically. Every new listing starts as pending and must be approved by a Victory administrator before buyers can see it.</div>
    {profile?.status === "approved" ? <div className="panel"><span className="tag">Seller approved</span><h2>{profile.business_name}</h2><p>You can now submit products for review.</p><Link className="button" href="/seller/products">Open seller dashboard</Link></div> :
      <>
        {profile && <div className="panel"><span className="tag">Application: {profile.status}</span><h2>{profile.business_name}</h2><p className="muted">Your seller application is awaiting admin review. You can update your details while it is pending.</p></div>}
        <form className="panel formgrid" action="/api/seller/apply" method="post">
          <h2 className="wide">Seller application</h2>
          <div className="field"><label htmlFor="business_name">Business / seller name</label><input id="business_name" name="business_name" required defaultValue={profile?.business_name || ""}/></div>
          <div className="field"><label htmlFor="phone">Phone number</label><input id="phone" name="phone" required placeholder="+234..." defaultValue={profile?.phone || ""}/></div>
          <div className="field"><label htmlFor="state">State</label><input id="state" name="state" required placeholder="Rivers" defaultValue={profile?.state || ""}/></div>
          <div className="field"><label htmlFor="city">City</label><input id="city" name="city" required placeholder="Port Harcourt" defaultValue={profile?.city || ""}/></div>
          <div className="field wide"><label htmlFor="address">Business address</label><textarea id="address" name="address" required defaultValue={profile?.address || ""}/></div>
          <button className="button wide">Submit seller application</button>
        </form>
      </>}
  </main>;
}
