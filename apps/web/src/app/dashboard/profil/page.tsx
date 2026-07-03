import { redirect } from "next/navigation";

// Le contenu de cette page a été fusionné dans l'onglet "Profil" de /dashboard/parametres.
export default function ProfilPage() {
  redirect("/dashboard/parametres?tab=profil");
}
