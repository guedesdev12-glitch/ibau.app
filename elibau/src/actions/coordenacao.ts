"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirPapel, hashSenha, type Role } from "@/lib/auth";
import { notify, one, q, tx, type Db } from "@/lib/db";
import { fimDoDia, inicioDoDia } from "@/lib/format";
import { emailOk, FICHA_VAZIA, gravarFicha, matricularEm, pessoa, senhaTemporaria, texto as t, type ComSenhas } from "@/lib/pessoas";
import { conferir, guardar } from "@/lib/arquivos";
import { digitos } from "@/lib/zap";
import { criarAtividades } from "@/lib/progresso";
import { idYoutube } from "@/lib/video";
import { COMPONENTE, PAPEL, type Retorno } from "@/lib/tipos";

const PAPEIS = Object.keys(PAPEL) as Role[];
const coord = () => exigirPapel("coordenacao");
const atualiza = () => revalidatePath("/", "layout");

export async function criarPessoa(_: ComSenhas, f: FormData): Promise<ComSenhas> {
  const u = await exigirPapel("coordenacao", "admin_tecnico");
  const nome = t(f, "nome", 120), email = t(f, "email", 200).toLowerCase(), papel = t(f, "papel") as Role;
  if (nome.length < 3) return { erro: "Digite o nome completo." };
  if (!emailOk(email)) return { erro: "Digite um e-mail válido." };
  if (!PAPEIS.includes(papel)) return { erro: "Escolha o perfil." };
  if (await one("select 1 from escola.users where lower(email)=$1", [email])) return { erro: "Já existe uma pessoa com este e-mail." };
  const r = await tx(u.id, (db) => pessoa(db, nome, email, papel));
  atualiza();
  return { ok: `${nome} foi cadastrado(a).`, senhas: [{ nome, email, senha: r.senha! }] };
}
export async function novaSenha(userId: string, _: ComSenhas, __: FormData): Promise<ComSenhas> {
  const u = await exigirPapel("coordenacao", "admin_tecnico");
  const senha = senhaTemporaria(), hash = await hashSenha(senha);
  const p = await tx(u.id, async (db) => {
    await db.query("delete from escola.sessions where user_id=$1", [userId]);
    return one<{ name: string; email: string; fone: string | null }>("update escola.users set password_hash=$2,must_change_password=true where id=$1 returning name,email,(select phone from escola.profiles p where p.user_id=id) fone", [userId, hash], db);
  });
  return p ? { ok: "Senha temporária criada.", senhas: [{ nome: p.name, email: p.email, senha, fone: p.fone ?? undefined }] } : { erro: "Pessoa não encontrada." };
}
export async function salvarPessoa(userId: string, _: Retorno, f: FormData): Promise<Retorno> {
  const u = await exigirPapel("coordenacao", "admin_tecnico");
  const papeis = PAPEIS.filter((p) => f.get(`papel_${p}`) === "on"), ativo = f.get("ativo") === "on", nome = t(f, "nome", 120);
  if (!papeis.length) return { erro: "Marque pelo menos um perfil." };
  if (nome.length < 3) return { erro: "Digite o nome completo." };
  if (userId === u.id && (!ativo || !papeis.some((p) => u.roles.includes(p) && p !== "aluno" && p !== "facilitador"))) return { erro: "Você não pode remover o seu próprio acesso." };
  await tx(u.id, async (db) => {
    await db.query("update escola.users set name=$2,active=$3 where id=$1", [userId, nome, ativo]);
    await db.query("delete from escola.user_roles where user_id=$1 and not (role::text = any($2))", [userId, papeis]);
    for (const p of papeis) await db.query("insert into escola.user_roles(user_id,role) values ($1,$2) on conflict do nothing", [userId, p]);
    if (!ativo) await db.query("delete from escola.sessions where user_id=$1", [userId]);
  });
  atualiza();
  return { ok: "Alterações salvas." };
}

