import type { MetadataRoute } from "next";
import { atlas, SITE } from "@/lib/dados";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return [{ url: SITE }, ...Object.keys((await atlas()).bairros).map((id) => ({ url: `${SITE}/bairro/${id}` }))];
}
