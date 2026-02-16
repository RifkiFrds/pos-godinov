// Root page — middleware handles redirect to /login or /dashboard/pos
import { redirect } from "next/navigation";

export default function Home() {
  redirect("/login");
}
