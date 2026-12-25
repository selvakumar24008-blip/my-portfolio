import { redirect } from "next/navigation";
import { getVerifiedAdmin } from "@/lib/auth";
import { compileWorkingDraftSnapshot } from "@/lib/data";
import { PortfolioRenderer } from "@/components/portfolio/PortfolioRenderer";

export const dynamic = "force-dynamic";

export default async function AdminPreviewPage() {
  const { admin } = await getVerifiedAdmin();
  if (!admin) {
    redirect("/admin/login?next=/admin/preview");
  }

  const draft = await compileWorkingDraftSnapshot(admin);

  return (
    <PortfolioRenderer
      data={draft}
      isPreview={true}
      supabaseConfigured={true}
      hasPublishedSnapshot={true}
    />
  );
}
