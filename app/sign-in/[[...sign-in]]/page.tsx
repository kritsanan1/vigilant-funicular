import { SignIn } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import { CLERK_CLIENT_ENABLED } from "@/lib/clerk";

export const dynamic = "force-dynamic";

export default function SignInPage() {
  // Demo mode (no Clerk keys): nothing to sign in to — go straight to the app.
  if (!CLERK_CLIENT_ENABLED) redirect("/dashboard");

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-24">
      <SignIn />
    </div>
  );
}
