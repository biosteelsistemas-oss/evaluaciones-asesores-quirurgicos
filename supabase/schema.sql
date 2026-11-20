-- Ejecutar en Supabase > SQL Editor
create table if not exists public.respuestas_evaluacion (
  id                bigint generated always as identity primary key,
  created_at        timestamptz not null default now(),
  nombre_asesor     text not null,
  sede              text not null,
  evaluacion_id     int  not null,
  evaluacion_titulo text not null,
  puntaje           int  not null,
  total             int  not null,
  aprobado          boolean not null,
  respuestas        jsonb not null,
  detalle           jsonb not null
);

create index if not exists respuestas_evaluacion_created_idx
  on public.respuestas_evaluacion (created_at desc);

-- RLS activo y sin políticas: solo el backend (service_role) puede leer y escribir.
alter table public.respuestas_evaluacion enable row level security;

-- Preguardado: respuestas parciales por asesor y evaluación
create table if not exists public.borradores_evaluacion (
  id            bigint generated always as identity primary key,
  asesor_clave  text not null,
  nombre_asesor text not null,
  sede          text not null,
  evaluacion_id int  not null,
  respuestas    jsonb not null default '{}'::jsonb,
  updated_at    timestamptz not null default now(),
  unique (asesor_clave, evaluacion_id)
);

alter table public.borradores_evaluacion enable row level security;

-- Identificador del asesor en las respuestas (para no permitir enviar dos veces la misma evaluación)
alter table public.respuestas_evaluacion add column if not exists asesor_clave text;
create index if not exists respuestas_evaluacion_asesor_idx
  on public.respuestas_evaluacion (asesor_clave, evaluacion_id);

-- Una sola respuesta por asesor y evaluación (evita duplicados aunque se envíe dos veces a la vez)
drop index if exists public.respuestas_evaluacion_asesor_idx;
create unique index if not exists respuestas_evaluacion_unica
  on public.respuestas_evaluacion (asesor_clave, evaluacion_id);

-- Capacitador y fecha de la capacitación
alter table public.respuestas_evaluacion add column if not exists capacitador text;
alter table public.respuestas_evaluacion add column if not exists fecha_capacitacion date;
alter table public.borradores_evaluacion add column if not exists capacitador text;
alter table public.borradores_evaluacion add column if not exists fecha_capacitacion date;

-- Pre y post por módulo: cada evaluación se presenta dos veces (antes y después de la capacitación)
alter table public.respuestas_evaluacion add column if not exists tipo text not null default 'pre';
alter table public.borradores_evaluacion add column if not exists tipo text not null default 'pre';

alter table public.respuestas_evaluacion drop constraint if exists respuestas_evaluacion_tipo_check;
alter table public.respuestas_evaluacion add constraint respuestas_evaluacion_tipo_check check (tipo in ('pre', 'post'));
alter table public.borradores_evaluacion drop constraint if exists borradores_evaluacion_tipo_check;
alter table public.borradores_evaluacion add constraint borradores_evaluacion_tipo_check check (tipo in ('pre', 'post'));

-- Una respuesta por asesor, evaluación y tipo
drop index if exists public.respuestas_evaluacion_unica;
create unique index if not exists respuestas_evaluacion_unica_tipo
  on public.respuestas_evaluacion (asesor_clave, evaluacion_id, tipo);

-- Un preguardado por asesor, evaluación y tipo
alter table public.borradores_evaluacion drop constraint if exists borradores_evaluacion_asesor_clave_evaluacion_id_key;
alter table public.borradores_evaluacion drop constraint if exists borradores_evaluacion_unico_tipo;
alter table public.borradores_evaluacion add constraint borradores_evaluacion_unico_tipo unique (asesor_clave, evaluacion_id, tipo);

-- Etapa "test" entre el pre y el post (las tres se envían juntas al final del módulo)
alter table public.respuestas_evaluacion drop constraint if exists respuestas_evaluacion_tipo_check;
alter table public.respuestas_evaluacion add constraint respuestas_evaluacion_tipo_check check (tipo in ('pre', 'test', 'post'));
alter table public.borradores_evaluacion drop constraint if exists borradores_evaluacion_tipo_check;
alter table public.borradores_evaluacion add constraint borradores_evaluacion_tipo_check check (tipo in ('pre', 'test', 'post'));
