"use client";
import { useEffect } from "react";
export function MarcaLidos({ acao }: { acao: () => Promise<void> }) { useEffect(() => { acao(); }, [acao]); return null; }
