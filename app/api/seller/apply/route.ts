import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/login", req.url));

  const form = await req.formData();
  const business_name = String(form.get("business_name") || "").trim();
  const phone = String(form.get("phone") || "").trim();
  const state = String(form.get("state") || "").trim();
  const city = String(form.get("city") || "").trim();
  const address = String(form.get("address") || "").trim();
  if (![business_name, phone, state, city, address].every(Boolean)) {
    return NextResponse.json({ error: "Please complete every seller application field." }, { status: 400 });
  }

  const { data: existing, error: lookupError } = await supabase
    .from("seller_profiles").select("id,status").eq("user_id", user.id).maybeSingle();
  if (lookupError) return NextResponse.json({ error: lookupError.message }, { status: 400 });

  if (existing?.status === "approved") {
    return NextResponse.redirect(new URL("/seller/products", req.url));
  }

  const payload = { user_id: user.id, business_name, phone, state, city, address, status: "pending" as const };
  const result = existing
    ? await supabase.from("seller_profiles").update(payload).eq("user_id", user.id)
    : await supabase.from("seller_profiles").insert(payload);

  if (result.error) return NextResponse.json({ error: result.error.message }, { status: 400 });
  return NextResponse.redirect(new URL("/seller?submitted=1", req.url));
}
