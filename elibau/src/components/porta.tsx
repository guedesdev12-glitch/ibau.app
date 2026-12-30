import Image from "next/image";
import escola from "../../public/logo-escola.webp";
import foto from "../../public/fotos/entrada.jpg";

/** Entrada: pessoas unidas, como no simbolo da IBAU. O formulario e uma folha que avanca sobre a foto. */
export function Porta({ children, logo }: { children: React.ReactNode; logo?: boolean }) {
  return (
    <div className="flex min-h-dvh flex-col bg-[#f8eeec] lg:flex-row lg:h-dvh lg:min-h-0 lg:overflow-hidden">
      <div className="relative h-[22rem] shrink-0 overflow-hidden sm:h-[28rem] lg:h-auto lg:flex-1">
        <div className="foto-entrada absolute inset-x-0 bottom-0 top-[6.75rem] sm:top-24 lg:-right-10 lg:bottom-0 lg:top-[14%]"><Image src={foto} alt="" fill priority sizes="(min-width:1024px) 65vw, 100vw" placeholder="blur" className="object-cover object-[52%_40%] sm:object-[52%_70%] lg:object-[52%_100%]" /></div>
        <div className="relative px-5 pt-5 sm:px-10 sm:pt-8 lg:px-14 lg:pt-12">
          <div className="flex items-center gap-3"><Image src="/logo-ibau.png" alt="IBAU" width={82} height={72} priority className="w-14 lg:w-[5.125rem]" /><span className="font-display text-[0.9375rem] leading-[1.15] lg:text-xl">Escola de<br />Liderança</span></div>
          <p className="mt-4 font-display text-[1.875rem] leading-[1.05] tracking-[-0.02em] sm:text-5xl lg:mt-8 lg:text-[clamp(2.75rem,4.6vw,4.75rem)]">Crer, viver e liderar.</p>
        </div>
      </div>
      <main className="relative -mt-8 flex-1 lg:flex-none rounded-t-[1.75rem] bg-white px-5 pb-10 pt-8 sm:px-12 lg:mt-0 lg:flex lg:w-[min(42vw,38rem)] lg:flex-col lg:overflow-y-auto lg:rounded-l-[2.25rem] lg:rounded-tr-none lg:px-16 lg:py-10 lg:shadow-[-24px_0_60px_-20px_rgb(60_30_20/.28)]">
        <div className="entra mx-auto w-full max-w-[27rem] lg:my-auto">{logo && <Image src={escola} alt="Escola de Liderança IBAU" priority sizes="12rem" className="mb-5 h-auto w-32 sm:w-36 lg:w-40" />}{children}</div>
      </main>
    </div>
  );
}
