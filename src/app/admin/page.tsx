import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getVerifiedAdmin } from "@/lib/auth";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const { admin, reason } = await getVerifiedAdmin();

  if (reason === "unconfigured") {
    redirect("/admin/login?setup=required");
  }

  if (reason === "unauthenticated") {
    redirect("/admin/login?next=/admin");
  }

  if (reason === "forbidden" || !admin) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#080808] px-4 text-center text-white">
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/15 text-red-400">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Access Denied</h1>
        <p className="mt-2 max-w-md text-sm text-[#A0A0A0]">
          Your account is authenticated, but it does not have administrator privileges in{" "}
          <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs">profiles.is_admin</code>.
        </p>
        <div className="mt-6 flex gap-3">
          <Link
            href="/"
            className="rounded-xl border border-[#292929] px-5 py-2.5 text-xs font-medium text-[#A0A0A0] hover:text-white"
          >
            Back to Portfolio
          </Link>
          <Link
            href="/admin/login"
            className="rounded-xl bg-[#7C5CFF] px-5 py-2.5 text-xs font-semibold text-white"
          >
            Sign In with Admin Account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <AdminDashboardClient
      initialEmail={admin.email}
      initialName={admin.fullName || "Admin"}
    />
  );
}
