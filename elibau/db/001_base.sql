-- Base do ELIBAU: espelho do esquema "escola" que ja existe no Neon.
-- O migrador pula este arquivo quando o esquema ja esta criado.
create schema if not exists escola;
create type escola.content_state as enum ('rascunho','em_revisao','aprovado','publicado','arquivado');
create type escola.role_kind as enum ('aluno','facilitador','coordenacao','admin_tecnico');

create table escola.users (
  id uuid primary key default gen_random_uuid(), name text not null, email text not null,
  password_hash text, must_change_password boolean not null default true,
  active boolean not null default true, created_at timestamptz not null default now());
create unique index users_lower_idx on escola.users (lower(email));
create table escola.user_roles (user_id uuid not null references escola.users(id), role escola.role_kind not null, primary key (user_id, role));
create table escola.sessions (token_hash text primary key, user_id uuid not null references escola.users(id) on delete cascade, expires_at timestamptz not null);
create index sessions_user on escola.sessions (user_id);
create table escola.login_attempts (id bigserial primary key, email text not null, ip text not null default '', ok boolean not null, at timestamptz not null default now());
create index login_attempts_email_at on escola.login_attempts (email, at desc);
create index login_attempts_ip_at on escola.login_attempts (ip, at desc);
create table escola.consents (id bigint generated always as identity primary key, user_id uuid not null references escola.users(id), document text not null, version text not null, accepted_at timestamptz not null default now());

create table escola.modules (id integer primary key, title text not null, focus text not null);
create table escola.subjects (id integer primary key, module_id integer not null references escola.modules(id), title text not null);
create table escola.lessons (
  id uuid primary key default gen_random_uuid(), subject_id integer not null references escola.subjects(id),
  position integer not null check (position between 1 and 12), qr_slug text not null unique check (qr_slug ~ '^[a-z0-9-]+$'),
  published_version_id uuid, unique (subject_id, position));
create table escola.lesson_versions (
  id uuid primary key default gen_random_uuid(), lesson_id uuid not null references escola.lessons(id), version integer not null,
  state escola.content_state not null default 'rascunho', title text not null, great_truth text, objective text, bible_texts text,
  summary text, guidance text, video_provider text default 'youtube', video_ref text, video_seconds integer check (video_seconds > 0),
  transcript text, min_watch_percent numeric(5,2) not null default 90 check (min_watch_percent between 0 and 100),
  change_reason text, created_by uuid references escola.users(id), created_at timestamptz not null default now(), published_at timestamptz,
  unique (id, lesson_id), unique (lesson_id, version));
alter table escola.lessons add foreign key (published_version_id, id) references escola.lesson_versions(id, lesson_id);
create table escola.questions (
  id uuid primary key default gen_random_uuid(), lesson_version_id uuid not null references escola.lesson_versions(id),
  kind text not null check (kind in ('multipla_escolha','multipla_selecao','verdadeiro_falso','associacao','discursiva')),
  prompt text not null, options jsonb, answer_key jsonb, justification text, position integer not null);
create table escola.resources (id uuid primary key default gen_random_uuid(), lesson_version_id uuid not null references escola.lesson_versions(id), title text not null, url text not null, facilitator_only boolean not null default false);
create table escola.facilitator_guides (lesson_version_id uuid primary key references escola.lesson_versions(id), content jsonb not null);

create table escola.classes (id uuid primary key default gen_random_uuid(), name text not null unique, period text, active boolean not null default true);
create table escola.enrollments (class_id uuid not null references escola.classes(id), student_id uuid not null references escola.users(id),
  status text not null default 'ativa' check (status in ('ativa','concluida','trancada','cancelada')), primary key (class_id, student_id));
create table escola.class_facilitators (class_id uuid not null references escola.classes(id), subject_id integer not null references escola.subjects(id), user_id uuid not null references escola.users(id), primary key (class_id, subject_id, user_id));
create table escola.encounters (id uuid primary key default gen_random_uuid(), class_id uuid not null references escola.classes(id), held_on date not null,
  bridge_phrase text, integrating_question text, closing_practices text, closed_at timestamptz, unique (id, class_id));
create table escola.encounter_lessons (encounter_id uuid not null, class_id uuid not null, lesson_id uuid not null references escola.lessons(id), slot integer not null check (slot in (1,2)),
  primary key (encounter_id, slot), unique (class_id, lesson_id), foreign key (encounter_id, class_id) references escola.encounters(id, class_id));
create table escola.attendance (encounter_id uuid not null, class_id uuid not null, student_id uuid not null, present boolean not null, participation text,
  recorded_by uuid not null references escola.users(id), recorded_at timestamptz not null default now(), primary key (encounter_id, student_id),
  foreign key (encounter_id, class_id) references escola.encounters(id, class_id), foreign key (class_id, student_id) references escola.enrollments(class_id, student_id));