export async function matricular(classId: string, _: ComSenhas, f: FormData): Promise<ComSenhas> {
  const u = await coord();
  const linhas = t(f, "alunos").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!linhas.length) return { erro: "Cole pelo menos um aluno." };
  if (linhas.length > 60) return { erro: "Matricule até 60 alunos por vez." };
  const lista = linhas.map((l) => { const p = l.split(/[;,\t]/).map((x) => x.trim()); return { nome: p[0] ?? "", email: (p[1] ?? "").toLowerCase(), fone: p[2] ? digitos(p[2]) : null, foneRuim: !!p[2] && !digitos(p[2]), lider: (p[3] ?? "").slice(0, 120), discipulador: (p[4] ?? "").slice(0, 120) }; });
  const ruim = lista.findIndex((p) => p.nome.length < 3 || !emailOk(p.email) || p.foneRuim || p.lider.length < 3 || p.discipulador.length < 3);
  if (ruim >= 0) return { erro: `Confira a linha ${ruim + 1}: use "Nome completo; email@exemplo.com; (11) 90000-0000; Nome do líder; Nome do discipulador". Sem celular, deixe o espaço vazio entre os pontos e vírgulas.` };
  let senhas: NonNullable<ComSenhas>["senhas"];
  try { senhas = await tx(u.id, async (db) => {
    const s: NonNullable<ComSenhas>["senhas"] = [];
    for (const p of lista) {
      const r = await pessoa(db, p.nome, p.email, "aluno");
      const e = await matricularEm(db, classId, r.id);
      if (e) throw new Error(`AVISO:${e}`);
      if (r.senha) { await gravarFicha(db, r.id, { ...FICHA_VAZIA, fone: p.fone, lider: p.lider, discipulador: p.discipulador }, undefined, u.id); s.push({ nome: p.nome, email: p.email, senha: r.senha, fone: p.fone ?? undefined }); }
    }
    return s;
  }); } catch (e) { const m = (e as Error).message; if (m.startsWith("AVISO:")) return { erro: m.slice(6) }; throw e; }
  atualiza();
  return { ok: `${lista.length === 1 ? "1 aluno matriculado" : `${lista.length} alunos matriculados`}.`, senhas };
}
export async function mudarMatricula(classId: string, studentId: string, _: Retorno, f: FormData): Promise<Retorno> {
  const u = await coord();
  const s = t(f, "status");
  if (!["ativa", "concluida", "trancada", "cancelada"].includes(s)) return { erro: "Situação inválida." };
  await tx(u.id, (db) => db.query("update escola.enrollments set status=$3 where class_id=$1 and student_id=$2", [classId, studentId, s]));
  atualiza();
  return { ok: "Matrícula atualizada." };
}
/** Um professor por disciplina: sao dois por modulo, na mesma turma. Trocar o nome troca o professor; deixar vazio libera a vaga. */
export async function definirProfessores(classId: string, disciplinas: number[], _: Retorno, f: FormData): Promise<Retorno> {
  const u = await coord(), par = disciplinas.filter((d) => d >= 1 && d <= 6).map((d) => [d, t(f, `d${d}`)] as const);
  for (const [, p] of par) if (p && !(await one("select 1 from escola.user_roles where user_id::text=$1 and role='facilitador'", [p]))) return { erro: "Esta pessoa não tem o perfil de facilitador." };
  await tx(u.id, async (db) => { for (const [d, p] of par) {
    await db.query("delete from escola.class_facilitators where class_id=$1 and subject_id=$2 and user_id is distinct from $3::uuid", [classId, d, p || null]);
    if (p) await db.query("insert into escola.class_facilitators values ($1,$2,$3) on conflict do nothing", [classId, d, p]);
  } });
  atualiza();
  return { ok: "Professores salvos. Cada um acompanha a turma e corrige a sua disciplina." };
}
export async function salvarAtividade(id: string, _: Retorno, f: FormData): Promise<Retorno> {
  const u = await coord();
  const max = t(f, "max"), rub = t(f, "rubrica").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => { const [nome, p] = l.split("|").map((x) => x.trim()); return { nome, peso: Number(p ?? 1) }; });
  const abre = t(f, "abre"), prazo = t(f, "prazo"), rec = t(f, "recuperacao");
  if (max && !(Number.isInteger(+max) && +max > 0 && +max <= 20)) return { erro: "Tentativas: use um número de 1 a 20." };
  if (rub.some((r) => !r.nome || !(r.peso > 0))) return { erro: "Rubrica: use uma linha por critério, como \"Clareza | 2\"." };
  if ((abre && prazo && abre > prazo) || (rec && (!prazo || rec < prazo))) return { erro: "Confira as datas: abertura, prazo e recuperação nessa ordem." };
  const show = t(f, "gabarito");
  await tx(u.id, (db) => db.query("update escola.activities set opens_at=$2,due_at=$3,recovery_until=$4,max_attempts=$5,show_answers=$6,rubric=$7 where id=$1",
    [id, inicioDoDia(abre), fimDoDia(prazo), fimDoDia(rec), max ? +max : null, ["nunca", "apos_envio", "apos_prazo"].includes(show) ? show : "nunca", rub.length ? JSON.stringify(rub) : null]));
  atualiza();
  return { ok: "Regras da atividade salvas." };
}

