-- Entrada com Google e Apple, e capa propria de cada aula. So acrescenta.
create table if not exists escola.identities (
  provider text not null check (provider in ('google','apple')), sub text not null, user_id uuid not null references escola.users(id),
  created_at timestamptz not null default now(), primary key (provider, sub));
create index if not exists identities_user on escola.identities (user_id);
alter table escola.files drop constraint if exists files_purpose_check;
alter table escola.files add constraint files_purpose_check check (purpose in ('material','tarefa','capa'));
alter table escola.lessons add column if not exists cover_file uuid references escola.files(id);
