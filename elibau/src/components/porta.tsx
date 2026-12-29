import Image from "next/image";

/** Entrada: o percurso CRER, VIVER, LIDERAR ocupa o painel como tres faixas nas cores do logo. */
export function Porta({ children }: { children: React.ReactNode }) {
  const faixas = [["Crer", "mod-crer"], ["Viver", "mod-viver"], ["Liderar", "mod-liderar"]];
  return (
    <div className="grid min-h-dvh bg-white lg:grid-cols-[1.15fr_1fr]">
      <div className="relative grid grid-cols-3 overflow-hidden lg:grid-cols-1 lg:grid-rows-3" aria-hidden>
        {faixas.map(([n, c], i) => (
          <div key={n} className={`${c} entra relative flex h-28 items-end overflow-hidden bg-mod px-4 pb-3 text-white lg:h-auto lg:items-center lg:px-14 lg:pb-0`} style={{ animationDelay: `${i * 90}ms` }}>
            <span className="absolute -right-10 -top-10 size-32 rounded-full border-[18px] border-white/10 lg:-right-24 lg:top-1/2 lg:size-[26rem] lg:-translate-y-1/2 lg:border-[54px]" />
            <span className="relative font-display text-[1.375rem] font-extrabold leading-none tracking-tight lg:text-[clamp(4.5rem,9vw,8.5rem)]">{n}</span>
          </div>
        ))}
      </div>
      <main className="flex flex-col justify-center px-5 py-8 sm:px-12 lg:px-16">
        <div className="entra mx-auto w-full max-w-[26rem]" style={{ animationDelay: "160ms" }}>
          <Image src="/simbolo-escola.png" alt="Escola de Liderança IBAU" width={104} height={109} priority className="mb-5" />
          {children}
        </div>
      </main>
    </div>
  );
}
