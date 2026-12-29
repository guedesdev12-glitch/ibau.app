-- Convite de uso unico para o primeiro coordenador. So o hash do codigo fica no banco.
create table if not exists escola.invites (
  token_hash text primary key, role escola.role_kind not null, expires_at timestamptz not null,
  used_at timestamptz, used_by uuid references escola.users(id), created_at timestamptz not null default now());
