import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";

export async function POST(req: Request) {
  const requestOrigin = new URL(req.url).origin;
  const suppliedOrigin = req.headers.get("origin");
  if (suppliedOrigin && suppliedOrigin !== requestOrigin) {
    return NextResponse.json({ error: "Cross-origin review requests are not allowed." }, { status: 403 });
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/login?next=/admin", req.url));
  if (user.app_metadata?.role !== "admin") return NextResponse.json({ error: "Administrator access required." }, { status: 403 });

  const form = await req.formData();
  const kind = String(form.get("kind") || "");
  const id = String(form.get("id") || "");
  const decision = String(form.get("decision") || "");
  if (!id || !["seller", "product"].includes(kind) || !["approved", "rejected"].includes(decision)) {
    return NextResponse.json({ error: "Invalid review request." }, { status: 400 });
  }

  const table = kind === "seller" ? "seller_profiles" : "products";
  const update = kind === "seller"
    ? { status: decision }
    : { status: decision, admin_note: decision === "rejected" ? "Please review the listing requirements and resubmit." : null, updated_at: new Date().toISOString() };
  const { error } = await supabase.from(table).update(update).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.redirect(new URL("/admin?updated=1", req.url), 303);
}
