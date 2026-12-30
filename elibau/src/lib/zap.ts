/** Telefone brasileiro so com digitos, ou null quando nao parece um telefone. */
export const digitos = (v: string) => { let d = v.replace(/\D/g, ""); if (d.length > 11 && d.startsWith("55")) d = d.slice(2); return d.length === 10 || d.length === 11 ? d : null; };
export const formataFone = (v: string | null) => { const d = v && digitos(v); return d ? `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}` : (v ?? ""); };
export const linkZap = (fone: string, texto?: string) => `https://wa.me/55${digitos(fone) ?? ""}${texto ? `?text=${encodeURIComponent(texto)}` : ""}`;