create table escola.video_progress (class_id uuid not null, student_id uuid not null, lesson_id uuid not null references escola.lessons(id), lesson_version_id uuid not null,
  started_at timestamptz not null default now(), last_second integer not null default 0 check (last_second >= 0),
  watched_percent numeric(5,2) not null default 0 check (watched_percent between 0 and 100), completed_at timestamptz,
  primary key (class_id, student_id, lesson_id), foreign key (lesson_version_id, lesson_id) references escola.lesson_versions(id, lesson_id),
  foreign key (class_id, student_id) references escola.enrollments(class_id, student_id));
create table escola.activities (id uuid primary key default gen_random_uuid(), class_id uuid not null references escola.classes(id), lesson_id uuid not null references escola.lessons(id),
  kind text not null check (kind in ('questionario','tarefa','pratica','avaliacao_final','laboratorio')), title text not null, max_attempts integer check (max_attempts > 0),
  opens_at timestamptz, due_at timestamptz, recovery_until timestamptz, show_answers text not null default 'nunca' check (show_answers in ('nunca','apos_envio','apos_prazo')),
  rubric jsonb, unique (id, class_id));
create table escola.attempts (id uuid primary key default gen_random_uuid(), activity_id uuid not null, class_id uuid not null, student_id uuid not null, number integer not null check (number > 0),
  lesson_version_id uuid not null references escola.lesson_versions(id), answers jsonb, body text, file_url text, submitted_at timestamptz,
  score numeric(5,2) check (score between 0 and 100), feedback text, graded_by uuid references escola.users(id), graded_at timestamptz, invalidated_reason text,
  unique (activity_id, student_id, number), foreign key (activity_id, class_id) references escola.activities(id, class_id),
  foreign key (class_id, student_id) references escola.enrollments(class_id, student_id));
create table escola.grading_rules (id uuid primary key default gen_random_uuid(), class_id uuid references escola.classes(id), subject_id integer references escola.subjects(id),
  component text not null check (component in ('presenca','trilhas','questoes','praticas','avaliacao_final','formativo')), weight numeric(5,2) not null check (weight between 0 and 100),
  unique nulls not distinct (class_id, subject_id, component));
create table escola.completion_rules (id uuid primary key default gen_random_uuid(), class_id uuid references escola.classes(id), subject_id integer references escola.subjects(id),
  min_attendance numeric(5,2) check (min_attendance between 0 and 100), min_score numeric(5,2) check (min_score between 0 and 100), validated boolean not null default false,
  unique nulls not distinct (class_id, subject_id));
create table escola.manual_grades (id bigint generated always as identity primary key, class_id uuid not null, student_id uuid not null, subject_id integer not null references escola.subjects(id),
  component text not null, score numeric(5,2) not null check (score between 0 and 100), justification text not null check (length(trim(justification)) > 0),
  author_id uuid not null references escola.users(id), created_at timestamptz not null default now(), foreign key (class_id, student_id) references escola.enrollments(class_id, student_id));
create table escola.interventions (id uuid primary key default gen_random_uuid(), class_id uuid not null, student_id uuid not null, author_id uuid not null references escola.users(id), note text not null, created_at timestamptz not null default now(),
  foreign key (class_id, student_id) references escola.enrollments(class_id, student_id));
create table escola.pastoral_records (id uuid primary key default gen_random_uuid(), student_id uuid not null references escola.users(id), author_id uuid not null references escola.users(id), note text not null, created_at timestamptz not null default now());
create table escola.pastoral_access (record_id uuid not null references escola.pastoral_records(id), user_id uuid not null references escola.users(id), granted_by uuid not null references escola.users(id), granted_at timestamptz not null default now(), primary key (record_id, user_id));
create table escola.notifications (id uuid primary key default gen_random_uuid(), user_id uuid not null references escola.users(id), title text not null, body text, sent_at timestamptz not null default now(), read_at timestamptz);
create table escola.notification_preferences (user_id uuid primary key references escola.users(id), email boolean not null default false, consented_at timestamptz);
create table escola.certificates (id uuid primary key default gen_random_uuid(), student_id uuid not null references escola.users(id), class_id uuid not null references escola.classes(id), validated_by uuid not null references escola.users(id), issued_at timestamptz not null default now(), unique (student_id, class_id));
create table escola.audit_log (id bigint generated always as identity primary key, actor_id uuid, table_name text not null, operation text not null, old_row jsonb, new_row jsonb, at timestamptz not null default now());

create function escola.audit() returns trigger language plpgsql as $f$ begin
  insert into escola.audit_log(actor_id,table_name,operation,old_row,new_row) values (nullif(current_setting('app.user_id', true),'')::uuid, tg_table_name, tg_op,
    case when tg_op<>'INSERT' then to_jsonb(old) - 'password_hash' end, case when tg_op<>'DELETE' then to_jsonb(new) - 'password_hash' end);
  return coalesce(new,old); end $f$;
