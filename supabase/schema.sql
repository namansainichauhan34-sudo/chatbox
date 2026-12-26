create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  full_name text,
  avatar_url text,
  bio text,
  is_online boolean not null default false,
  last_seen timestamptz,
  appearance jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles(id) on delete cascade,
  is_private boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.conversation_participants (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  unread_count integer not null default 0,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  content text,
  image_url text,
  status text not null default 'sent' check (status in ('sent','delivered','read')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.messages enable row level security;

create or replace function public.is_conversation_member(conversation_uuid uuid)
returns boolean language sql security definer stable set search_path = '' as $$
  select exists (
    select 1 from public.conversation_participants
    where conversation_id = conversation_uuid and user_id = auth.uid()
  );
$$;

drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles for select using (true);
drop policy if exists "profiles_insert" on public.profiles;
create policy "profiles_insert" on public.profiles for insert with check (id = auth.uid());
drop policy if exists "profiles_update" on public.profiles;
create policy "profiles_update" on public.profiles for update using (id = auth.uid());

drop policy if exists "conversations_select" on public.conversations;
create policy "conversations_select" on public.conversations for select
  using (public.is_conversation_member(id));
drop policy if exists "conversations_insert" on public.conversations;
create policy "conversations_insert" on public.conversations for insert
  with check (created_by = auth.uid());

drop policy if exists "participants_select" on public.conversation_participants;
create policy "participants_select" on public.conversation_participants for select
  using (public.is_conversation_member(conversation_id));
drop policy if exists "participants_insert" on public.conversation_participants;
create policy "participants_insert" on public.conversation_participants for insert
  with check (exists (
    select 1 from public.conversations
    where id = conversation_id and created_by = auth.uid()
  ));
drop policy if exists "participants_update" on public.conversation_participants;
create policy "participants_update" on public.conversation_participants for update
  using (user_id = auth.uid());
revoke update on table public.conversation_participants from anon, authenticated;
grant update (unread_count) on table public.conversation_participants to authenticated;

drop policy if exists "messages_select" on public.messages;
create policy "messages_select" on public.messages for select
  using (public.is_conversation_member(conversation_id));
drop policy if exists "messages_insert" on public.messages;
create policy "messages_insert" on public.messages for insert
  with check (sender_id = auth.uid() and public.is_conversation_member(conversation_id));
drop policy if exists "messages_delete" on public.messages;
create policy "messages_delete" on public.messages for delete
  using (sender_id = auth.uid() and public.is_conversation_member(conversation_id));
drop policy if exists "messages_update" on public.messages;
create policy "messages_update" on public.messages for update
  using (sender_id = auth.uid() and public.is_conversation_member(conversation_id))
  with check (sender_id = auth.uid() and public.is_conversation_member(conversation_id));

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, username, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    null
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'conversation_participants'
  ) then
    alter publication supabase_realtime add table public.conversation_participants;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'profiles'
  ) then
    alter publication supabase_realtime add table public.profiles;
  end if;
end
$$;

insert into storage.buckets (id, name, public)
values ('chat-images','chat-images',true), ('avatars','avatars',true), ('wallpapers','wallpapers',false)
on conflict (id) do update set public = excluded.public;

drop policy if exists "chat_images_public_read" on storage.objects;
create policy "chat_images_public_read" on storage.objects for select
  using (bucket_id = 'chat-images');
drop policy if exists "chat_images_insert" on storage.objects;
create policy "chat_images_insert" on storage.objects for insert
  with check (bucket_id = 'chat-images' and auth.uid()::text = (storage.foldername(name))[1]);
drop policy if exists "chat_images_delete" on storage.objects;
create policy "chat_images_delete" on storage.objects for delete
  using (bucket_id = 'chat-images' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read" on storage.objects for select
  using (bucket_id = 'avatars');
drop policy if exists "avatars_insert" on storage.objects;
create policy "avatars_insert" on storage.objects for insert
  with check (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
drop policy if exists "avatars_update" on storage.objects;
create policy "avatars_update" on storage.objects for update
  using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1])
  with check (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "wallpapers_owner" on storage.objects;
create policy "wallpapers_owner" on storage.objects for all
  using (bucket_id = 'wallpapers' and auth.uid()::text = (storage.foldername(name))[1])
  with check (bucket_id = 'wallpapers' and auth.uid()::text = (storage.foldername(name))[1]);
