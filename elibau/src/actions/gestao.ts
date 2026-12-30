"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirPapel, ip } from "@/lib/auth";
import { notify, one, q, tx } from "@/lib/db";
import { hoje } from "@/lib/format";
import { emailOk, gravarFicha, lerFicha, matricularEm, pessoa, texto as t, uuid, type ComSenhas } from "@/lib/pessoas";
import type { Retorno } from "@/lib/tipos";

const coord = () => exigirPapel("coordenacao");
const atualiza = () => revalidatePath("/", "layout");
class Aviso extends Error {}
const comAviso = async <T,>(fn: () => Promise<T>): Promise<T | { erro: string }> => { try { return await fn(); } catch (e) { if (e instanceof Aviso) return { erro: e.message }; throw e; } };

export async function criarAluno(_: ComSenhas, f: FormData): Promise<ComSenhas> {
  const u = await coord();
  const nome = t(f, "nome", 120), email = t(f, "email", 200).toLowerCase(), turma = t(f, "turma"), ficha = lerFicha(f);
  if (nome.length < 3) return { erro: "Digite o nome completo." };
  if (!emailOk(email)) return { erro: "Digite um e-mail válido. É com ele que o aluno entra." };
  if (typeof ficha === "string") return { erro: ficha };
  if (turma && !uuid(turma)) return { erro: "Escolha a turma." };
  if (await one("select 1 from escola.users where lower(email)=$1", [email])) return { erro: "Já existe uma pessoa com este e-mail. Procure por ela na lista de alunos ou na equipe." };
  const r = await comAviso(() => tx(u.id, async (db) => {
    const p = await pessoa(db, nome, email, "aluno");
    await gravarFicha(db, p.id, ficha, t(f, "observacoes", 2000) || null, u.id);
    if (turma) { const e = await matricularEm(db, turma, p.id); if (e) throw new Aviso(e); }
    return p;
  }));
  if ("erro" in r) return r;
  atualiza();
  return { ok: `${nome}: cadastro feito${turma ? " e matrícula ativa" : ""}.`, senhas: [{ nome, email, senha: r.senha!, fone: ficha.fone ?? undefined }] };
}
export async function salvarAluno(id: string, _: Retorno, f: FormData): Promise<Retorno> {
  const u = await coord();
  const nome = t(f, "nome", 120), email = t(f, "email", 200).toLowerCase(), ficha = lerFicha(f), ativo = f.get("ativo") === "on";
  if (nome.length < 3) return { erro: "Digite o nome completo." };
  if (!emailOk(email)) return { erro: "Digite um e-mail válido." };
  if (typeof ficha === "string") return { erro: ficha };
  if (id === u.id && !ativo) return { erro: "Você não pode bloquear o seu próprio acesso." };
  if (!(await one("select 1 from escola.user_roles where user_id=$1 and role='aluno'", [id]))) return { erro: "Aluno não encontrado." };
  if (await one("select 1 from escola.users where lower(email)=$1 and id<>$2", [email, id])) return { erro: "Outra pessoa já usa este e-mail." };
  await tx(u.id, async (db) => {
    await db.query("update escola.users set name=$2,email=$3,active=$4 where id=$1", [id, nome, email, ativo]);
    if (!ativo) await db.query("delete from escola.sessions where user_id=$1", [id]);
    await gravarFicha(db, id, ficha, t(f, "observacoes", 2000) || null, u.id);
  });
  atualiza();
  return { ok: "Cadastro atualizado." };
}
export async function matricularAluno(id: string, _: Retorno, f: FormData): Promise<Retorno> {
  const u = await coord();
  const turma = t(f, "turma"), de = t(f, "de");
  if (!uuid(turma)) return { erro: "Escolha a turma." };
  const r = await comAviso(() => tx(u.id, async (db) => {
    if (!(await one("select 1 from escola.user_roles where user_id=$1 and role='aluno'", [id], db))) throw new Aviso("Aluno não encontrado.");
    const e = await matricularEm(db, turma, id); if (e) throw new Aviso(e);
    if (uuid(de) && de !== turma) await db.query("update escola.enrollments set status='cancelada' where class_id=$1 and student_id=$2", [de, id]);
    return null;
  }));
  if (r) return r;
  atualiza();
  return { ok: uuid(de) && de !== turma ? "Transferência feita. O histórico da turma anterior foi mantido." : "Matrícula feita." };
}
export async function matricularExistentes(classId: string, _: Retorno, f: FormData): Promise<Retorno> {
  const u = await coord();
  const ids = f.getAll("aluno").filter(uuid).slice(0, 200);
  if (!ids.length) return { erro: "Marque pelo menos um aluno." };
  const r = await comAviso(() => tx(u.id, async (db) => {
    for (const id of ids) { if (!(await one("select 1 from escola.user_roles where user_id=$1 and role='aluno'", [id], db))) throw new Aviso("Aluno não encontrado."); const e = await matricularEm(db, classId, id); if (e) throw new Aviso(e); }
    return null;
  }));
  if (r) return r;
  atualiza();
  return { ok: ids.length === 1 ? "1 aluno matriculado." : `${ids.length} alunos matriculados.` };
}

