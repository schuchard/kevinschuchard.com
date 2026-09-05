import { slug } from 'github-slugger'

export function tagSlug(tag: string) {
  return slug(tag)
}
