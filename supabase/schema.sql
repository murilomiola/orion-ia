-- Execute no SQL Editor do seu projeto Supabase.
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text,
 plan text not null default 'free' check (plan in ('free','pro','ultra')),
 credits integer not null default 30 check (credits >= 0),
 created_at timestamptz not null default now()
);
create table if not exists public.chats (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 title text not null default 'Nova conversa',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.messages (
 id uuid primary key default gen_random_uuid(),
 chat_id uuid not null references public.chats(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null check (role in ('user','assistant')),
 content text not null,
 created_at timestamptz not null default now()
);
create index if not exists chats_user_updated_idx on public.chats(user_id,updated_at desc);
create index if not exists messages_chat_created_idx on public.messages(chat_id,created_at);
alter table public.profiles enable row level security;
alter table public.chats enable row level security;
alter table public.messages enable row level security;
create policy "profile owner reads" on public.profiles for select using (auth.uid()=id);
create policy "profile owner updates safe fields" on public.profiles for update using (auth.uid()=id) with check (auth.uid()=id);
create policy "profile owner creates" on public.profiles for insert with check (auth.uid()=id);
create policy "chat owner all" on public.chats for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "message owner all" on public.messages for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into public.profiles(id,full_name) values(new.id,coalesce(new.raw_user_meta_data->>'full_name',''));
 return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();
-- IMPORTANTE: em produção, não permita ao cliente alterar plan/credits diretamente.
-- Substitua a policy de UPDATE de profiles por RPCs/ações de servidor restritas
-- ou remova-a e faça atualizações administrativas com service role no backend.
