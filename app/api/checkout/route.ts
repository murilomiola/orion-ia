import {NextResponse} from "next/server";
import Stripe from "stripe";
import {createClient} from "@/lib/supabase/server";
export async function POST(req:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:"Faça login primeiro."},{status:401});
 if(!process.env.STRIPE_SECRET_KEY)return NextResponse.json({error:"Pagamentos ainda não configurados. Adicione STRIPE_SECRET_KEY e os IDs de preço."},{status:503});
 const {plan}=await req.json();const priceId=plan==="pro"?process.env.STRIPE_PRO_PRICE_ID:plan==="ultra"?process.env.STRIPE_ULTRA_PRICE_ID:null;
 if(!priceId)return NextResponse.json({error:"ID de preço não configurado para este plano."},{status:503});
 const stripe=new Stripe(process.env.STRIPE_SECRET_KEY);
 const checkout=await stripe.checkout.sessions.create({
  mode:"subscription",line_items:[{price:priceId,quantity:1}],
  success_url:`${process.env.NEXT_PUBLIC_APP_URL}/?checkout=success`,
  cancel_url:`${process.env.NEXT_PUBLIC_APP_URL}/?checkout=cancelled`,
  client_reference_id:user.id,customer_email:user.email||undefined,
  metadata:{user_id:user.id,plan}
 });
 return NextResponse.json({url:checkout.url});
}