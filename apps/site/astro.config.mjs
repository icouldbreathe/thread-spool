import starlight from "@astrojs/starlight";
import starlightLinksValidator from "starlight-links-validator";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://threadspool.davidcio.me",
  integrations: [
    starlight({
      title: "Thread Spool",
      plugins: [starlightLinksValidator()],
      description: "A React library for threaded comment discussions.",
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
        { label: "Contributing", slug: "contributing" },
      ],
    }),
  ],
});
