import Link from "next/link";
export default function P() { return <main className="grid min-h-dvh place-items-center p-6 text-center"><div><h1 className="text-4xl font-extrabold">Página não encontrada</h1><p className="mt-2 text-lg text-cinza">O endereço pode ter mudado, ou esta área não faz parte do seu perfil.</p><Link href="/" className="botao mt-6">Ir para o início</Link></div></main>; }
