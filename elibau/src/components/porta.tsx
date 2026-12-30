import Image from "next/image";
import Link from "next/link";
import type { Portal } from "@/lib/portal";
import escola from "../../public/logo-escola.webp";
import foto from "../../public/fotos/entrada.jpg";
import sala from "../../public/fotos/aulas/liderar-08.jpg";
import igreja from "../../public/fotos/aulas/crer-04.jpg";
import { Simbolo } from "./simbolo";

const Marca = ({ claro }: { claro?: boolean }) => <Link href="/" className="inline-flex items-center gap-3" aria-label="Escola de Liderança IBAU, página inicial"><Image src={claro ? "/logo-ibau-branco.png" : "/logo-ibau.png"} alt="" width={82} height={72} priority className="w-14 lg:w-[4.75rem]" /><span className="font-display text-[0.9375rem] leading-[1.15] lg:text-xl">Escola de<br />Liderança</span></Link>;
const Escola = ({ className }: { className: string }) => <Image src={escola} alt="Escola de Liderança IBAU" priority sizes="12rem" className={`h-auto ${className}`} />;

/** Tres entradas com cenas diferentes: amigos ao ar livre, sala de aula e templo. */
export function Porta({ children, logo, portal = "aluno" }: { children: React.ReactNode; logo?: boolean; portal?: Portal }) {
  if (portal === "coordenacao") return (
    <div className="sobre-cor relative isolate grid min-h-dvh place-items-center overflow-hidden bg-[#081327] px-4 pb-10 pt-24 sm:pb-14 lg:pt-14">
      <div className="absolute inset-0 -z-20"><Image src={igreja} alt="" fill priority sizes="100vw" placeholder="blur" className="respira object-cover" /></div>
      <span className="absolute inset-0 -z-10 bg-[radial-gradient(70%_80%_at_50%_45%,rgb(8_19_39/.55),rgb(8_19_39/.93))]" aria-hidden />
      <Simbolo className="absolute left-1/2 top-1/2 -z-10 w-[max(74vw,52rem)] -translate-x-1/2 -translate-y-1/2 opacity-20 max-sm:w-[130vw]" />
      <div className="absolute left-5 top-5 text-white sm:left-10 sm:top-8">{<Marca claro />}</div>
      <main className="mod-coord entra w-full max-w-[29rem] rounded-[1.75rem] bg-white px-6 py-8 text-tinta shadow-[0_40px_90px_-20px_rgb(0_0_0/.75)] sm:px-10 sm:py-10">{logo && <Escola className="mb-4 w-24" />}{children}</main>
    </div>);
  if (portal === "professor") return (
    <div className="mod-viver flex min-h-dvh flex-col bg-[#04351d] lg:h-dvh lg:min-h-0 lg:flex-row-reverse lg:overflow-hidden">
      <div className="sobre-cor relative isolate h-[17rem] shrink-0 overflow-hidden text-white sm:h-[22rem] lg:h-auto lg:flex-1">
        <div className="absolute inset-0 -z-20"><Image src={sala} alt="" fill priority sizes="(min-width:1024px) 62vw, 100vw" placeholder="blur" className="respira object-cover" /></div><span className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(4_53_29/.72),rgb(4_53_29/.28)_40%,rgb(4_40_22/.92))]" aria-hidden />
        <div className="flex h-full flex-col justify-between p-5 pb-14 sm:p-10 sm:pb-16 lg:items-end lg:p-14 lg:text-right"><Marca claro /><p className="max-w-[11ch] font-display text-[2.25rem] leading-[1.02] tracking-[-0.02em] sm:text-5xl lg:text-[clamp(2.75rem,4.8vw,5rem)]">Ensinar é cuidar de perto.</p></div></div>
      <main className="relative -mt-8 flex-1 rounded-t-[1.75rem] bg-white px-5 pb-10 pt-8 sm:px-12 lg:mt-0 lg:flex lg:w-[min(42vw,38rem)] lg:flex-none lg:flex-col lg:overflow-y-auto lg:rounded-r-[2.25rem] lg:rounded-tl-none lg:px-16 lg:py-10"><div className="entra mx-auto w-full max-w-[27rem] lg:my-auto">{logo && <Escola className="mb-4 w-28 sm:w-32" />}{children}</div></main>
    </div>);
  return (
    <div className="flex min-h-dvh flex-col bg-[#f8eeec] lg:h-dvh lg:min-h-0 lg:flex-row lg:overflow-hidden">
      <div className="relative h-[22rem] shrink-0 overflow-hidden sm:h-[28rem] lg:h-auto lg:flex-1">
        <div className="foto-entrada absolute inset-x-0 bottom-0 top-[6.75rem] overflow-hidden sm:top-24 lg:-right-10 lg:bottom-0 lg:top-[14%]"><Image src={foto} alt="" fill priority sizes="(min-width:1024px) 65vw, 100vw" placeholder="blur" className="respira object-cover object-[52%_40%] sm:object-[52%_70%] lg:object-[52%_100%]" /></div>
        <div className="relative px-5 pt-5 sm:px-10 sm:pt-8 lg:px-14 lg:pt-12"><Marca />
          <p className="mt-4 font-display text-[1.875rem] leading-[1.05] tracking-[-0.02em] sm:text-5xl lg:mt-8 lg:text-[clamp(2.75rem,4.6vw,4.75rem)]">Crer, viver e liderar.</p></div>
      </div>
      <main className="relative -mt-8 flex-1 rounded-t-[1.75rem] bg-white px-5 pb-10 pt-8 sm:px-12 lg:mt-0 lg:flex lg:w-[min(42vw,38rem)] lg:flex-none lg:flex-col lg:overflow-y-auto lg:rounded-l-[2.25rem] lg:rounded-tr-none lg:px-16 lg:py-10 lg:shadow-[-24px_0_60px_-20px_rgb(60_30_20/.28)]">
        <div className="entra mx-auto w-full max-w-[27rem] lg:my-auto">{logo && <Escola className="mb-4 w-28 sm:w-32" />}{children}</div>
      </main>
    </div>);
}
