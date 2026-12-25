import {NextResponse} from "next/server";
import Stripe from "stripe";
import {createClient as createSupabase} from "@supabase/supabase-js";
export async function POST(req:Request){
 const secret=process.env.STRIPE_SECRET_KEY,webhookSecret=process.env.STRIPE_WEBHOOK_SECRET;
 if(!secret||!webhookSecret)return NextResponse.json({error:"Webhook não configurado."},{status:503});
 const stripe=new Stripe(secret);const signature=req.headers.get("stripe-signature");
 if(!signature)return NextResponse.json({error:"Assinatura ausente."},{status:400});
 let event:Stripe.Event;
 try{event=stripe.webhooks.constructEvent(await req.text(),signature,webhookSecret);}
 catch{return NextResponse.json({error:"Assinatura inválida."},{status:400});}
 if(event.type==="checkout.session.completed"){
  const session=event.data.object as Stripe.Checkout.Session;
  const userId=session.metadata?.user_id;const plan=session.metadata?.plan;
  if(userId&&(plan==="pro"||plan==="ultra")){
   const db=createSupabase(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SERVICE_ROLE_KEY!);
   await db.from("profiles").update({plan,credits:plan==="pro"?1200:4000}).eq("id",userId);
  }
 }
 return NextResponse.json({received:true});
}