create function escola.forbid() returns trigger language plpgsql as $f$ begin raise exception 'registro historico nao pode ser alterado nem excluido' using errcode='restrict_violation'; end $f$;
create function escola.check_published() returns trigger language plpgsql as $f$ begin
  if new.published_version_id is not null and not exists (select 1 from escola.lesson_versions v where v.id=new.published_version_id and v.state='publicado') then
    raise exception 'somente versao publicada pode ficar visivel' using errcode='check_violation'; end if; return new; end $f$;
create function escola.guard_actor() returns trigger language plpgsql as $f$
declare j jsonb := to_jsonb(new); a text; cid text := j->>'class_id'; sid text; ok boolean; begin
  if tg_table_name='attendance' then a := j->>'recorded_by';
  elsif tg_table_name='attempts' then a := j->>'graded_by';
    if a is null then
      if j->>'score' is not null and exists(select 1 from escola.activities ac where ac.id::text=j->>'activity_id' and ac.kind::text<>'questionario') then raise exception 'nota sem avaliador'; end if;
      return new; end if;
    select l.subject_id::text into sid from escola.activities ac join escola.lessons l on l.id=ac.lesson_id where ac.id::text=j->>'activity_id';
  else a := j->>'author_id'; sid := j->>'subject_id'; end if;
  select exists(select 1 from escola.user_roles r join escola.users u on u.id=r.user_id where r.user_id::text=a and u.active and r.role='coordenacao')
    or exists(select 1 from escola.class_facilitators f join escola.users u on u.id=f.user_id join escola.user_roles r on r.user_id=f.user_id and r.role='facilitador'
      where f.user_id::text=a and f.class_id::text=cid and (sid is null or f.subject_id::text=sid) and u.active) into ok;
  if not ok then raise exception 'sem permissao para esta turma (%)', tg_table_name; end if; return new; end $f$;
create function escola.freeze_version() returns trigger language plpgsql as $f$ begin
  if old.state::text='publicado' or old.published_at is not null then
    if tg_op='DELETE' then raise exception 'versao publicada nao pode ser excluida'; end if;
    if (to_jsonb(new)-'state') is distinct from (to_jsonb(old)-'state') or new.state::text not in (old.state::text,'arquivado') then raise exception 'versao publicada e imutavel; crie uma nova versao'; end if;
  end if; if tg_op='DELETE' then return old; end if; return new; end $f$;
create function escola.freeze_child() returns trigger language plpgsql as $f$ declare ids text[] := '{}'; begin
  if tg_op<>'INSERT' then ids := ids || (to_jsonb(old)->>'lesson_version_id'); end if;
  if tg_op<>'DELETE' then ids := ids || (to_jsonb(new)->>'lesson_version_id'); end if;
  if exists(select 1 from escola.lesson_versions v where v.id::text = any(ids) and (v.state::text='publicado' or v.published_at is not null)) then raise exception 'conteudo de versao publicada e imutavel'; end if;
  if tg_op='DELETE' then return old; end if; return new; end $f$;

create function escola.componentes_disciplina(p_class uuid, p_student uuid, p_subject integer) returns table(componente text, peso numeric, nota numeric, origem text) language sql stable as $f$
with pesos as (select distinct on (g.component) g.component, g.weight from escola.grading_rules g where (g.class_id = p_class or g.class_id is null) and (g.subject_id = p_subject or g.subject_id is null)
    order by g.component, (g.class_id is not null and g.subject_id is not null) desc, (g.class_id is not null) desc, (g.subject_id is not null) desc),
  aulas as (select id from escola.lessons where subject_id = p_subject),
  melhor as (select ac.kind, ac.id, max(a.score) s, bool_or(ac.due_at is null or ac.due_at < now() or a.score is not null) conta from escola.activities ac join aulas l on l.id = ac.lesson_id
    left join escola.attempts a on a.activity_id = ac.id and a.student_id = p_student and a.class_id = p_class and a.invalidated_reason is null and a.score is not null where ac.class_id = p_class group by ac.kind, ac.id),
  calc as (select 'presenca'::text c, (select case when count(*) = 0 then null else 100.0 * count(*) filter (where at.present) / count(*) end from escola.attendance at join escola.encounters e on e.id = at.encounter_id
      where at.class_id = p_class and at.student_id = p_student and exists (select 1 from escola.encounter_lessons el join aulas l on l.id = el.lesson_id where el.encounter_id = e.id)) n
    union all select 'trilhas', (select 100.0 * count(vp.completed_at) / nullif(count(*), 0) from aulas l left join escola.video_progress vp on vp.lesson_id = l.id and vp.student_id = p_student and vp.class_id = p_class)
    union all select 'questoes', (select avg(coalesce(s, 0)) from melhor where kind = 'questionario' and conta)
    union all select 'praticas', (select avg(coalesce(s, 0)) from melhor where kind in ('tarefa', 'pratica', 'laboratorio') and conta)
    union all select 'avaliacao_final', (select avg(s) from melhor where kind = 'avaliacao_final')
    union all select 'formativo', null::numeric),
  manual as (select distinct on (m.component) m.component, m.score from escola.manual_grades m where m.class_id = p_class and m.student_id = p_student and m.subject_id = p_subject order by m.component, m.created_at desc, m.id desc)
