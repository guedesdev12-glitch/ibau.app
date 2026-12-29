// Turma ficticia para homologacao. Pessoas inventadas; textos das aulas marcados como exemplo.
// As perguntas falam do uso da plataforma: nenhum ensino biblico e inventado aqui.
import { randomBytes, scryptSync } from "node:crypto";
// Mesmo formato de src/lib/auth.ts
const hash = (s) => { const sal = randomBytes(16); return `scrypt$${sal.toString("base64")}$${scryptSync(s.normalize("NFKC"), sal, 32, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }).toString("base64")}`; };
const TURMA = "Turma Piloto (demonstração)";
const ALUNOS = [["aluno", "Ana Ribeiro"], ["bruno", "Bruno Sales"], ["carla", "Carla Nunes"], ["daniel", "Daniel Freitas"], ["elisa", "Elisa Moura"], ["felipe", "Felipe Antunes"], ["igor", "Igor Batista"], ["julia", "Júlia Campos"]];
const QUESTOES = [
  [["multipla_escolha", "Quanto do vídeo você precisa assistir para liberar as questões desta aula?", ["Qualquer trecho", "Pelo menos 90%", "Só o final"], 1, "O mínimo desta aula é 90%. A equipe pode ajustar esse número em cada aula."],
   ["verdadeiro_falso", "Se você parar o vídeo no meio, pode continuar depois do mesmo ponto.", null, true, "O ponto em que você parou fica guardado na sua conta."],
   ["multipla_escolha", "O que o QR Code do manual abre?", ["Um vídeo solto", "A página desta aula", "A página inicial"], 1, "O código leva sempre à página da aula, mesmo quando o conteúdo é atualizado."]],
  [["multipla_selecao", "O que você encontra na página de cada aula? Marque todas as certas.", ["O vídeo", "As questões", "A prática da semana", "As notas dos colegas"], [0, 1, 2], "As notas são vistas só por você e pela equipe."],
   ["associacao", "Ligue cada parte da jornada ao lugar onde ela acontece.", { esquerda: ["Videoaula", "Laboratório", "Prática"], direita: ["No encontro presencial", "No dia a dia", "No celular ou computador"] }, [2, 0, 1], "O digital prepara, o encontro treina e a prática leva para a vida."]],
  [["verdadeiro_falso", "O facilitador escreve uma devolutiva para a sua prática.", null, true, "Você recebe um aviso quando a devolutiva chega."],
   ["discursiva", "Em poucas linhas, o que mais ajudou você a acompanhar esta aula?", null, null, null]],
  [["multipla_escolha", "Onde você acompanha suas notas?", ["Na área Notas", "No manual impresso", "Só no fim do curso"], 0, "A área Notas mostra cada componente e o peso dele."],
   ["verdadeiro_falso", "Depois do prazo, nenhuma atividade pode ser recuperada.", null, false, "Quando a equipe abre um período de recuperação, a atividade continua disponível até a nova data."]],
];
export async function seedDemo(db) {
  const senha = process.env.DEMO_PASSWORD;
  if (!senha || senha.length < 10) throw new Error("SEED_DEMO=1 exige DEMO_PASSWORD com 10 ou mais caracteres");
  const um = async (s, p = []) => (await db.query(s, p)).rows[0];
  if (await um("select 1 from escola.classes where name=$1", [TURMA])) return console.log("demonstracao ja existe");
  await db.query("begin");
  try {
    const pessoa = async (login, nome, papel, dias = 0) => {
      const { id } = await um("insert into escola.users(name,email,password_hash,must_change_password,last_seen_at) values ($1,$2,$3,false,now()-$4*interval '1 day') returning id", [nome, `${login}@exemplo.com`, hash(senha), dias]);
      await db.query("insert into escola.user_roles values ($1,$2)", [id, papel]);
      await db.query("insert into escola.consents(user_id,document,version) values ($1,'privacidade','rascunho-1')", [id]);
      return id;
    };
    const coord = await pessoa("coordenacao", "Helena Prado", "coordenacao");
    await db.query("select set_config('app.user_id',$1,true)", [coord]);
    await pessoa("suporte", "Renato Lima", "admin_tecnico");
    const fac = await pessoa("facilitador", "Marcos Teles", "facilitador");
    const dias = { felipe: 26, daniel: 4, elisa: 6 };
    const al = {};
    for (const [l, n] of ALUNOS) al[l] = await pessoa(l, n, "aluno", dias[l] ?? 0);

    const aulas = (await db.query("select l.id,l.position,v.id v,v.title from escola.lessons l join lateral (select id,title from escola.lesson_versions x where x.lesson_id=l.id and x.state='rascunho' order by version desc limit 1) v on true where l.subject_id=1 and l.position<=5 order by l.position")).rows;
    if (aulas.length < 5) throw new Error("Curriculo nao encontrado: carregue as aulas antes da demonstracao");
    const ex = "Texto de exemplo. O conteúdo oficial será escrito e aprovado pela IBAU.";
    for (const a of aulas) {
      await db.query("update escola.lesson_versions set great_truth=$2,objective=$2,bible_texts='Referências a definir pela IBAU.',summary=$2,guidance='Assista ao vídeo, responda às questões e registre a prática antes do encontro.',video_provider='arquivo',video_ref='/video-demonstracao.mp4',video_seconds=60,task_title=$3,task_instructions=$4,created_by=$5 where id=$1",
        [a.v, ex, "Conte como foi a sua semana", "Atividade de exemplo. Escreva em poucas linhas como você organizou o seu tempo para a aula desta semana e o que pretende manter na próxima.", coord]);
      for (const [i, [k, p, o, r, j]] of (QUESTOES[a.position - 1] ?? QUESTOES[0]).entries())
        await db.query("insert into escola.questions(lesson_version_id,kind,prompt,options,answer_key,justification,position) values ($1,$2,$3,$4,$5,$6,$7)", [a.v, k, p, o && JSON.stringify(o), r === null ? null : JSON.stringify(r), j, i + 1]);
      await db.query("insert into escola.facilitator_guides values ($1,$2) on conflict (lesson_version_id) do update set content=excluded.content", [a.v, JSON.stringify({ preparacao: ex, roteiro: ex, respostas: ex, cuidados: ex, conexao: ex })]);
      await db.query("update escola.lesson_versions set state='em_revisao' where id=$1", [a.v]);
      if (a.position === 5) continue;
      await db.query("update escola.lesson_versions set state='publicado',published_at=now() where id=$1", [a.v]);
      await db.query("update escola.lessons set published_version_id=$2 where id=$1", [a.id, a.v]);
    }
    const t = (await um("insert into escola.classes(name,period) values ($1,'Homologação') returning id", [TURMA])).id;
    for (const d of [1, 2]) await db.query("insert into escola.class_facilitators values ($1,$2,$3)", [t, d, fac]);
    for (const id of Object.values(al)) await db.query("insert into escola.enrollments(class_id,student_id) values ($1,$2)", [t, id]);
    const atv = {};
    for (const a of aulas.slice(0, 4)) {
      const passado = a.position <= 2;
      for (const k of ["questionario", "tarefa"]) atv[`${a.position}${k[0]}`] = (await um(`insert into escola.activities(class_id,lesson_id,kind,title,max_attempts,due_at,recovery_until,show_answers,rubric)
        values ($1,$2,$3,$4,$5,date_trunc('day',now())+$6*interval '1 day'+interval '1 hour',case when $7 then date_trunc('day',now())+interval '12 days' end,$8,$9) returning id`,
        [t, a.id, k, k === "tarefa" ? "Conte como foi a sua semana" : "Questionário", k === "tarefa" ? null : 3, passado ? -2 : 8, passado, k === "tarefa" ? "nunca" : "apos_envio", k === "tarefa" ? JSON.stringify([{ nome: "Clareza", peso: 1 }, { nome: "Compromisso com a prática", peso: 2 }]) : null])).id;
    }
    const video = (quem, n, pct) => { const a = aulas[n - 1], s = Math.round(60 * pct / 100); return db.query("insert into escola.video_progress(class_id,student_id,lesson_id,lesson_version_id,last_second,watched_percent,completed_at,segments) values ($1,$2,$3,$4,$5,$6,$7,$8)", [t, al[quem], a.id, a.v, pct >= 90 ? 0 : s, pct, pct >= 90 ? new Date() : null, JSON.stringify([[0, s]])]); };
    const quiz = async (quem, n, erradas = 0) => {
      const qs = (await db.query("select id,kind,options,answer_key from escola.questions where lesson_version_id=$1 order by position", [aulas[n - 1].v])).rows;
      const respostas = {}, acertos = {}; let ok = 0, abertas = 0;
      qs.forEach((x, i) => {
        if (x.kind === "discursiva") { abertas++; respostas[x.id] = "Poder pausar o vídeo e voltar depois do mesmo ponto."; acertos[x.id] = null; return; }
        const certa = i >= erradas; if (certa) ok++; acertos[x.id] = certa;
        respostas[x.id] = certa ? x.answer_key : x.kind === "verdadeiro_falso" ? !x.answer_key : x.kind === "multipla_escolha" ? (x.answer_key + 1) % x.options.length : x.kind === "multipla_selecao" ? [0] : [...x.answer_key].reverse();
      });
      const num = (await um("select coalesce(max(number),0)+1 n from escola.attempts where activity_id=$1 and student_id=$2", [atv[`${n}q`], al[quem]])).n;
      await db.query("insert into escola.attempts(activity_id,class_id,student_id,number,lesson_version_id,answers,submitted_at,score) values ($1,$2,$3,$4,$5,$6,now()-interval '3 days',$7)", [atv[`${n}q`], t, al[quem], num, aulas[n - 1].v, JSON.stringify({ respostas, acertos }), abertas ? null : Math.round(ok / qs.length * 10000) / 100]);
    };
    const tarefa = async (quem, n, nota, fb) => {
      await db.query("insert into escola.attempts(activity_id,class_id,student_id,number,lesson_version_id,body,submitted_at,score,feedback,graded_by,graded_at,answers) values ($1,$2,$3,1,$4,$5,now()-interval '3 days',$6,$7,$8,$9,$10)",
        [atv[`${n}t`], t, al[quem], aulas[n - 1].v, "Separei dois horários fixos na semana para assistir à aula e responder com calma. Na próxima quero deixar o manual já aberto na página certa.", nota, fb ?? null, nota == null ? null : fac, nota == null ? null : new Date(), nota == null ? null : JSON.stringify({ rubrica: [nota, nota] })]);
      if (nota != null) await db.query("insert into escola.notifications(user_id,title,body,href) values ($1,'Você recebeu uma devolutiva',$2,$3)", [al[quem], aulas[n - 1].title, `/aulas/d1-aula-${n}`]);
    };
    const completa = async (quem, n, nota = 90, fb = "Boa organização. Mantenha esses horários nas próximas semanas.") => { await video(quem, n, 100); await quiz(quem, n); await tarefa(quem, n, nota, fb); };
    await db.query("select set_config('app.user_id',$1,true)", [fac]);
    await completa("aluno", 1, 95); await completa("aluno", 2, 88); await video("aluno", 3, 40);
    await completa("bruno", 1); await completa("bruno", 2); await video("bruno", 3, 100); await quiz("bruno", 3); await completa("bruno", 4, null, null);
    await completa("carla", 1); await video("carla", 2, 100); await quiz("carla", 2); await tarefa("carla", 2, null);
    await completa("daniel", 1); await video("daniel", 2, 55);
    await video("elisa", 1, 100); await quiz("elisa", 1, 2); await tarefa("elisa", 1, 60, "Conte com mais detalhes o que você pretende manter."); await video("elisa", 2, 100); await quiz("elisa", 2, 1);
    await completa("igor", 1); await completa("igor", 2); await video("igor", 3, 100); await quiz("igor", 3); await tarefa("igor", 3, null);
    await completa("julia", 1); await completa("julia", 2, 92);

    for (const [d, a, fechado] of [[-3, [0, 1], true], [4, [2, 3], false]]) {
      const e = (await um("insert into escola.encounters(class_id,held_on,integrating_question,bridge_phrase,closing_practices,closed_at) values ($1,current_date+$2::int,$3,$3,$3,$4) returning id", [t, d, "Texto de exemplo, a definir pela IBAU.", fechado ? new Date() : null])).id;
      for (const [i, x] of a.entries()) await db.query("insert into escola.encounter_lessons(encounter_id,class_id,lesson_id,slot) values ($1,$2,$3,$4)", [e, t, aulas[x].id, i + 1]);
      if (fechado) for (const [l, id] of Object.entries(al)) await db.query("insert into escola.attendance(encounter_id,class_id,student_id,present,participation,recorded_by) values ($1,$2,$3,$4,$5,$6)", [e, t, id, l !== "felipe", l === "aluno" ? "Participou bem do laboratório." : null, fac]);
    }
    await db.query("insert into escola.interventions(class_id,student_id,author_id,note) values ($1,$2,$3,'Exemplo: enviei mensagem para combinar um horário de recuperação.')", [t, al.felipe, fac]);
    await db.query("commit");
    console.log("demonstracao criada");
  } catch (e) { await db.query("rollback"); throw e; }
}
