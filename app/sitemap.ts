import type { MetadataRoute } from "next";

const BASE = "https://upque.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/pricing", "/about", "/blog"].map((path) => ({
    url: `${BASE}${path}`,
    lastModified: new Date(),
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1.0 : 0.7,
  }));
}
