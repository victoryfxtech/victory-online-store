import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const reference = url.searchParams.get("reference");
  if (!reference) return NextResponse.redirect(new URL("/?payment=missing", url.origin));

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(`/api/paystack/verify?reference=${reference}`)}`, url.origin));

  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return NextResponse.json({ error: "Payment provider is not configured." }, { status: 503 });
  const check = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${secret}` }, cache: "no-store"
  });
  const result = await check.json();
  if (
    !check.ok ||
    !result.status ||
    result.data?.status !== "success" ||
    result.data?.reference !== reference
  ) {
    return NextResponse.redirect(new URL("/?payment=failed", url.origin));
  }

  const payment = result.data;
  const orderId = payment.metadata?.order_id;
  const buyerId = payment.metadata?.buyer_id;
  if (!orderId || buyerId !== user.id || payment.currency !== "NGN") {
    return NextResponse.json({ error: "Payment metadata could not be matched to this account." }, { status: 400 });
  }

  const { data: order, error: orderError } = await supabase.from("orders")
    .select("id,buyer_id,total_amount,status")
    .eq("id", orderId).eq("buyer_id", user.id).single();
  if (orderError || !order || Number(payment.amount) !== Math.round(Number(order.total_amount) * 100)) {
    return NextResponse.json({ error: "Payment/order verification mismatch." }, { status: 400 });
  }

  const { data: paymentRow, error: paymentError } = await supabase.from("payments")
    .select("id,status,amount,order_id")
    .eq("reference", reference).eq("order_id", order.id).eq("provider", "paystack").single();
  if (paymentError || !paymentRow || Number(paymentRow.amount) !== Number(order.total_amount)) {
    return NextResponse.json({ error: "No matching pending payment record was found." }, { status: 400 });
  }

  if (paymentRow.status !== "success") {
    const { error: updatePaymentError } = await supabase.from("payments")
      .update({ status: "success", paid_at: new Date().toISOString() })
      .eq("id", paymentRow.id).eq("status", "pending");
    if (updatePaymentError) return NextResponse.json({ error: "Could not update payment record." }, { status: 500 });
  }
  if (order.status !== "paid") {
    const { error: updateOrderError } = await supabase.from("orders")
      .update({ status: "paid", payment_method: "paystack" })
      .eq("id", order.id).eq("buyer_id", user.id).eq("status", "awaiting_payment");
    if (updateOrderError) return NextResponse.json({ error: "Payment verified, but order status update failed. Contact support with your payment reference." }, { status: 500 });
  }

  return NextResponse.redirect(new URL("/?payment=success", url.origin));
}