export async function registrarPastoral(studentId: string, _: Retorno, f: FormData): Promise<Retorno> {
  const u = await coord();
  const nota = t(f, "nota", 5000);
  if (nota.length < 5) return { erro: "Escreva o registro." };
  if (!(await one("select 1 from escola.user_roles where user_id=$1 and role='aluno'", [studentId]))) return { erro: "Aluno não encontrado." };
  await tx(u.id, (db) => db.query("insert into escola.pastoral_records(student_id,author_id,note) values ($1,$2,$3)", [studentId, u.id, nota]));
  atualiza();
  return { ok: "Registro guardado. Só você e quem você autorizar podem ler." };
}
export async function liberarPastoral(recordId: string, _: Retorno, f: FormData): Promise<Retorno> {
  const u = await coord();
  const para = t(f, "para");
  if (!uuid(para)) return { erro: "Escolha a pessoa." };
  if (!(await one("select 1 from escola.pastoral_records where id=$1 and author_id=$2", [recordId, u.id]))) return { erro: "Só quem escreveu pode autorizar a leitura." };
  if (!(await one("select 1 from escola.user_roles r join escola.users x on x.id=r.user_id where r.user_id=$1 and r.role='coordenacao' and x.active", [para]))) return { erro: "Escolha alguém da coordenação." };
  await tx(u.id, (db) => db.query("insert into escola.pastoral_access(record_id,user_id,granted_by) values ($1,$2,$3) on conflict do nothing", [recordId, para, u.id]));
  atualiza();
  return { ok: "Leitura autorizada." };
}

