import { redirect } from "next/navigation";

export default function KelolaDataRedirectPage() {
  redirect("/?view=detail");
}
