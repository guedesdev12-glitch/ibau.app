"use client";
import { Printer } from "lucide-react";
export const Imprimir = ({ children }: { children: string }) => <button type="button" className="botao botao-2" onClick={() => window.print()}><Printer className="size-5" aria-hidden />{children}</button>;