const seq = (s: string, dias: number) => { const d = new Date(`${s}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + dias); return d.toISOString().slice(0, 10); };
export async function gerarCalendario(classId: string, _: Retorno, f: FormData): Promise<Retorno> {
  const u = await coord();
  const disc = Number(t(f, "disciplina")), inicio = t(f, "inicio"), passo = Number(t(f, "intervalo"));
  if (!(disc >= 1 && disc <= 6)) return { erro: "Escolha a disciplina." };
  if (!/^\d{4}-\d\d-\d\d$/.test(inicio) || Number.isNaN(+new Date(inicio))) return { erro: "Escolha a data do primeiro encontro." };
  if (![7, 14].includes(passo)) return { erro: "Escolha de quanto em quanto tempo a turma se reúne." };
  const n = await tx(u.id, async (db) => {
    await db.query("select 1 from escola.classes where id=$1 for update", [classId]);
    const aulas = await q<{ id: string; position: number }>("select l.id,l.position from escola.lessons l where l.subject_id=$2 and not exists(select 1 from escola.encounter_lessons e where e.class_id=$1 and e.lesson_id=l.id) order by l.position", [classId, disc], db);
    const noites = new Map<number, string[]>();
    for (const a of aulas) { const k = Math.ceil(a.position / 2); noites.set(k, [...(noites.get(k) ?? []), a.id]); }
    let i = 0;
    for (const par of noites.values()) {
      const e = await one<{ id: string }>("insert into escola.encounters(class_id,held_on) values ($1,$2) returning id", [classId, seq(inicio, i++ * passo)], db);
      for (let s = 0; s < par.length; s++) await db.query("insert into escola.encounter_lessons(encounter_id,class_id,lesson_id,slot) values ($1,$2,$3,$4)", [e!.id, classId, par[s], s + 1]);
    }
    return i;
  });
  if (!n) return { erro: "Todas as aulas desta disciplina já estão no calendário da turma." };
  atualiza();
  return { ok: n === 1 ? "1 encontro criado." : `${n} encontros criados.` };
}
export async function remarcarEncontro(id: string, _: Retorno, f: FormData): Promise<Retorno> {
  const u = await coord();
  const data = t(f, "data");
  const e = await one<{ chamada: boolean; closed_at: Date | null }>("select closed_at,exists(select 1 from escola.attendance a where a.encounter_id=e.id) chamada from escola.encounters e where id=$1", [id]);
  if (!e) return { erro: "Encontro não encontrado." };
  if (f.get("acao") === "excluir") {
    if (e.chamada || e.closed_at) return { erro: "Este encontro já tem chamada e precisa ficar no histórico." };
    await tx(u.id, async (db) => { await db.query("delete from escola.encounter_lessons where encounter_id=$1", [id]); await db.query("delete from escola.encounters where id=$1", [id]); });
    atualiza();
    return { ok: "Encontro desmarcado." };
  }
  if (!/^\d{4}-\d\d-\d\d$/.test(data)) return { erro: "Escolha a nova data." };
  await tx(u.id, (db) => db.query("update escola.encounters set held_on=$2 where id=$1", [id, data]));
  atualiza();
  return { ok: "Data alterada." };
}

export async function enviarComunicado(_: Retorno, f: FormData): Promise<Retorno> {
  const u = await coord();
  const para = t(f, "para"), titulo = t(f, "titulo", 120), corpo = t(f, "mensagem", 4000);
  if (titulo.length < 3 || corpo.length < 5) return { erro: "Escreva o título e a mensagem." };
  if (!["alunos", "facilitadores", "todos"].includes(para) && !uuid(para)) return { erro: "Escolha quem vai receber." };
  const quem = await q<{ id: string }>(uuid(para) ? "select student_id id from escola.enrollments where class_id=$1 and status='ativa' union select user_id from escola.class_facilitators where class_id=$1"
    : "select distinct r.user_id id from escola.user_roles r join escola.users x on x.id=r.user_id where x.active and ($1='todos' or r.role::text=case $1 when 'alunos' then 'aluno' else 'facilitador' end)", [para]);
  if (!quem.length) return { erro: "Ainda não há ninguém neste grupo." };
  await tx(u.id, async (db) => {
    const a = await one<{ id: string }>("insert into escola.announcements(audience,class_id,title,body,author_id) values ($1,$2,$3,$4,$5) returning id", [uuid(para) ? "turma" : para, uuid(para) ? para : null, titulo, corpo, u.id], db);
    await db.query("insert into escola.notifications(user_id,title,body,announcement_id) select unnest($1::uuid[]),$2,$3,$4", [quem.map((x) => x.id), titulo, corpo, a!.id]);
  });
  atualiza();
  return { ok: `Comunicado enviado para ${quem.length === 1 ? "1 pessoa" : `${quem.length} pessoas`}.` };
}

export async function emitirCertificado(classId: string, studentId: string, _: Retorno, __: FormData): Promise<Retorno> {
  const u = await coord();
  const r = await one<{ sit: string; ok: boolean }>("select max(situacao_curso) sit,bool_and(regra_validada) ok from escola.resultado_curso($1,$2)", [classId, studentId]);
  if (r?.sit !== "aprovado") return { erro: "Este aluno ainda não foi aprovado nas seis disciplinas." };
  if (!r.ok) return { erro: "Confirme primeiro a regra de conclusão, em Regras." };
  await tx(u.id, async (db) => {
    const c = await one<{ id: string }>("insert into escola.certificates(student_id,class_id,validated_by) values ($1,$2,$3) on conflict (student_id,class_id) do nothing returning id", [studentId, classId, u.id], db);
    await db.query("update escola.enrollments set status='concluida' where class_id=$1 and student_id=$2 and status='ativa'", [classId, studentId]);
    if (c) await notify(db, [studentId], "Seu certificado está pronto", "Parabéns pela conclusão da Escola de Liderança.", `/certificado/${c.id}`);
  });
  atualiza();
  return { ok: "Certificado emitido." };
}

export async function abrirInscricoes(classId: string, abrir: boolean) {
  const u = await coord();
  await tx(u.id, (db) => db.query("update escola.classes set signup_code=$2 where id=$1", [classId, abrir ? randomBytes(9).toString("base64url") : null]));
  atualiza();
}
/** Publica: quem tem o link da turma pede a vaga. Nada vira conta sem a aprovacao da coordenacao. */
export async function inscrever(codigo: string, _: Retorno, f: FormData): Promise<Retorno> {
  const c = await one<{ id: string }>("select id from escola.classes where signup_code=$1 and active", [codigo]);
  if (!c) return { erro: "As inscrições desta turma foram encerradas." };
  const nome = t(f, "nome", 120), email = t(f, "email", 200).toLowerCase(), ficha = lerFicha(f, true), origem = await ip();
  if (nome.length < 5 || !nome.includes(" ")) return { erro: "Digite o seu nome completo." };
  if (!emailOk(email)) return { erro: "Digite um e-mail válido." };
  if (typeof ficha === "string") return { erro: ficha };
  if (f.get("aceite") !== "on") return { erro: "Leia e marque o aviso de privacidade." };
  if (t(f, "site")) return { ok: "Inscrição enviada." };
  const n = (await one<{ n: number }>("select count(*)::int n from escola.applications where (($2<>'' and ip=$2) or lower(email)=$1) and created_at>now()-interval '1 hour'", [email, origem]))!.n;
  if (n >= 20) return { erro: "Muitas inscrições seguidas. Tente de novo mais tarde." };
  await tx(null, async (db) => {
    const r = await one("insert into escola.applications(class_id,name,email,phone,birth_date,city,congregation,cell,leader,guardian,ip) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) on conflict do nothing returning id", [c.id, nome, email, ficha.fone, ficha.nasc, ficha.cidade, ficha.congregacao, ficha.celula, ficha.lider, ficha.responsavel, origem], db);
    if (r) await notify(db, (await q<{ user_id: string }>("select r.user_id from escola.user_roles r join escola.users u on u.id=r.user_id where r.role='coordenacao' and u.active", [], db)).map((x) => x.user_id), "Nova inscrição", "Uma pessoa pediu vaga em uma turma.", "/coordenacao/inscricoes");
  });
  revalidatePath("/coordenacao", "layout");
  return { ok: "Inscrição recebida! A coordenação confere os dados e envia o seu acesso." };
}
export async function decidirInscricao(id: string, _: ComSenhas, f: FormData): Promise<ComSenhas> {
  const u = await coord();
  const aprova = f.get("acao") === "aprovar";
  const r = await comAviso(() => tx(u.id, async (db) => {
    const a = await one<{ class_id: string; name: string; email: string; phone: string; birth_date: string | null; city: string | null; congregation: string | null; cell: string | null; leader: string | null; guardian: string | null }>("select * from escola.applications where id=$1 and status='pendente' for update", [id], db);
    if (!a) throw new Aviso("Esta inscrição já foi respondida.");
    await db.query("update escola.applications set status=$2,decided_by=$3,decided_at=now() where id=$1", [id, aprova ? "aprovada" : "recusada", u.id]);
    if (!aprova) return { a, senha: null };
    const p = await pessoa(db, a.name, a.email, "aluno");
    // Quem ja tem conta mantem a ficha atual: o formulario publico nao altera cadastro existente.
    if (p.senha) await gravarFicha(db, p.id, { fone: a.phone, nasc: a.birth_date, cidade: a.city, congregacao: a.congregation, celula: a.cell, lider: a.leader, responsavel: a.guardian }, undefined, u.id);
    const e = await matricularEm(db, a.class_id, p.id); if (e) throw new Aviso(e);
    return { a, senha: p.senha };
  }));
  if ("erro" in r) return r;
  atualiza();
  return { ok: aprova ? (r.senha ? `${r.a.name}: matrícula feita.` : `${r.a.name}: matrícula feita com a conta que já existia.`) : "Inscrição recusada.", senhas: r.senha ? [{ nome: r.a.name, email: r.a.email, senha: r.senha, fone: r.a.phone }] : undefined };
}

export async function novaTurma(_: Retorno, f: FormData): Promise<Retorno> { return gravarTurma(null, f); }
export async function editarTurma(id: string, _: Retorno, f: FormData): Promise<Retorno> { return gravarTurma(id, f); }
async function gravarTurma(id: string | null, f: FormData): Promise<Retorno> {
  const u = await coord();
  const nome = t(f, "nome", 120), vagas = t(f, "vagas"), inicio = t(f, "inicio");
  if (nome.length < 3) return { erro: "Dê um nome para a turma." };
  if (vagas && !(Number.isInteger(+vagas) && +vagas > 0 && +vagas <= 2000)) return { erro: "Vagas: use um número inteiro." };
  if (inicio && !/^\d{4}-\d\d-\d\d$/.test(inicio)) return { erro: "Confira a data de início." };
  if (await one("select 1 from escola.classes where lower(name)=lower($1) and ($2::uuid is null or id<>$2)", [nome, id])) return { erro: "Já existe uma turma com este nome." };
  const v = [nome, t(f, "periodo", 60) || null, inicio || null, t(f, "horario", 80) || null, t(f, "local", 120) || null, vagas ? +vagas : null];
  const { criarAtividades } = await import("@/lib/progresso");
  const novo = await tx(u.id, async (db) => {
    const c = id ? await one<{ id: string }>("update escola.classes set name=$1,period=$2,starts_on=$3,schedule=$4,place=$5,capacity=$6,active=$8 where id=$7 returning id", [...v, id, f.get("ativa") === "on"], db)
      : await one<{ id: string }>("insert into escola.classes(name,period,starts_on,schedule,place,capacity) values ($1,$2,$3,$4,$5,$6) returning id", v, db);
    await criarAtividades(db);
    return c!.id;
  });
  if (!id) redirect(`/coordenacao/turmas/${novo}`);
  atualiza();
  return { ok: "Turma salva." };
}
