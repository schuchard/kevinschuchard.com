import { describe, expect, it } from 'vitest'
import { absoluteUrl, cdata } from './post-html'

describe('post HTML for the feed', () => {
  it('makes root-relative URLs absolute and leaves the rest', () => {
    expect(absoluteUrl('/blog/x')).toBe('https://www.kevinschuchard.com/blog/x')
    expect(absoluteUrl('#section')).toBe('#section')
    expect(absoluteUrl('https://example.com/')).toBe('https://example.com/')
    expect(absoluteUrl('//cdn.example.com/a.png')).toBe('//cdn.example.com/a.png')
  })

  it('keeps a literal ]]> inside CDATA', () => {
    expect(cdata('a ]]> b')).toBe('<![CDATA[a ]]]]><![CDATA[> b]]>')
  })
})
