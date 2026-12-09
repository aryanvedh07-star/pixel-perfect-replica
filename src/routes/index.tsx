import { createFileRoute } from "@tanstack/react-router";
import { ReferenceIntro } from "@/components/avenor/reference-intro";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AVENOR — Your business. Understood. Optimized. In motion." },
      { name: "description", content: "AVENOR brings company knowledge, focused research, financial checks, editable communication, and governed action into one considered workspace." },
      { property: "og:title", content: "AVENOR — Your business. Understood. Optimized. In motion." },
      { property: "og:description", content: "A connected intelligence layer for understanding your business and moving with clarity and control." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://cdn.prod.website-files.com" },
      { rel: "preconnect", href: "https://unpkg.com" },
    ],
  }),
  component: ReferenceIntro,
});
