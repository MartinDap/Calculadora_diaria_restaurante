-- =====================================================================
-- LA PANCA · BASE DE DATOS EN SUPABASE
-- Pegar TODO este archivo en Supabase → SQL Editor → Run (una sola vez).
--
-- Seguridad: la página es pública (GitHub Pages) y la clave "publishable/anon"
-- también lo es. Lo que protege los datos es Row Level Security (RLS):
-- solo pueden leer o escribir los usuarios que estén en la tabla "miembros".
-- =====================================================================

-- ---------- Tablas ----------

-- Un registro por día. "datos" guarda el día completo tal como lo arma la
-- calculadora: caja inicial, ventas (cantidad, precio en céntimos), gastos, Yape/Plin.
create table if not exists public.dias (
    fecha            date primary key,
    datos            jsonb not null default '{}'::jsonb,
    actualizado      timestamptz not null default now(),
    actualizado_por  uuid default auth.uid()
);

-- Configuración compartida (lista de productos y precios).
create table if not exists public.config (
    clave        text primary key,
    valor        jsonb not null,
    actualizado  timestamptz not null default now()
);

-- Personas autorizadas. Se llena a mano (ver la guía). Sin políticas: nadie la lee desde la página.
create table if not exists public.miembros (
    user_id  uuid primary key references auth.users (id) on delete cascade,
    nombre   text
);

-- La hora de cambio y quién la hizo los pone el servidor
create or replace function public.marcar_actualizado()
returns trigger language plpgsql as $$
begin
    new.actualizado := now();
    if tg_table_name = 'dias' then
        new.actualizado_por := auth.uid();
    end if;
    return new;
end $$;

drop trigger if exists dias_actualizado on public.dias;
create trigger dias_actualizado before insert or update on public.dias
    for each row execute function public.marcar_actualizado();

drop trigger if exists config_actualizado on public.config;
create trigger config_actualizado before insert or update on public.config
    for each row execute function public.marcar_actualizado();

-- ---------- Seguridad (RLS) ----------

create or replace function public.es_miembro()
returns boolean language sql stable security definer set search_path = '' as $$
    select exists (select 1 from public.miembros where user_id = (select auth.uid()));
$$;
revoke all on function public.es_miembro() from public, anon;
grant execute on function public.es_miembro() to authenticated;

alter table public.dias     enable row level security;
alter table public.config   enable row level security;
alter table public.miembros enable row level security;

drop policy if exists "miembros leen dias" on public.dias;
drop policy if exists "miembros crean dias" on public.dias;
drop policy if exists "miembros cambian dias" on public.dias;
drop policy if exists "miembros borran dias" on public.dias;
create policy "miembros leen dias"    on public.dias for select to authenticated using (public.es_miembro());
create policy "miembros crean dias"   on public.dias for insert to authenticated with check (public.es_miembro());
create policy "miembros cambian dias" on public.dias for update to authenticated using (public.es_miembro()) with check (public.es_miembro());
create policy "miembros borran dias"  on public.dias for delete to authenticated using (public.es_miembro());

drop policy if exists "miembros leen config" on public.config;
drop policy if exists "miembros crean config" on public.config;
drop policy if exists "miembros cambian config" on public.config;
create policy "miembros leen config"    on public.config for select to authenticated using (public.es_miembro());
create policy "miembros crean config"   on public.config for insert to authenticated with check (public.es_miembro());
create policy "miembros cambian config" on public.config for update to authenticated using (public.es_miembro()) with check (public.es_miembro());

-- Nada para visitantes sin sesión
revoke all on public.dias, public.config, public.miembros from anon;
revoke all on public.miembros from authenticated;
grant select, insert, update on public.dias, public.config to authenticated;
grant delete on public.dias to authenticated;

-- ---------- Vistas para analizar en Supabase (o conectar Excel / Looker) ----------
-- Respetan la misma seguridad (security_invoker).

create or replace view public.ventas_detalle with (security_invoker = true) as
select
    d.fecha,
    extract(isodow from d.fecha)::int            as dia_semana,      -- 1 = lunes ... 7 = domingo
    v ->> 'id'                                   as producto_id,
    v ->> 'nombre'                               as producto,
    v ->> 'categoria'                            as categoria,
    (v ->> 'cantidad')::int                      as cantidad,
    round((v ->> 'precio')::numeric / 100, 2)    as precio,
    round((v ->> 'cantidad')::numeric * (v ->> 'precio')::numeric / 100, 2) as importe,
    coalesce((v ->> 'octavos')::numeric, 0) * (v ->> 'cantidad')::numeric   as octavos_pollo
from public.dias d
cross join lateral jsonb_array_elements(coalesce(d.datos -> 'ventas', '[]'::jsonb)) v;

create or replace view public.gastos_detalle with (security_invoker = true) as
select
    d.fecha,
    g ->> 'concepto'                          as concepto,
    round((g ->> 'monto')::numeric / 100, 2)  as monto
from public.dias d
cross join lateral jsonb_array_elements(coalesce(d.datos -> 'gastos', '[]'::jsonb)) g;

create or replace view public.resumen_dia with (security_invoker = true) as
select
    d.fecha,
    round(coalesce((d.datos ->> 'cajaInicial')::numeric, 0) / 100, 2) as caja_inicial,
    coalesce((select sum(importe) from public.ventas_detalle v where v.fecha = d.fecha), 0) as ventas,
    coalesce((select sum(monto) from public.gastos_detalle g where g.fecha = d.fecha), 0)   as gastos,
    round(coalesce((d.datos ->> 'digital')::numeric, 0) / 100, 2)     as yape_plin
from public.dias d;

revoke all on public.ventas_detalle, public.gastos_detalle, public.resumen_dia from anon;
grant select on public.ventas_detalle, public.gastos_detalle, public.resumen_dia to authenticated;
