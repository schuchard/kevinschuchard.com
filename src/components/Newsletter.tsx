import { site } from '@content/site'

export function Newsletter() {
  return (
    <section
      aria-labelledby="newsletter-heading"
      className="rounded-xl border border-border bg-bg-subtle p-6"
    >
      <h2 id="newsletter-heading" className="text-lg font-semibold tracking-tight">
        Get new posts by email
      </h2>
      <p className="mt-1 text-sm text-fg-muted">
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
