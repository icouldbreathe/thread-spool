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
      description:
        "A frontend for threaded comments in React. It runs on top of your own database or API.",
      customCss: ["./src/styles/theme.css"],
      components: { SiteTitle: "./src/components/site-title/SiteTitle.astro" },
      social: [
        {
          icon: "github",
          label: "GitHub",
          href: "https://github.com/icouldbreathe/thread-spool",
        },
        {
          icon: "npm",
          label: "npm",
          href: "https://www.npmjs.com/package/@icouldbreathe/thread-spool",
        },
      ],
      editLink: {
        baseUrl: "https://github.com/icouldbreathe/thread-spool/edit/main/apps/site/",
      },
      sidebar: [
        {
          label: "Introduction",
          items: [{ label: "Overview", link: "/" }, "introduction/getting-started"],
        },
        {
          label: "Concepts",
          items: [
            "concepts/how-it-works",
            "concepts/comments-and-replies",
            "concepts/authors-and-permissions",
            "concepts/reading-and-writing",
          ],
        },
        {
          label: "Guides",
          items: [
            "guides/writing-an-adapter",
            "guides/permissions-and-moderation",
            "guides/markdown",
            "guides/server-rendering",
          ],
        },
        {
          label: "Styling",
          items: ["styling/theming", "styling/customizing", "styling/palettes"],
        },
        {
          label: "Reference",
          items: [
            "reference/configuration",
            "reference/api",
            "reference/css-properties",
            "reference/accessibility",
          ],
        },
        { label: "Contributing", slug: "contributing" },
      ],
    }),
  ],
});
