-- Complementos usados pelo aplicativo ELIBAU. Somente adicoes: nada e removido.
alter table escola.lesson_versions add column if not exists task_title text;
alter table escola.lesson_versions add column if not exists task_instructions text;
alter table escola.video_progress add column if not exists segments jsonb not null default '[]';
alter table escola.video_progress add column if not exists updated_at timestamptz not null default now();
alter table escola.users add column if not exists last_seen_at timestamptz;
alter table escola.notifications add column if not exists href text;

create table if not exists escola.settings (key text primary key, value jsonb not null, updated_by uuid references escola.users(id), updated_at timestamptz not null default now());
insert into escola.settings(key, value) values
  ('alertas', '{"pendencias_atencao":1,"pendencias_acompanhamento":3,"dias_sem_acesso_atencao":10,"dias_sem_acesso_prioridade":21,"frequencia_minima":75,"nota_minima":70}')
on conflict (key) do nothing;

create unique index if not exists activities_unicas on escola.activities (class_id, lesson_id, kind) where kind in ('questionario','tarefa');
create index if not exists attempts_fila on escola.attempts (class_id, submitted_at) where score is null and invalidated_reason is null;
create index if not exists notifications_user on escola.notifications (user_id, sent_at desc);
create index if not exists audit_log_at on escola.audit_log (at desc);
create index if not exists questions_versao on escola.questions (lesson_version_id, position);

do $$ declare t text; begin
  foreach t in array array['activities','classes','settings','encounters'] loop
    if not exists (select 1 from pg_trigger where tgname = 'audit_'||t and tgrelid = ('escola.'||t)::regclass) then
      execute format('create trigger audit_%1$s after insert or update or delete on escola.%1$s for each row execute function escola.audit()', t);
    end if;
  end loop; end $$;
