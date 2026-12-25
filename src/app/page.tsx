import { getPublishedPortfolio } from "@/lib/data";
import { PortfolioRenderer } from "@/components/portfolio/PortfolioRenderer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const result = await getPublishedPortfolio();

  return (
    <PortfolioRenderer
      data={result.data}
      isPreview={false}
      supabaseConfigured={result.supabaseConfigured}
      hasPublishedSnapshot={result.hasPublishedSnapshot}
    />
  );
}
