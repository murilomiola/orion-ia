import { NextResponse } from "next/server";
import OpenAI from "openai";
import { createClient } from "@/lib/supabase/server";
import { PLANS, normalizePlan } from "@/lib/plans";

export async function POST(req:Request){
 try{
  const supabase=await createClient();
  const {data:{user},error:authError}=await supabase.auth.getUser();
  if(authError||!user)return NextResponse.json({error:"Faça login para conversar com a ORION."},{status:401});
  if(!process.env.OPENAI_API_KEY)return NextResponse.json({error:"A API de IA ainda não foi configurada. Adicione OPENAI_API_KEY ao ambiente."},{status:503});
  const {messages}=await req.json();
  if(!Array.isArray(messages)||messages.length===0)return NextResponse.json({error:"Envie uma mensagem válida."},{status:400});
  const {data:profile}=await supabase.from("profiles").select("plan,credits").eq("id",user.id).single();
  const plan=normalizePlan(profile?.plan);const credits=profile?.credits??PLANS.free.monthlyCredits;
  if(credits<=0)return NextResponse.json({error:"Seus créditos acabaram. Conheça os planos para continuar."},{status:402});
  const client=new OpenAI({apiKey:process.env.OPENAI_API_KEY});
  const completion=await client.chat.completions.create({
   model:process.env.OPENAI_MODEL||"gpt-4.1-mini",
   messages:[{role:"system",content:"Você é a ORION, uma assistente de inteligência artificial útil, clara, cuidadosa e natural. Responda em português brasileiro quando o usuário escrever em português. Seja honesta sobre limitações e não afirme ter executado ações que não executou."},...messages.slice(-20).map((m:any)=>({role:m.role==="assistant"?"assistant" as const:"user" as const,content:String(m.content).slice(0,12000)}))],
   temperature:0.7
  });
  const answer=completion.choices[0]?.message?.content||"Não consegui gerar uma resposta.";
  const newCredits=Math.max(0,credits-1);
  await supabase.from("profiles").update({credits:newCredits}).eq("id",user.id);
  return NextResponse.json({answer,credits:newCredits,plan});
 }catch(e:any){return NextResponse.json({error:e.message||"Erro interno ao conversar com a ORION."},{status:500});}
}