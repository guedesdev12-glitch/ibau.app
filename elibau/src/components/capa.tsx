import Image from "next/image";
import crer from "../../public/fotos/crer.jpg";
import viver from "../../public/fotos/viver.jpg";
import liderar from "../../public/fotos/liderar.jpg";

const FOTOS = [crer, viver, liderar];
/** Foto do modulo sob um veu escuro na cor dele. Fica atras do conteudo de um bloco `relative`. */
export function FotoModulo({ modulo, tamanhos = "(min-width:1024px) 70vw, 100vw" }: { modulo: number; tamanhos?: string }) {
  return (<><Image src={FOTOS[modulo - 1] ?? crer} alt="" fill sizes={tamanhos} placeholder="blur" className="foto-viva object-cover" /><span className="veu absolute inset-0" aria-hidden /></>);
}
