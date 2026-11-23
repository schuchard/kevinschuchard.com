import { Link } from '@tanstack/react-router'
import { PageHead } from './Page'

export function NotFound() {
  return (
    <main id="main" className="sg-wrap">
      <PageHead
        title="Nothing here"
        intro={
          <>
            That page does not exist or has moved. <Link to="/">Go to the home page</Link>.
          </>
        }
      />
    </main>
  )
}