export async function salvarPesos(classId: string | null, _: Retorno, f: FormData): Promise<Retorno> {
  const u = await coord();
  const p = Object.keys(COMPONENTE).map((c) => [c, Number(t(f, c).replace(",", "."))] as const);
  if (p.some(([, n]) => !(n >= 0 && n <= 100))) return { erro: "Cada peso vai de 0 a 100." };
  const s = p.reduce((a, [, n]) => a + n, 0);
  if (Math.abs(s - 100) > 0.01) return { erro: `Os pesos somam ${s}%. Ajuste para 100%.` };
  await tx(u.id, async (db) => { for (const [c, n] of p) await db.query("insert into escola.grading_rules(class_id,component,weight) values ($1,$2,$3) on conflict (class_id,subject_id,component) do update set weight=excluded.weight where escola.grading_rules.weight<>excluded.weight", [classId, c, n]); });
  atualiza();
  return { ok: "Pesos salvos. As notas já foram recalculadas." };
}
export async function salvarConclusao(classId: string | null, _: Retorno, f: FormData): Promise<Retorno> {
  const u = await coord();
  const n = t(f, "nota"), fr = t(f, "frequencia");
  if (!(+n >= 0 && +n <= 100) || n === "" || (fr !== "" && !(+fr >= 0 && +fr <= 100))) return { erro: "Use valores de 0 a 100." };
  await tx(u.id, (db) => db.query("insert into escola.completion_rules(class_id,min_score,min_attendance,validated) values ($1,$2,$3,$4) on conflict (class_id,subject_id) do update set min_score=excluded.min_score,min_attendance=excluded.min_attendance,validated=excluded.validated", [classId, +n, fr === "" ? null : +fr, f.get("validada") === "on"]));
  atualiza();
  return { ok: "Regra de conclusão salva." };
}
export async function salvarAlertas(_: Retorno, f: FormData): Promise<Retorno> {
  const u = await coord();
  const k = ["pendencias_atencao", "pendencias_acompanhamento", "dias_sem_acesso_atencao", "dias_sem_acesso_prioridade", "frequencia_minima", "nota_minima"];
  const v = Object.fromEntries(k.map((x) => [x, Number(t(f, x))]));
  if (k.some((x) => !(v[x] >= (x.startsWith("freq") || x.startsWith("nota") ? 0 : 1) && v[x] <= 365))) return { erro: "Confira os números dos alertas." };
  if (v.pendencias_atencao > v.pendencias_acompanhamento || v.dias_sem_acesso_atencao > v.dias_sem_acesso_prioridade) return { erro: "O limite de atenção precisa vir antes do limite mais grave." };
  await tx(u.id, (db) => db.query("update escola.settings set value=$1,updated_by=$2,updated_at=now() where key='alertas'", [JSON.stringify(v), u.id]));
  atualiza();
  return { ok: "Limites salvos." };
}

