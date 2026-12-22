import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Nothing on the site is revalidated, so prerendered pages are served from the build's own assets.
export default defineCloudflareConfig({ incrementalCache: staticAssetsIncrementalCache });
