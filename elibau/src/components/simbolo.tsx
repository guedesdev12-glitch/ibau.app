/** As quatro pessoas do simbolo da IBAU, abracadas, girando devagar. Recortado da arte oficial. */
export function Simbolo({ className = "" }: { className?: string }) {
  return (<span aria-hidden className={`simbolo pointer-events-none ${className}`}><span className="roda">{["cima", "dir", "baixo", "esq"].map((n) =>
    // eslint-disable-next-line @next/next/no-img-element
    <img key={n} src={`/simbolo/${n}.webp`} alt="" width={320} height={320} className={`p-${n}`} />)}</span></span>);
}
/** Marca d'agua no canto da lateral. */
export function MarcaDagua({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`pointer-events-none absolute -z-10 size-[8.5rem] overflow-hidden ${className}`}><Simbolo className="absolute -bottom-9 -right-9 w-40 opacity-[.26]" /></span>;
}
