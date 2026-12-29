import { redirect } from "next/navigation";
import { exigirUsuario, inicioDe } from "@/lib/auth";
export default async function P() { redirect(inicioDe(await exigirUsuario())); }
