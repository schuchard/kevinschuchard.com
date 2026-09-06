const GA_ID = import.meta.env.VITE_GA_ID

/** Google Analytics 4. Renders nothing unless VITE_GA_ID is set at build time. */
export function Analytics() {
  if (!GA_ID) return null
  return (
    <>
      <script async src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} />
      <script
        dangerouslySetInnerHTML={{
          __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA_ID}',{anonymize_ip:true});`,
        }}
      />
    </>
  )
}
