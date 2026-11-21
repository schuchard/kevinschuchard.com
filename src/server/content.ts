import { allNotes, allPosts } from 'content-collections'
import { createCatalog } from './catalog'

/**
 * The site's Catalog, built from the generated collections. Drafts show in
 * `pnpm dev` and are hidden from the production build.
 *
 * Server-only: import it from server functions and server routes, never from
 * a component or route module body, so the content JSON stays off the client.
 */
export const catalog = createCatalog({
  posts: allPosts,
  notes: allNotes,
  includeDrafts: !import.meta.env.PROD,
})
