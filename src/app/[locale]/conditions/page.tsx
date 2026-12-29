import { LegalView, legalMetadata } from "@/components/legal/LegalView";

export const generateMetadata = ({ params }: { params: Promise<{ locale: string }> }) => legalMetadata(params, "terms");

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return <LegalView params={params} page="terms" />;
}
