/** Simbolo da IBAU em movimento: as quatro pessoas chegam, se abracam e a roda gira devagar. Recortado da arte oficial. */
export function Simbolo({ className = "" }: { className?: string }) {
  return (<span role="img" aria-label="IBAU" className={`simbolo ${className}`}><span className="roda">{["cima", "dir", "baixo", "esq"].map((n) =>
    // eslint-disable-next-line @next/next/no-img-element
    <img key={n} src={`/simbolo/${n}.webp`} alt="" width={320} height={320} className={`p-${n}`} />)}</span></span>);
}