/* ---------- Conteudo ---------- */
const editavel = async (versao: string) => (await one<{ lesson_id: string; state: string }>("select lesson_id,state::text from escola.lesson_versions where id=$1 and state in ('rascunho','em_revisao')", [versao]));

export async function salvarAula(versao: string, _: Retorno, f: FormData): Promise<Retorno> {
  const u = await coord();
  if (!(await editavel(versao))) return { erro: "Esta versão não pode mais ser editada. Crie uma nova versão." };
  const titulo = t(f, "title", 200), prov = t(f, "video_provider"), seg = t(f, "video_seconds"), pct = t(f, "min_watch_percent");
  let ref = t(f, "video_ref", 500);
  if (!titulo) return { erro: "O título é obrigatório." };
  if (prov === "youtube" && ref) { const m = idYoutube(ref); if (!m) return { erro: "Não reconheci o link do YouTube." }; ref = m; }
  if (prov === "arquivo" && ref && !/^(https:\/\/|\/)[^\s]+$/.test(ref)) return { erro: "O endereço do vídeo precisa começar com https://" };
  if (ref && !(Number.isInteger(+seg) && +seg > 0)) return { erro: "Informe a duração do vídeo em segundos." };
  if (!(+pct >= 0 && +pct <= 100)) return { erro: "O percentual mínimo vai de 0 a 100." };
  await tx(u.id, async (db) => {
    await db.query(`update escola.lesson_versions set title=$2,great_truth=$3,objective=$4,bible_texts=$5,summary=$6,guidance=$7,video_provider=$8,video_ref=$9,video_seconds=$10,transcript=$11,min_watch_percent=$12,task_title=$13,task_instructions=$14 where id=$1`,
      [versao, titulo, ...["great_truth", "objective", "bible_texts", "summary", "guidance"].map((k) => t(f, k) || null), prov === "arquivo" ? "arquivo" : "youtube", ref || null, ref ? +seg : null, t(f, "transcript", 100000) || null, +pct, t(f, "task_title", 200) || null, t(f, "task_instructions") || null]);
    const guia = Object.fromEntries(["preparacao", "roteiro", "respostas", "cuidados", "conexao"].map((k) => [k, t(f, `guia_${k}`)]));
    await db.query("insert into escola.facilitator_guides(lesson_version_id,content) values ($1,$2) on conflict (lesson_version_id) do update set content=excluded.content", [versao, JSON.stringify(guia)]);
  });
  atualiza();
  return { ok: "Aula salva." };
}
export async function salvarQuestao(versao: string, id: string | null, _: Retorno, f: FormData): Promise<Retorno> {
  const u = await coord();
  if (!(await editavel(versao))) return { erro: "Esta versão não pode mais ser editada." };
  const kind = t(f, "kind"), prompt = t(f, "prompt", 2000), just = t(f, "justification", 2000) || null;
  const linhas = t(f, "opcoes").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let options: unknown = null, key: unknown = null;
  if (!prompt) return { erro: "Escreva o enunciado." };
  if (kind === "multipla_escolha" || kind === "multipla_selecao") {
    const certas = linhas.map((l, i) => (l.startsWith("*") ? i : -1)).filter((i) => i >= 0);
    options = linhas.map((l) => l.replace(/^\*\s*/, ""));
    if (linhas.length < 2) return { erro: "Escreva pelo menos duas alternativas, uma por linha." };
    if (kind === "multipla_escolha" ? certas.length !== 1 : !certas.length) return { erro: kind === "multipla_escolha" ? "Marque uma única alternativa certa com * no começo da linha." : "Marque as alternativas certas com * no começo da linha." };
    key = kind === "multipla_escolha" ? certas[0] : certas;
  } else if (kind === "verdadeiro_falso") key = t(f, "vf") === "v";
  else if (kind === "associacao") {
    const pares = linhas.map((l) => l.split("=").map((x) => x.trim()));
    if (pares.length < 2 || pares.some((p) => p.length !== 2 || !p[0] || !p[1])) return { erro: "Associação: escreva um par por linha, como \"item = correspondência\"." };
    const dir = pares.map((p) => p[1]), ordem = dir.map((_, i) => i).sort((a, b) => dir[a].localeCompare(dir[b], "pt"));
    options = { esquerda: pares.map((p) => p[0]), direita: ordem.map((i) => dir[i]) }; key = pares.map((_, i) => ordem.indexOf(i));
  } else if (kind !== "discursiva") return { erro: "Escolha o tipo da questão." };
  const o = options == null ? null : JSON.stringify(options), k = key == null ? null : JSON.stringify(key);
  await tx(u.id, (db) => id ? db.query("update escola.questions set kind=$3,prompt=$4,options=$5,answer_key=$6,justification=$7 where id=$1 and lesson_version_id=$2", [id, versao, kind, prompt, o, k, just])
    : db.query("insert into escola.questions(lesson_version_id,kind,prompt,options,answer_key,justification,position) select $1,$2,$3,$4,$5,$6,coalesce(max(position),0)+1 from escola.questions where lesson_version_id=$1", [versao, kind, prompt, o, k, just]));
  atualiza();
  return { ok: "Questão salva." };
}
export async function excluirQuestao(versao: string, id: string) {
  const u = await coord();
  if (await editavel(versao)) await tx(u.id, (db) => db.query("delete from escola.questions where id=$1 and lesson_version_id=$2", [id, versao]));
  atualiza();
}
export async function salvarRecurso(versao: string, _: Retorno, f: FormData): Promise<Retorno> {
  const u = await coord();
  const titulo = t(f, "titulo", 200), url = t(f, "url", 1000), { arquivo, erro } = conferir(f.get("arquivo"));
  if (erro) return { erro };
  if (!(await editavel(versao))) return { erro: "Esta versão não pode mais ser editada." };
  if (!titulo) return { erro: "Dê um nome para o material." };
  if (!arquivo && !/^https:\/\/\S+$/.test(url)) return { erro: "Escolha um arquivo ou informe um link que comece com https://" };
  await tx(u.id, async (db) => { await db.query("insert into escola.resources(lesson_version_id,title,url,facilitator_only) values ($1,$2,$3,$4)", [versao, titulo, arquivo ? await guardar(db, arquivo, "material", u.id) : url, f.get("reservado") === "on"]); });
  atualiza();
  return { ok: "Material adicionado." };
}
export async function excluirRecurso(versao: string, id: string) {
  const u = await coord();
  if (await editavel(versao)) await tx(u.id, (db) => db.query("delete from escola.resources where id=$1 and lesson_version_id=$2", [id, versao]));
  atualiza();
}
export async function mudarEstado(versao: string, _: Retorno, f: FormData): Promise<Retorno> {
  const u = await coord();
  const para = t(f, "para"), motivo = t(f, "motivo", 1000);
  const v = await one<{ lesson_id: string; state: string; title: string; great_truth: string | null; objective: string | null; bible_texts: string | null; video_ref: string | null; questoes: number; publicada: string | null; slug: string }>(
    `select v.*,v.state::text,l.published_version_id publicada,l.qr_slug slug,(select count(*)::int from escola.questions x where x.lesson_version_id=v.id) questoes from escola.lesson_versions v join escola.lessons l on l.id=v.lesson_id where v.id=$1`, [versao]);
  if (!v) return { erro: "Versão não encontrada." };
  const permitido: Record<string, string[]> = { rascunho: ["em_revisao"], em_revisao: ["aprovado", "rascunho"], aprovado: ["publicado", "rascunho"], publicado: ["arquivado"], arquivado: [] };
  if (!permitido[v.state]?.includes(para)) return { erro: "Esta mudança não é permitida a partir do estado atual." };
  if (para === "publicado" || para === "aprovado") {
    const falta = [!v.great_truth && "grande verdade", !v.objective && "objetivo", !v.bible_texts && "textos bíblicos", !v.video_ref && "vídeo", !v.questoes && "questões"].filter(Boolean);
    if (falta.length) return { erro: `Antes de ${para === "publicado" ? "publicar" : "aprovar"}, complete: ${falta.join(", ")}.` };
  }
  if (((para === "publicado" && v.publicada) || para === "arquivado") && !motivo) return { erro: "Explique o motivo da mudança. Ele fica no histórico." };
  await tx(u.id, async (db) => {
    if (para === "publicado") {
      await db.query("update escola.lesson_versions set state='publicado',published_at=now(),change_reason=coalesce($2,change_reason) where id=$1", [versao, motivo || null]);
      await db.query("update escola.lessons set published_version_id=$2 where id=$1", [v.lesson_id, versao]);
      if (v.publicada) await db.query("update escola.lesson_versions set state='arquivado' where id=$1", [v.publicada]);
      await criarAtividades(db);
      if (!v.publicada) {
        const al = await q<{ student_id: string }>("select distinct e.student_id from escola.enrollments e join escola.classes c on c.id=e.class_id where c.active and e.status='ativa' and escola.aula_liberada(c.id,$1)", [v.lesson_id], db);
        await notify(db, al.map((x) => x.student_id), "Nova aula disponível", v.title, `/aulas/${v.slug}`);
      }
    } else if (para === "arquivado") {
      await db.query("update escola.lessons set published_version_id=null where id=$1 and published_version_id=$2", [v.lesson_id, versao]);
      await db.query("update escola.lesson_versions set state='arquivado' where id=$1", [versao]);
      await db.query("insert into escola.audit_log(actor_id,table_name,operation,new_row) values ($1,'lesson_versions','ARQUIVAMENTO',$2)", [u.id, JSON.stringify({ id: versao, title: v.title, motivo })]);
    } else await db.query("update escola.lesson_versions set state=$2 where id=$1", [versao, para]);
  });
  atualiza();
  return { ok: para === "publicado" ? "Aula publicada. O QR Code continua o mesmo." : para === "arquivado" ? "Aula retirada do ar." : "Estado atualizado." };
}
export async function novaVersao(lessonId: string) {
  const u = await coord();
  await tx(u.id, async (db) => {
    await db.query("select 1 from escola.lessons where id=$1 for update", [lessonId]);
    if (await one("select 1 from escola.lesson_versions where lesson_id=$1 and state in ('rascunho','em_revisao','aprovado')", [lessonId], db)) return;
    const de = await one<{ id: string }>("select id from escola.lesson_versions where lesson_id=$1 order by version desc limit 1", [lessonId], db);
    const n = await one<{ id: string }>(`insert into escola.lesson_versions(lesson_id,version,title,great_truth,objective,bible_texts,summary,guidance,video_provider,video_ref,video_seconds,transcript,min_watch_percent,task_title,task_instructions,created_by)
      select lesson_id,version+1,title,great_truth,objective,bible_texts,summary,guidance,video_provider,video_ref,video_seconds,transcript,min_watch_percent,task_title,task_instructions,$2 from escola.lesson_versions where id=$1 returning id`, [de!.id, u.id], db);
    await db.query("insert into escola.questions(lesson_version_id,kind,prompt,options,answer_key,justification,position) select $2,kind,prompt,options,answer_key,justification,position from escola.questions where lesson_version_id=$1", [de!.id, n!.id]);
    await db.query("insert into escola.resources(lesson_version_id,title,url,facilitator_only) select $2,title,url,facilitator_only from escola.resources where lesson_version_id=$1", [de!.id, n!.id]);
    await db.query("insert into escola.facilitator_guides select $2,content from escola.facilitator_guides where lesson_version_id=$1", [de!.id, n!.id]);
  });
  atualiza();
}
