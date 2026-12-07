-- GFHS : schéma initial
-- Principes de protection des données (loi béninoise, Code du numérique, livre V ; APDP) :
--   * les données publiques d'un prestataire (nom affiché, métier, ville, tarif) sont séparées
--     des données privées (pièce d'identité, numéro de versement) ;
--   * chaque table a la RLS activée : un utilisateur ne lit que ce qui le concerne ;
--   * les paiements ne sont écrits que par le serveur (clé secrète), jamais par le navigateur.


-- ---------------------------------------------------------------- Profils
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'client' check (role in ('client', 'provider', 'admin')),
  full_name text not null default '',
  phone text not null default '',
  city text,
  consent_at timestamptz,            -- date d'acceptation de la politique de confidentialité
  marketing_opt_in boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.categories (
  slug text primary key,
  name text not null,
  icon text not null default 'tool',
  sort int not null default 0
);

create table public.provider_profiles (
  id uuid primary key references public.profiles (id) on delete cascade,
  display_name text not null,
  category text not null references public.categories (slug),
  city text not null,
  zones text not null default '',
  price_from int not null check (price_from >= 0),
  experience_years int not null default 0 check (experience_years between 0 and 70),
  bio text not null default '',
  available boolean not null default true,
  verification_status text not null default 'none'
    check (verification_status in ('none', 'pending', 'verified', 'rejected')),
  rating_avg numeric(2, 1) not null default 0,
  rating_count int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index on public.provider_profiles (category, city) where active;

-- Données sensibles du prestataire : jamais exposées publiquement.
create table public.provider_private (
  id uuid primary key references public.provider_profiles (id) on delete cascade,
  id_document_path text,
  payout_method text not null default 'mtn' check (payout_method in ('mtn', 'moov', 'celtiis')),
  payout_phone text not null default '',
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- Demandes et devis
create table public.requests (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.profiles (id) on delete cascade,
  category text not null references public.categories (slug),
  title text not null check (char_length(title) between 5 and 120),
  description text not null default '',
  city text not null,
  quartier text not null default '',
  desired_date date,
  budget int check (budget is null or budget >= 0),
  status text not null default 'open' check (status in ('open', 'assigned', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);
create index on public.requests (category, city) where status = 'open';
create index on public.requests (client_id);

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests (id) on delete cascade,
  provider_id uuid not null references public.provider_profiles (id) on delete cascade,
  amount int not null check (amount >= 500),
  message text not null default '',
  availability text not null default '',
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  unique (request_id, provider_id)
);

-- ---------------------------------------------------------------- Paiements (séquestre FedaPay)
-- pending  : transaction FedaPay créée, client pas encore payé
-- held     : client a payé, l'argent est conservé par GFHS
-- released : travail validé, prestataire payé (montant - commission)
-- refunded / failed
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  request_id uuid references public.requests (id) on delete set null,
  quote_id uuid references public.quotes (id) on delete set null,
  client_id uuid references public.profiles (id) on delete set null,
  provider_id uuid references public.profiles (id) on delete set null,
  amount int not null,
  commission int not null,
  status text not null default 'pending'
    check (status in ('pending', 'held', 'released', 'refunded', 'failed')),
  fedapay_transaction_id bigint unique,
  fedapay_payout_id bigint unique,
  payout_error text,
  paid_at timestamptz,
  released_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.requests (id) on delete cascade,
  client_id uuid references public.profiles (id) on delete set null,
  provider_id uuid not null references public.provider_profiles (id) on delete cascade,
  author_name text not null,
  rating int not null check (rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- Fonctions et déclencheurs
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Crée le profil à l'inscription. Le rôle « admin » ne peut jamais venir du navigateur.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare r text := coalesce(new.raw_user_meta_data ->> 'role', 'client');
begin
  if r not in ('client', 'provider') then r := 'client'; end if;
  insert into public.profiles (id, role, full_name, phone, city, consent_at, marketing_opt_in)
  values (
    new.id, r,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    new.raw_user_meta_data ->> 'city',
    nullif(new.raw_user_meta_data ->> 'consent_at', '')::timestamptz,
    coalesce((new.raw_user_meta_data ->> 'marketing_opt_in')::boolean, false)
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Empêche un utilisateur de s'auto-promouvoir ou de se déclarer vérifié.
create or replace function public.protect_columns() returns trigger
language plpgsql as $$
begin
  -- pg_trigger_depth() > 1 : mise à jour faite par un autre déclencheur (ex. recalcul de la note).
  if public.is_admin() or auth.uid() is null or pg_trigger_depth() > 1 then return new; end if;
  if tg_table_name = 'profiles' then
    if new.role is distinct from old.role and not (old.role = 'client' and new.role = 'provider') then
      raise exception 'Changement de rôle interdit';
    end if;
  elsif tg_table_name = 'provider_profiles' then
    if tg_op = 'INSERT' then
      new.verification_status := 'none'; new.rating_avg := 0; new.rating_count := 0;
    else
      if new.verification_status is distinct from old.verification_status
         and not (new.verification_status = 'pending' and old.verification_status in ('none', 'rejected')) then
        raise exception 'Statut de vérification modifiable uniquement par un administrateur';
      end if;
      new.rating_avg := old.rating_avg; new.rating_count := old.rating_count;
    end if;
  end if;
  return new;
end $$;
create trigger profiles_protect before update on public.profiles
  for each row execute function public.protect_columns();
create trigger provider_profiles_protect before insert or update on public.provider_profiles
  for each row execute function public.protect_columns();

create or replace function public.refresh_rating() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.provider_profiles p set
    rating_avg = coalesce((select round(avg(rating)::numeric, 1) from public.reviews where provider_id = p.id), 0),
    rating_count = (select count(*) from public.reviews where provider_id = p.id)
  where p.id = coalesce(new.provider_id, old.provider_id);
  return null;
end $$;
create trigger reviews_rating after insert or update or delete on public.reviews
  for each row execute function public.refresh_rating();

-- Fonctions d'aide utilisées par la RLS (security definer : évitent la récursion entre politiques).
create or replace function public.owns_request(req uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.requests where id = req and client_id = auth.uid());
$$;
create or replace function public.has_quoted(req uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.quotes where request_id = req and provider_id = auth.uid());
$$;
create or replace function public.can_quote(req uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.requests r join public.provider_profiles p on p.id = auth.uid()
    where r.id = req and r.status = 'open' and r.client_id is distinct from auth.uid()
      and p.active and p.category = r.category and p.city = r.city);
$$;
create or replace function public.can_review(req uuid, prov uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.requests r join public.quotes q on q.request_id = r.id and q.status = 'accepted'
    where r.id = req and r.client_id = auth.uid() and r.status = 'completed' and q.provider_id = prov);
$$;

-- ---------------------------------------------------------------- RLS
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.provider_profiles enable row level security;
alter table public.provider_private enable row level security;
alter table public.requests enable row level security;
alter table public.quotes enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;

create policy "profil : lecture par soi ou admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
create policy "profil : mise à jour par soi" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

create policy "catégories : lecture publique" on public.categories for select using (true);

create policy "prestataires : lecture publique" on public.provider_profiles
  for select using (active or id = auth.uid() or public.is_admin());
create policy "prestataires : création par soi" on public.provider_profiles
  for insert with check (id = auth.uid());
create policy "prestataires : mise à jour par soi" on public.provider_profiles
  for update using (id = auth.uid() or public.is_admin());

create policy "données privées : soi ou admin" on public.provider_private
  for select using (id = auth.uid() or public.is_admin());
create policy "données privées : création par soi" on public.provider_private
  for insert with check (id = auth.uid());
create policy "données privées : mise à jour par soi" on public.provider_private
  for update using (id = auth.uid());

create policy "demandes : le client voit les siennes" on public.requests
  for select using (client_id = auth.uid() or public.is_admin());
create policy "demandes : les prestataires voient celles de leur zone" on public.requests
  for select using (
    (status = 'open' and exists (
      select 1 from public.provider_profiles p
      where p.id = auth.uid() and p.active and p.category = requests.category and p.city = requests.city))
    or public.has_quoted(id)
  );
create policy "demandes : création par le client" on public.requests
  for insert with check (client_id = auth.uid());
create policy "demandes : annulation par le client" on public.requests
  for update using (client_id = auth.uid() and status = 'open') with check (status in ('open', 'cancelled'));

create policy "devis : lecture par le prestataire ou le client" on public.quotes
  for select using (
    provider_id = auth.uid() or public.is_admin() or public.owns_request(request_id)
  );
create policy "devis : envoi par un prestataire de la zone" on public.quotes
  for insert with check (
    provider_id = auth.uid() and status = 'pending' and public.can_quote(request_id)
  );

create policy "paiements : lecture par les parties" on public.payments
  for select using (client_id = auth.uid() or provider_id = auth.uid() or public.is_admin());
-- Aucune politique d'écriture : seul le serveur (clé secrète) écrit les paiements.

create policy "avis : lecture publique" on public.reviews for select using (true);
create policy "avis : par le client après la prestation" on public.reviews
  for insert with check (
    client_id = auth.uid() and public.can_review(request_id, provider_id)
  );

-- ---------------------------------------------------------------- Stockage des pièces d'identité
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('id-documents', 'id-documents', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

create policy "pièces : dépôt dans son dossier" on storage.objects
  for insert with check (bucket_id = 'id-documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "pièces : lecture de son dossier ou admin" on storage.objects
  for select using (bucket_id = 'id-documents' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "pièces : suppression de son dossier" on storage.objects
  for delete using (bucket_id = 'id-documents' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------- Métiers de départ
insert into public.categories (slug, name, icon, sort) values
  ('plomberie', 'Plomberie', 'pipe', 1),
  ('electricite', 'Électricité', 'bolt', 2),
  ('couture', 'Couture', 'needle', 3),
  ('mecanique', 'Mécanique auto/moto', 'car', 4),
  ('peinture', 'Peinture', 'brush', 5),
  ('menage', 'Ménage', 'broom', 6),
  ('maconnerie', 'Maçonnerie et carrelage', 'hammer', 7),
  ('jardinage', 'Jardinage', 'leaf', 8),
  ('cours', 'Cours à domicile', 'book', 9),
  ('reparation', 'Réparation téléphone et informatique', 'phone', 10),
  ('froid', 'Froid et climatisation', 'snow', 11),
  ('demenagement', 'Déménagement', 'box', 12),
  ('coiffure', 'Coiffure et beauté', 'scissors', 13),
  ('traiteur', 'Traiteur et événements', 'chef', 14),
  ('menuiserie', 'Menuiserie', 'hammer', 15),
  ('autre', 'Autre service', 'tool', 99)
on conflict (slug) do nothing;
