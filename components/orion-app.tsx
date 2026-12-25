"use client";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { PLANS, normalizePlan, type Plan } from "@/lib/plans";
import { Bot, Plus, MessageSquare, Image, Video, Code2, Globe, FileText, Search, Settings, Crown, Menu, X, Send, Sparkles, LogOut, User, Trash2, ArrowUpRight, Zap, Paperclip, PanelLeftClose } from "lucide-react";

type Chat = {id:string;title:string;updated_at:string};
type Message = {id?:string;role:"user"|"assistant";content:string};
type Tool = "chat"|"image"|"video"|"code"|"web"|"docs";

const tools:{id:Tool;label:string;desc:string;icon:any}[]=[
 {id:"chat",label:"ORION Chat",desc:"Converse, tire dúvidas e resolva problemas.",icon:Bot},
 {id:"image",label:"ORION Image",desc:"Crie imagens a partir de ideias.",icon:Image},
 {id:"video",label:"ORION Video",desc:"Planeje e gere vídeos com IA.",icon:Video},
 {id:"code",label:"ORION Code",desc:"Escreva, explique e corrija códigos.",icon:Code2},
 {id:"web",label:"ORION Search",desc:"Pesquise e organize informações.",icon:Globe},
 {id:"docs",label:"ORION Docs",desc:"Trabalhe com textos e documentos.",icon:FileText}
];

