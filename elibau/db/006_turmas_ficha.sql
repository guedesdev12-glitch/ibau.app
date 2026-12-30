-- Turmas por dia da semana e modulo atual; ficha do aluno com lider e discipulador separados.
alter table escola.classes add column if not exists weekday smallint check (weekday between 0 and 6);
alter table escola.classes add column if not exists starts_at time;
alter table escola.classes add column if not exists ends_at time;
alter table escola.classes add column if not exists module_id integer not null default 1 references escola.modules(id);
do $$ declare t text; begin
  foreach t in array array['profiles','applications'] loop
    execute format('alter table escola.%I add column if not exists leader_phone text, add column if not exists discipler text, add column if not exists discipler_phone text, add column if not exists details jsonb not null default ''{}''', t);
  end loop; end $$;

-- Liberacao das aulas por turma: o modulo atual e os que a turma ja passou. Opcionalmente, cada aula abre no dia do encontro.
alter table escola.classes add column if not exists release_mode text not null default 'modulo' check (release_mode in ('modulo','encontro'));
create or replace function escola.aula_liberada(p_class uuid, p_lesson uuid) returns boolean language sql stable as $f$
select exists (select 1 from escola.classes c, escola.lessons l join escola.subjects s on s.id = l.subject_id where c.id = p_class and l.id = p_lesson and l.published_version_id is not null
  and (s.module_id < c.module_id or (s.module_id = c.module_id and (c.release_mode = 'modulo' or exists (select 1 from escola.encounter_lessons el join escola.encounters e on e.id = el.encounter_id
    where el.class_id = c.id and el.lesson_id = l.id and e.held_on <= (now() at time zone 'America/Sao_Paulo')::date))))) $f$;

-- As notas acompanham o aluno: presenca, videos, tentativas e lancamentos valem mesmo se foram feitos em outra turma.
-- As trilhas e as atividades contam somente as aulas ja liberadas para a turma, ou ja feitas pelo aluno.
create or replace function escola.componentes_disciplina(p_class uuid, p_student uuid, p_subject integer) returns table(componente text, peso numeric, nota numeric, origem text) language sql stable as $f$
with pesos as (select distinct on (g.component) g.component, g.weight from escola.grading_rules g where (g.class_id = p_class or g.class_id is null) and (g.subject_id = p_subject or g.subject_id is null)
    order by g.component, (g.class_id is not null and g.subject_id is not null) desc, (g.class_id is not null) desc, (g.subject_id is not null) desc),
  aulas as (select id, escola.aula_liberada(p_class, id) livre from escola.lessons where subject_id = p_subject),
  vistos as (select distinct vp.lesson_id from escola.video_progress vp where vp.student_id = p_student and vp.completed_at is not null),
  atividades as (select ac.lesson_id, ac.kind, ac.due_at from escola.activities ac join aulas l on l.id = ac.lesson_id where ac.class_id = p_class and l.livre),
  pontos as (select ac.lesson_id, ac.kind, max(a.score) s from escola.attempts a join escola.activities ac on ac.id = a.activity_id join aulas l on l.id = ac.lesson_id
    where a.student_id = p_student and a.invalidated_reason is null and a.score is not null group by 1, 2),
  melhor as (select kind, p.s, (p.s is not null or t.due_at is null or t.due_at < now()) conta from atividades t full join pontos p using (lesson_id, kind)),
  calc as (select 'presenca'::text c, (select 100.0 * count(*) filter (where x.foi) / nullif(count(*), 0) from (select el.lesson_id, bool_or(at.present) foi from escola.attendance at
      join escola.encounter_lessons el on el.encounter_id = at.encounter_id join aulas l on l.id = el.lesson_id where at.student_id = p_student group by 1) x) n
    union all select 'trilhas', (select 100.0 * count(v.lesson_id) / nullif(count(*), 0) from aulas l left join vistos v on v.lesson_id = l.id where l.livre or v.lesson_id is not null)
    union all select 'questoes', (select avg(coalesce(s, 0)) from melhor where kind = 'questionario' and conta)
    union all select 'praticas', (select avg(coalesce(s, 0)) from melhor where kind in ('tarefa', 'pratica', 'laboratorio') and conta)
    union all select 'avaliacao_final', (select avg(s) from melhor where kind = 'avaliacao_final')
    union all select 'formativo', null::numeric),
  manual as (select distinct on (m.component) m.component, m.score from escola.manual_grades m where m.student_id = p_student and m.subject_id = p_subject order by m.component, m.created_at desc, m.id desc)
select p.component, p.weight, coalesce(mn.score, c.n)::numeric(6,2), case when mn.score is not null then 'ajuste manual' when c.n is not null then 'calculada' else 'sem dados' end
from pesos p left join calc c on c.c = p.component left join manual mn on mn.component = p.component $f$;

create or replace function escola.resultado_disciplina(p_class uuid, p_student uuid, p_subject integer) returns table(subject_id integer, disciplina text, professores text, nota numeric, frequencia numeric, completo boolean, situacao text, regra_validada boolean) language sql stable as $f$
with comp as (select * from escola.componentes_disciplina(p_class, p_student, p_subject)),
  regra as (select r.min_score, r.min_attendance, r.validated from escola.completion_rules r where (r.class_id = p_class or r.class_id is null) and (r.subject_id = p_subject or r.subject_id is null)
    order by (r.class_id is not null and r.subject_id is not null) desc, (r.class_id is not null) desc, (r.subject_id is not null) desc limit 1),
  tot as (select round(sum(peso * coalesce(nota, 0)) / nullif(sum(peso), 0), 2) nota, bool_and(nota is not null) completo, max(nota) filter (where componente = 'presenca') freq from comp)
select s.id, s.title, coalesce((select string_agg(u.name, ', ' order by u.name) from escola.class_facilitators f join escola.users u on u.id = f.user_id where f.class_id = p_class and f.subject_id = s.id),
    (select string_agg(distinct u.name, ', ') from escola.enrollments en join escola.class_facilitators f on f.class_id = en.class_id and f.subject_id = s.id join escola.users u on u.id = f.user_id where en.student_id = p_student)), tot.nota, tot.freq, tot.completo,
  case when not tot.completo then 'em_andamento' when tot.nota >= coalesce(regra.min_score, 70) and (regra.min_attendance is null or tot.freq >= regra.min_attendance) then 'aprovado' else 'reprovado' end, coalesce(regra.validated, false)
from escola.subjects s cross join tot left join regra on true where s.id = p_subject $f$;
