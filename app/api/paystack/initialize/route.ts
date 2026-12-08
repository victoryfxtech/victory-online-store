import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase-server";
export async function POST(req:Request){
 const supabase=await createClient(); const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:"Sign in required"},{status:401});
 const {order_id}=await req.json();
 const {data:order,error}=await supabase.from("orders").select("id,total_amount,status").eq("id",order_id).eq("buyer_id",user.id).single();
 if(error||!order||order.status!=="awaiting_payment")return NextResponse.json({error:"Order cannot be paid"},{status:400});
 if(!process.env.PAYSTACK_SECRET_KEY||!process.env.NEXT_PUBLIC_SITE_URL)return NextResponse.json({error:"Payment provider is not configured."},{status:503});
 const amount=Math.round(Number(order.total_amount)*100);
 const init=await fetch("https://api.paystack.co/transaction/initialize",{method:"POST",headers:{Authorization:`Bearer ${process.env.PAYSTACK_SECRET_KEY}`,"Content-Type":"application/json"},body:JSON.stringify({email:user.email,amount,currency:"NGN",reference:`VOS-${order.id}-${Date.now()}`,callback_url:`${process.env.NEXT_PUBLIC_SITE_URL}/api/paystack/verify`,metadata:{order_id:order.id,buyer_id:user.id}})});
 const payload=await init.json(); if(!init.ok||!payload.status)return NextResponse.json({error:payload.message||"Payment initialization failed"},{status:502});
 await supabase.from("payments").insert({order_id:order.id,provider:"paystack",reference:payload.data.reference,amount:order.total_amount,status:"pending"});
 return NextResponse.json({authorization_url:payload.data.authorization_url,reference:payload.data.reference});
}