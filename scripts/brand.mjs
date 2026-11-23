// Regenerates the favicons, app icons, logo, and default link preview from the
// KS mark in src/lib/brand/mark.ts. Usage: pnpm brand
// Node runs the .ts import directly (type stripping, Node 22.18+).
import { writeBrandFiles } from '../src/lib/brand/assets.ts'

const written = await writeBrandFiles(process.cwd())
for (const path of written) console.log(`wrote ${path}`)
