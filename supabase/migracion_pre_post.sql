-- Ejecutar UNA vez en Supabase > SQL Editor para habilitar Pre y Post por módulo.
-- (Es el mismo bloque final de schema.sql; se puede ejecutar varias veces sin problema.)
alter table public.respuestas_evaluacion add column if not exists tipo text not null default 'pre';
alter table public.borradores_evaluacion add column if not exists tipo text not null default 'pre';

alter table public.respuestas_evaluacion drop constraint if exists respuestas_evaluacion_tipo_check;
alter table public.respuestas_evaluacion add constraint respuestas_evaluacion_tipo_check check (tipo in ('pre', 'post'));
alter table public.borradores_evaluacion drop constraint if exists borradores_evaluacion_tipo_check;
alter table public.borradores_evaluacion add constraint borradores_evaluacion_tipo_check check (tipo in ('pre', 'post'));

drop index if exists public.respuestas_evaluacion_unica;
create unique index if not exists respuestas_evaluacion_unica_tipo
  on public.respuestas_evaluacion (asesor_clave, evaluacion_id, tipo);

alter table public.borradores_evaluacion drop constraint if exists borradores_evaluacion_asesor_clave_evaluacion_id_key;
alter table public.borradores_evaluacion drop constraint if exists borradores_evaluacion_unico_tipo;
alter table public.borradores_evaluacion add constraint borradores_evaluacion_unico_tipo unique (asesor_clave, evaluacion_id, tipo);

-- Refresca la caché de PostgREST para que la API vea la columna nueva de inmediato
notify pgrst, 'reload schema';