select p.component, p.weight, coalesce(mn.score, c.n)::numeric(6,2), case when mn.score is not null then 'ajuste manual' when c.n is not null then 'calculada' else 'sem dados' end
from pesos p left join calc c on c.c = p.component left join manual mn on mn.component = p.component $f$;

create function escola.resultado_disciplina(p_class uuid, p_student uuid, p_subject integer) returns table(subject_id integer, disciplina text, professores text, nota numeric, frequencia numeric, completo boolean, situacao text, regra_validada boolean) language sql stable as $f$
with comp as (select * from escola.componentes_disciplina(p_class, p_student, p_subject)),
  regra as (select r.min_score, r.min_attendance, r.validated from escola.completion_rules r where (r.class_id = p_class or r.class_id is null) and (r.subject_id = p_subject or r.subject_id is null)
    order by (r.class_id is not null and r.subject_id is not null) desc, (r.class_id is not null) desc, (r.subject_id is not null) desc limit 1),
  tot as (select round(sum(peso * coalesce(nota, 0)) / nullif(sum(peso), 0), 2) nota, bool_and(nota is not null) completo, max(nota) filter (where componente = 'presenca') freq from comp)
select s.id, s.title, (select string_agg(u.name, ', ' order by u.name) from escola.class_facilitators f join escola.users u on u.id = f.user_id where f.class_id = p_class and f.subject_id = s.id), tot.nota, tot.freq, tot.completo,
  case when not tot.completo then 'em_andamento' when tot.nota >= coalesce(regra.min_score, 70) and (regra.min_attendance is null or tot.freq >= regra.min_attendance) then 'aprovado' else 'reprovado' end, coalesce(regra.validated, false)
from escola.subjects s cross join tot left join regra on true where s.id = p_subject $f$;

create trigger tentativas_sem_exclusao before delete on escola.attempts for each row execute function escola.forbid();
create trigger audit_log_imutavel before update or delete on escola.audit_log for each row execute function escola.forbid();
create trigger no_delete before delete on escola.interventions for each row execute function escola.forbid();
create trigger notas_manuais_imutaveis before update or delete on escola.manual_grades for each row execute function escola.forbid();
create trigger guard_actor before insert or update on escola.attempts for each row execute function escola.guard_actor();
create trigger guard_actor before insert or update on escola.attendance for each row execute function escola.guard_actor();
create trigger guard_actor before insert or update on escola.interventions for each row execute function escola.guard_actor();
create trigger guard_actor before insert on escola.manual_grades for each row execute function escola.guard_actor();
create trigger lesson_published before insert or update on escola.lessons for each row execute function escola.check_published();
create trigger freeze_version before update or delete on escola.lesson_versions for each row execute function escola.freeze_version();
create trigger freeze_child before insert or update or delete on escola.questions for each row execute function escola.freeze_child();
create trigger freeze_child before insert or update or delete on escola.resources for each row execute function escola.freeze_child();
create trigger freeze_child before insert or update or delete on escola.facilitator_guides for each row execute function escola.freeze_child();
do $$ declare t text; begin
  foreach t in array array['attempts','attendance','certificates','class_facilitators','completion_rules','enrollments','grading_rules','interventions','lesson_versions','lessons','manual_grades','pastoral_access','user_roles'] loop
    execute format('create trigger audit_%1$s after insert or update or delete on escola.%1$s for each row execute function escola.audit()', t);
  end loop; end $$;

create function escola.resultado_curso(p_class uuid, p_student uuid) returns table(subject_id integer, disciplina text, professores text, nota numeric, frequencia numeric, situacao_disciplina text, situacao_curso text, regra_validada boolean) language sql stable as $f$
with d as (select r.* from escola.subjects s cross join lateral escola.resultado_disciplina(p_class, p_student, s.id) r),
  geral as (select case when count(*) filter (where situacao = 'aprovado') = (select count(*) from escola.subjects) then 'aprovado' when count(*) filter (where situacao = 'reprovado') > 0 then 'reprovado_em_disciplina' else 'em_andamento' end sit from d)
select d.subject_id, d.disciplina, d.professores, d.nota, d.frequencia, d.situacao, geral.sit, d.regra_validada from d cross join geral order by d.subject_id $f$;
