import type { MetadataRoute } from "next";

const BASE = "https://neuro-analysis-agent.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ["", "/assess", "/drugs", "/imaging", "/history", "/settings", "/security"];
  return routes.map((route) => ({
    url: `${BASE}${route}`,
    changeFrequency: "weekly",
    priority: route === "" ? 1.0 : route === "/assess" ? 0.9 : 0.7,
  }));
}
