import { slug } from 'github-slugger'

export function tagSlug(tag: string) {
  return slug(tag)
}

/** Old tag slugs that were merged into another tag. Keeps old links working. */
export const tagAliases: Record<string, string> = {
  schematics: 'schematic',
}
