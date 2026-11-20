-- Ejecutar UNA vez en Supabase > SQL Editor: agrega la etapa "test" entre el pre y el post.
alter table public.respuestas_evaluacion drop constraint if exists respuestas_evaluacion_tipo_check;
alter table public.respuestas_evaluacion add constraint respuestas_evaluacion_tipo_check check (tipo in ('pre', 'test', 'post'));
alter table public.borradores_evaluacion drop constraint if exists borradores_evaluacion_tipo_check;
alter table public.borradores_evaluacion add constraint borradores_evaluacion_tipo_check check (tipo in ('pre', 'test', 'post'));

notify pgrst, 'reload schema';
