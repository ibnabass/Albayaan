import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/fr/admin", "/ar/admin", "/en/admin", "/auth/", "/fr/espace", "/ar/espace", "/en/espace", "/fr/enseignant", "/ar/enseignant", "/en/enseignant", "/fr/messages", "/ar/messages", "/en/messages", "/fr/notifications", "/ar/notifications", "/en/notifications", "/fr/verifier/", "/ar/verifier/", "/en/verifier/"] },
    sitemap: `${env.siteUrl}/sitemap.xml`,
  };
}