export default function OrionApp(){
 const supabase=useMemo(()=>createClient(),[]);
 const [session,setSession]=useState<any>(null),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[name,setName]=useState("");
 const [authMode,setAuthMode]=useState<"login"|"signup">("login"),[authBusy,setAuthBusy]=useState(false),[authError,setAuthError]=useState("");
 const [chats,setChats]=useState<Chat[]>([]),[chatId,setChatId]=useState<string|null>(null),[messages,setMessages]=useState<Message[]>([]);
 const [input,setInput]=useState(""),[busy,setBusy]=useState(false),[tool,setTool]=useState<Tool>("chat"),[sidebar,setSidebar]=useState(true);
 const [plan,setPlan]=useState<Plan>("free"),[credits,setCredits]=useState(30),[notice,setNotice]=useState("");
 const [showPlans,setShowPlans]=useState(false),[showProfile,setShowProfile]=useState(false);

 useEffect(()=>{supabase.auth.getSession().then(({data})=>setSession(data.session));const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s));return()=>subscription.unsubscribe();},[supabase]);
 useEffect(()=>{if(session?.user)loadAccount();},[session]);
 async function loadAccount(){
   const [{data:profile},{data:chatRows}]=await Promise.all([
     supabase.from("profiles").select("plan,credits").eq("id",session.user.id).maybeSingle(),
     supabase.from("chats").select("id,title,updated_at").order("updated_at",{ascending:false}).limit(50)
   ]);
   setPlan(normalizePlan(profile?.plan));setCredits(profile?.credits??30);setChats(chatRows??[]);
   if(!chatId && chatRows?.[0]) openChat(chatRows[0].id);
 }
 async function openChat(id:string){
   setChatId(id);const {data}=await supabase.from("messages").select("id,role,content").eq("chat_id",id).order("created_at");
   setMessages((data??[]) as Message[]);setTool("chat");
 }
 async function newChat(){
   const {data,error}=await supabase.from("chats").insert({user_id:session.user.id,title:"Nova conversa"}).select("id,title,updated_at").single();
   if(error){setNotice(error.message);return;}setChats(c=>[data,...c]);setChatId(data.id);setMessages([]);setTool("chat");
 }
 async function authenticate(e:React.FormEvent){
   e.preventDefault();setAuthBusy(true);setAuthError("");
   const result=authMode==="signup"
    ? await supabase.auth.signUp({email,password,options:{data:{full_name:name}}})
    : await supabase.auth.signInWithPassword({email,password});
   if(result.error)setAuthError(result.error.message);
   else if(authMode==="signup"&&!result.data.session)setAuthError("Cadastro criado! Confira seu e-mail para confirmar a conta.");
   setAuthBusy(false);
 }
 async function sendMessage(e?:React.FormEvent){
   e?.preventDefault();const prompt=input.trim();if(!prompt||busy)return;
   let id=chatId;
   if(!id){const {data,error}=await supabase.from("chats").insert({user_id:session.user.id,title:prompt.slice(0,48)}).select("id,title,updated_at").single();if(error){setNotice(error.message);return;}id=data.id;setChatId(id);setChats(c=>[data,...c]);}
   const next=[...messages,{role:"user" as const,content:prompt}];setMessages(next);setInput("");setBusy(true);
   const {error:saveError}=await supabase.from("messages").insert({chat_id:id,user_id:session.user.id,role:"user",content:prompt});
   if(saveError){setNotice(saveError.message);setBusy(false);return;}
   try{
     const res=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chatId:id,messages:next})});
     const body=await res.json();if(!res.ok)throw new Error(body.error||"Não foi possível obter uma resposta.");
     const answer=body.answer as string;setMessages(m=>[...m,{role:"assistant",content:answer}]);setCredits(body.credits??credits);
     await supabase.from("messages").insert({chat_id:id,user_id:session.user.id,role:"assistant",content:answer});
     await supabase.from("chats").update({title:prompt.slice(0,48),updated_at:new Date().toISOString()}).eq("id",id);
     setChats(c=>c.map(x=>x.id===id?{...x,title:prompt.slice(0,48),updated_at:new Date().toISOString()}:x).sort((a,b)=>b.updated_at.localeCompare(a.updated_at)));
   }catch(err:any){setMessages(m=>[...m,{role:"assistant",content:`Não consegui concluir: ${err.message}`}]);}
   finally{setBusy(false);}
 }
 async function deleteChat(id:string){await supabase.from("chats").delete().eq("id",id);setChats(c=>c.filter(x=>x.id!==id));if(chatId===id){setChatId(null);setMessages([]);}}
 async function logout(){await supabase.auth.signOut();setSession(null);}
 async function checkout(target:"pro"|"ultra"){
   const res=await fetch("/api/checkout",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({plan:target})});
   const data=await res.json();if(data.url)window.location.href=data.url;else setNotice(data.error||"Configure o pagamento para ativar este plano.");
 }
 if(!session)return <main className="auth-screen"><div className="auth-glow"/><div className="auth-card"><div className="brand large"><span className="brand-mark"><Sparkles size={22}/></span><span>ORION<span className="blue"> IA</span></span></div><p className="eyebrow">O FUTURO DA INTELIGÊNCIA COMEÇA AQUI</p><h1>{authMode==="login"?"Entre na sua conta":"Crie sua conta"}</h1><p className="muted">Seu espaço para conversar, criar e construir.</p><form onSubmit={authenticate} className="auth-form">{authMode==="signup"&&<label>Nome<input value={name} onChange={e=>setName(e.target.value)} placeholder="Como podemos te chamar?" required/></label>}<label>E-mail<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="voce@email.com" required/></label><label>Senha<input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Sua senha" minLength={6} required/></label>{authError&&<div className="error">{authError}</div>}<button className="primary full" disabled={authBusy}>{authBusy?"Aguarde...":authMode==="login"?"Entrar na ORION":"Criar conta"}<ArrowUpRight size={17}/></button></form><p className="switch-auth">{authMode==="login"?"Ainda não tem conta?":"Já tem uma conta?"} <button onClick={()=>{setAuthMode(authMode==="login"?"signup":"login");setAuthError("");}}>{authMode==="login"?"Cadastre-se":"Entrar"}</button></p><div className="auth-foot">Ao continuar, você concorda com os termos e a política de privacidade.</div></div></main>;

 const selected=tools.find(t=>t.id===tool)!;
 return <main className="app-shell">
  <aside className={`sidebar ${sidebar?"":"closed"}`}>
   <div className="side-top"><div className="brand"><span className="brand-mark"><Sparkles size={18}/></span><span>ORION<span className="blue"> IA</span></span></div><button className="icon-btn mobile-only" onClick={()=>setSidebar(false)}><X/></button></div>
   <button className="new-chat" onClick={newChat}><Plus size={17}/> Nova conversa</button>
   <div className="side-label">WORKSPACE</div>
   <nav className="tool-nav">{tools.map(t=><button key={t.id} className={tool===t.id?"nav-item active":"nav-item"} onClick={()=>{setTool(t.id);setMessages([]);setChatId(null);}}><t.icon size={17}/>{t.label}{t.id!=="chat"&&<span className="soon">BETA</span>}</button>)}</nav>
   <div className="side-label history-label">RECENTES</div>
   <div className="chat-list">{chats.map(c=><div className={`chat-row ${chatId===c.id?"chosen":""}`} key={c.id}><button onClick={()=>openChat(c.id)}><MessageSquare size={15}/><span>{c.title}</span></button><button className="delete-chat" title="Excluir conversa" onClick={()=>deleteChat(c.id)}><Trash2 size={14}/></button></div>)}</div>
   <div className="side-bottom"><div className="usage"><div className="usage-line"><span>Seu plano</span><b>{PLANS[plan].name}</b></div><div className="usage-line"><span>Créditos disponíveis</span><b>{credits}</b></div><div className="usage-bar"><i style={{width:`${Math.min(100,credits/PLANS[plan].monthlyCredits*100)}%`}}/></div><button onClick={()=>setShowPlans(true)}>Conhecer planos <ArrowUpRight size={14}/></button></div><button className="profile-row" onClick={()=>setShowProfile(!showProfile)}><div className="avatar"><User size={17}/></div><span>{session.user.user_metadata?.full_name||session.user.email}</span><Settings size={16}/></button>{showProfile&&<div className="profile-pop"><span>{session.user.email}</span><button onClick={logout}><LogOut size={15}/> Sair da conta</button></div>}</div>
  </aside>
  <section className="main-area">
   <header className="topbar"><div className="top-left"><button className="icon-btn" onClick={()=>setSidebar(!sidebar)}><Menu size={19}/></button><span className="crumb">Workspace <b>/</b> {selected.label}</span></div><div className="top-right"><span className="plan-pill"><Crown size={13}/>{PLANS[plan].name}</span><button className="upgrade-btn" onClick={()=>setShowPlans(true)}>Fazer upgrade <Zap size={14}/></button></div></header>
   {notice&&<div className="notice" onClick={()=>setNotice("")}>{notice} <button>×</button></div>}
   {tool==="chat"?<div className="chat-view">
    {messages.length===0?<div className="welcome"><div className="welcome-icon"><Sparkles size={25}/></div><p className="eyebrow">SUA INTELIGÊNCIA, SEM LIMITES</p><h1>Olá! O que vamos<br/><span>criar hoje?</span></h1><p className="muted">Eu sou a ORION. Transforme suas ideias em possibilidades.</p><div className="suggestions">{["Crie um site moderno para minha marca","Me ajude a desenvolver um projeto","Explique um assunto de forma simples","Crie um roteiro para um vídeo"].map((s,i)=><button key={s} onClick={()=>setInput(s)}><span>{["✦","⌘","◈","▶"][i]}</span>{s}<ArrowUpRight size={14}/></button>)}</div></div>:<div className="messages">{messages.map((m,i)=><div className={`message ${m.role}`} key={i}><div className="message-avatar">{m.role==="assistant"?<Sparkles size={16}/>:<User size={16}/>}</div><div className="message-content"><b>{m.role==="assistant"?"ORION":"Você"}</b><p>{m.content}</p></div></div>)}{busy&&<div className="message assistant"><div className="message-avatar"><Sparkles size={16}/></div><div className="typing"><i/><i/><i/> ORION está pensando...</div></div>}</div>}
    <div className="composer-wrap"><form className="composer" onSubmit={sendMessage}><textarea value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMessage();}}} placeholder="Pergunte qualquer coisa à ORION..." rows={1}/><div className="composer-bottom"><span><Paperclip size={14}/> Em breve: anexos</span><button className="send-btn" disabled={!input.trim()||busy}><Send size={17}/></button></div></form><p className="disclaimer">A ORION pode cometer erros. Verifique informações importantes.</p></div>
   </div>:<div className="tool-page"><div className="tool-hero"><div className="tool-icon"><selected.icon size={24}/></div><span className="eyebrow">ORION WORKSPACE</span><h1>{selected.label}</h1><p>{selected.desc}</p></div><div className="integration-card"><div className="integration-status"><span className="status-dot"/> MÓDULO PREPARADO</div><h2>Seu próximo projeto começa aqui.</h2><p>Esta área já está integrada à experiência ORION. Para gerar conteúdo real, conecte um provedor especializado nas configurações do projeto. Não exibiremos resultados falsos.</p><div className="integration-note"><Sparkles size={18}/><span>Conecte uma API de geração para ativar este módulo.</span></div><button className="primary" onClick={()=>setNotice("Configure a API correspondente no servidor para ativar esta ferramenta.")}>Ver configuração <ArrowUpRight size={16}/></button></div></div>}
  </section>
  {showPlans&&<div className="modal-backdrop" onClick={()=>setShowPlans(false)}><div className="plans-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setShowPlans(false)}><X/></button><span className="eyebrow">ESCOLHA SUA EXPERIÊNCIA</span><h2>Mais possibilidades com a ORION.</h2><div className="plan-grid">{(["free","pro","ultra"] as Plan[]).map(p=><div className={`plan-card ${p===plan?"current":p==="pro"?"featured":""}`} key={p}><span className="plan-name">{PLANS[p].name}</span><h3>{p==="free"?"Grátis":p==="pro"?"R$ 29,90":"R$ 59,90"}<small>{p==="free"?"":"/ mês"}</small></h3><p>{PLANS[p].monthlyCredits.toLocaleString("pt-BR")} créditos/mês</p><ul><li>Chat com IA</li><li>Histórico de conversas</li><li>{p==="free"?"Uso limitado":p==="pro"?"Mais capacidade e prioridade":"Limites ampliados e prioridade"}</li></ul>{p==="free"?<button className="secondary" disabled>Plano atual ou gratuito</button>:<button className="primary" onClick={()=>checkout(p)}>Assinar {PLANS[p].name}</button>}</div>)}</div><p className="modal-foot">Os pagamentos ficam indisponíveis até configurar o gateway e os preços no ambiente.</p></div></div>}
 </main>;
}