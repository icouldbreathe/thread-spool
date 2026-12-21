import react from "@astrojs/react";
import starlight from "@astrojs/starlight";
import starlightLinksValidator from "starlight-links-validator";
import { defineConfig } from "astro/config";

const site = "https://threadspool.davidcio.me";
const ogImage = new URL("/og.png", site).href;

export default defineConfig({
  site,
  integrations: [
    react(),
    starlight({
      title: "Thread Spool",
      head: [
        { tag: "meta", attrs: { property: "og:image", content: ogImage } },
        { tag: "meta", attrs: { property: "og:image:width", content: "1200" } },
        { tag: "meta", attrs: { property: "og:image:height", content: "630" } },
        {
          tag: "meta",
          attrs: { property: "og:image:alt", content: "Thread Spool: threaded comments for React" },
        },
        { tag: "meta", attrs: { name: "twitter:card", content: "summary_large_image" } },
        { tag: "meta", attrs: { name: "twitter:image", content: ogImage } },
      ],
      plugins: [starlightLinksValidator()],
      description: "A React library for threaded comment discussions.",
      customCss: ["./src/styles/theme.css"],
      social: [
        {
          icon: "github",
          label: "GitHub",
          href: "https://github.com/icouldbreathe/thread-spool",
        },
      ],
      editLink: {
        baseUrl: "https://github.com/icouldbreathe/thread-spool/edit/main/apps/site/",
      },
      sidebar: [
        { label: "Getting started", slug: "getting-started" },
        { label: "Styling", items: [{ autogenerate: { directory: "styling" } }] },
        { label: "Guides", items: [{ autogenerate: { directory: "guides" } }] },
        { label: "Features", items: [{ autogenerate: { directory: "features" } }] },
        { label: "Reference", items: [{ autogenerate: { directory: "reference" } }] },
        { label: "Contributing", slug: "contributing" },
      ],
    }),
  ],
});
