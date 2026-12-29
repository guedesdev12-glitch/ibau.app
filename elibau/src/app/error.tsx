"use client";
export default function E({ reset }: { reset: () => void }) { return <main className="grid min-h-dvh place-items-center p-6 text-center"><div><h1 className="text-4xl font-extrabold">Algo não carregou</h1><p className="mt-2 text-lg text-cinza">Seu progresso está salvo. Tente carregar de novo.</p><button onClick={reset} className="botao mt-6">Tentar de novo</button></div></main>; }
