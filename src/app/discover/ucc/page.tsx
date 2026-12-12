import { pickDefaultTerm } from "@/lib/terms";
import {
  getTermsServer,
  getUccDefaultServer,
  getUccFilterOptionsServer,
} from "@/lib/server-api";
import { UccPageClient } from "./ucc-page-client";

// Per request, cached by the CDN like the other server pages (D-044, D-050).
export const dynamic = "force-dynamic";

export default async function DiscoverUCCPage() {
  const terms = await getTermsServer();
  const termCode = terms && terms.length > 0 ? pickDefaultTerm(terms) : "";
  if (!terms || !termCode) return <UccPageClient />;

  const [data, filterOptions] = await Promise.all([
    getUccDefaultServer(termCode),
    getUccFilterOptionsServer(termCode),
  ]);
  return (
    <UccPageClient
      initialTerms={terms}
      initialSelectedTerm={termCode}
      initialData={data}
      initialFilterOptions={filterOptions}
    />
  );
}
