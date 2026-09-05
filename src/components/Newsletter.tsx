import { site } from '@content/site'

export function Newsletter() {
  return (
    <section
      aria-labelledby="newsletter-heading"
      className="bg-bg-subtle border-border rounded-xl border p-6"
    >
      <h2 id="newsletter-heading" className="text-lg font-semibold tracking-tight">
        Get new posts by email
      </h2>
      <p className="text-fg-muted mt-1 text-sm">
        Occasional notes on web engineering and leading teams. No spam, unsubscribe any time.
      </p>
      <iframe
        src={site.newsletter.beehiivEmbed}
        title="Newsletter signup"
        height="52"
        className="mt-4 w-full max-w-md"
        loading="lazy"
      />
    </section>
  )
}
