import { describe, expect, it } from 'vitest'
import { absoluteUrl, absolutizeUrls, cdata } from './post-html'

describe('post HTML for the feed', () => {
  it('makes root-relative URLs absolute and leaves the rest', () => {
    expect(absoluteUrl('/blog/x')).toBe('https://www.kevinschuchard.com/blog/x')
    expect(absoluteUrl('#section')).toBe('#section')
    expect(absoluteUrl('https://example.com/')).toBe('https://example.com/')
    expect(absoluteUrl('//cdn.example.com/a.png')).toBe('//cdn.example.com/a.png')
  })

  it('makes root-relative src, href, and poster absolute in HTML', () => {
    expect(absolutizeUrls('<video src="/v.mp4" poster="/p.png"></video><a href="#x">x</a>')).toBe(
      '<video src="https://www.kevinschuchard.com/v.mp4" poster="https://www.kevinschuchard.com/p.png"></video><a href="#x">x</a>'
    )
    expect(absolutizeUrls('<img src="//cdn.example.com/a.png">')).toBe(
      '<img src="//cdn.example.com/a.png">'
    )
  })

  it('keeps a literal ]]> inside CDATA', () => {
    expect(cdata('a ]]> b')).toBe('<![CDATA[a ]]]]><![CDATA[> b]]>')
  })
})
