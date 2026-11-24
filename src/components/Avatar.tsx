import type { HTMLAttributes } from 'react'

// The author photo. AVIF at 1x/2x of the largest shown size (about 320px),
// with a 640px JPEG for browsers without AVIF. `site.author.avatar` stays the
// full JPEG: structured data and social cards use it.
const AVIF_SRCSET = '/static/images/avatar-320.avif 320w, /static/images/avatar-640.avif 640w'
const JPEG_FALLBACK = '/static/images/avatar-640.jpg'

// Hero: 5 of 12 columns on small screens, 3 columns (at most 20rem) from 56rem.
export const HERO_AVATAR_SIZES = '(min-width: 56rem) 20rem, 38vw'
// About: the side column, at most 12rem.
export const ABOUT_AVATAR_SIZES = '12rem'

/** A preload for the AVIF the page shows. Browsers without AVIF skip it. */
export function avatarPreload(sizes: string) {
  return {
    rel: 'preload',
    as: 'image',
    type: 'image/avif',
    imageSrcSet: AVIF_SRCSET,
    imageSizes: sizes,
  }
}

/** Extra attributes (such as `data-hairline-trigger`) go on the `<picture>`. */
export function Avatar({
  sizes,
  ...rest
}: { sizes: string } & Omit<HTMLAttributes<HTMLElement>, 'className'>) {
  return (
    <picture className="sg-photo-picture" {...rest}>
      <source type="image/avif" srcSet={AVIF_SRCSET} sizes={sizes} />
      <img src={JPEG_FALLBACK} alt="" width="320" height="320" className="sg-photo" />
    </picture>
  )
}
