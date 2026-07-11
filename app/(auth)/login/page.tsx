import { existsSync } from "fs";
import { join } from "path";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/dal";
import LoginForm from "./LoginForm";
import StoreBadges from "@/app/components/StoreBadges";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  // L'APK est distribué en direct tant que l'app n'est pas sur le Play Store.
  const apkReady = existsSync(join(process.cwd(), "public", "epargne.apk"));

  return (
    <>
      <LoginForm />
      <StoreBadges apkReady={apkReady} />
    </>
  );
}
