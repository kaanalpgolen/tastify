-- Tastify – Supabase şeması (SQL Editor'de çalıştır). Satır Düzeyi Güvenlik (RLS) açık.
-- Kimlik doğrulama: Supabase Auth (e-posta/şifre). Kullanıcı adı "@handle" → e-posta "handle@tastify.app".
-- ŞİFRELER FRONTEND KODUNDA YOKTUR; yalnızca Supabase Auth'ta bcrypt özeti olarak durur.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  handle text unique not null check (handle ~ '^[a-z0-9_]{2,30}$'),
  name text not null default '',
  avatar text not null default '',
  bio text not null default '',
  crew boolean not null default false,     -- CREW etiketi (yalnızca sunucu tarafında verilir)
  pro boolean not null default false,      -- PRO yetkisi (3D kütüphane)
  created_at timestamptz not null default now()
);

create table if not exists public.activities (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  handle text not null,
  data jsonb not null,                      -- {verb,type,title,subtitle,image,rating,...}
  created_at timestamptz not null default now()
);
create index if not exists activities_created_idx on public.activities (created_at desc);

create table if not exists public.public_libraries (   -- eşleşme için herkese açık özet (kapak url'leri, puan, tür)
  user_id uuid primary key references auth.users(id) on delete cascade,
  handle text not null,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.friendships (
  id bigint generated always as identity primary key,
  requester text not null references public.profiles(handle) on delete cascade,
  addressee text not null references public.profiles(handle) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted')),
  created_at timestamptz not null default now(),
  unique (requester, addressee),
  check (requester <> addressee)
);

alter table public.profiles enable row level security;
alter table public.friendships enable row level security;
alter table public.activities enable row level security;
alter table public.public_libraries enable row level security;

-- Giriş yapmış herkes okuyabilir; yalnızca kendi satırını yazabilir.
create policy "profiles_read" on public.profiles for select to authenticated using (true);
create policy "profiles_update_own" on public.profiles for update to authenticated using (auth.uid() = id)
  with check (auth.uid() = id and crew = (select crew from public.profiles where id = auth.uid()) and pro = (select pro from public.profiles where id = auth.uid()));
create policy "activities_read" on public.activities for select to authenticated using (true);
create policy "activities_insert_own" on public.activities for insert to authenticated with check (auth.uid() = user_id);
create policy "libs_read" on public.public_libraries for select to authenticated using (true);
create policy "libs_insert_own" on public.public_libraries for insert to authenticated with check (auth.uid() = user_id);
create policy "libs_update_own" on public.public_libraries for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Arkadaşlık: yalnızca taraflar görür; istek yalnızca kendi adına atılır; kabulü yalnızca alan yapar; iki taraf da silebilir.
create or replace function public.my_handle() returns text language sql stable security definer set search_path = public as $$ select handle from public.profiles where id = auth.uid() $$;
create policy "friends_read" on public.friendships for select to authenticated using (requester = public.my_handle() or addressee = public.my_handle());
create policy "friends_request" on public.friendships for insert to authenticated with check (requester = public.my_handle() and status = 'pending');
create policy "friends_accept" on public.friendships for update to authenticated using (addressee = public.my_handle()) with check (addressee = public.my_handle() and status = 'accepted');
create policy "friends_delete" on public.friendships for delete to authenticated using (requester = public.my_handle() or addressee = public.my_handle());

-- Yeni kullanıcı kaydolunca profil satırı aç
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, handle, name) values (new.id, split_part(new.email, '@', 1), split_part(new.email, '@', 1));
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ============ DEMO HESAPLARI (yalnızca geliştirme; şifre SQL'de, frontend'de değil) ============
-- Üretimde bu bloğu silin ya da şifreleri Dashboard > Authentication > Users üzerinden belirleyin.
do $$
declare h text; uid uuid;
begin
  foreach h in array array['spidey','efe','toprak'] loop
    if not exists (select 1 from auth.users where email = h || '@tastify.app') then
      uid := gen_random_uuid();
      insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token)
      values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', h || '@tastify.app', crypt('admin123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
      insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
      values (gen_random_uuid(), uid, uid::text, jsonb_build_object('sub', uid::text, 'email', h || '@tastify.app'), 'email', now(), now(), now());
    end if;
  end loop;
  update public.profiles set crew = true, pro = true, name = case handle when 'spidey' then 'Kaan Alp' when 'efe' then 'İsmail Efe' else 'Toprak Ay' end where handle in ('spidey','efe','toprak');
end $$;
