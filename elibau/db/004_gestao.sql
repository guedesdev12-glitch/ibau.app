-- Gestao do curso: ficha do aluno, dados da turma, inscricoes, comunicados e arquivos. Somente adicoes.
create table if not exists escola.profiles (
  user_id uuid primary key references escola.users(id), phone text, birth_date date, city text, congregation text, cell text, leader text,
  guardian text, notes text, updated_by uuid references escola.users(id), updated_at timestamptz not null default now());
alter table escola.enrollments add column if not exists enrolled_at timestamptz not null default now();
alter table escola.classes add column if not exists starts_on date;
alter table escola.classes add column if not exists schedule text;
alter table escola.classes add column if not exists place text;
alter table escola.classes add column if not exists capacity integer check (capacity > 0);
alter table escola.classes add column if not exists signup_code text unique;
create table if not exists escola.applications (
  id uuid primary key default gen_random_uuid(), class_id uuid not null references escola.classes(id), name text not null, email text not null, phone text not null,
  birth_date date, city text, congregation text, cell text, leader text, guardian text, ip text not null default '',
  status text not null default 'pendente' check (status in ('pendente','aprovada','recusada')), created_at timestamptz not null default now(),
  decided_by uuid references escola.users(id), decided_at timestamptz);
create unique index if not exists applications_pendente on escola.applications (class_id, lower(email)) where status = 'pendente';
create table if not exists escola.announcements (
  id uuid primary key default gen_random_uuid(), audience text not null, class_id uuid references escola.classes(id), title text not null, body text not null,
  author_id uuid not null references escola.users(id), sent_at timestamptz not null default now());
alter table escola.notifications add column if not exists announcement_id uuid references escola.announcements(id);
create index if not exists notifications_comunicado on escola.notifications (announcement_id) where announcement_id is not null;
create table if not exists escola.files (
  id uuid primary key default gen_random_uuid(), name text not null, mime text not null, size integer not null check (size between 1 and 4194304), data bytea not null,
  purpose text not null check (purpose in ('material','tarefa')), owner_id uuid not null references escola.users(id), created_at timestamptz not null default now());
create index if not exists enrollments_aluno on escola.enrollments (student_id);
