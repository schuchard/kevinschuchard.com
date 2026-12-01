// Encodes a recorded clip (rig/clips/<name>/) for a feature video:
// frames → <out>/<base>.mp4, and the game's sound from the clip's first frame
// → <out>/<base>-sound.wav, at social loudness (-15 LUFS, -1.5 dBTP).
//
//   node rig/encode-clip.mjs <name> <out dir> <base>
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const [name, outDir, base] = process.argv.slice(2)
if (!name || !outDir || !base) throw new Error('Usage: encode-clip.mjs <name> <out dir> <base>')
const dir = join(here, 'clips', name)
const info = JSON.parse(readFileSync(join(dir, 'clip.json'), 'utf8'))
const out = resolve(outDir)
const run = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' })

run([
  '-framerate',
  String(info.fps),
  '-i',
  join(dir, 'frames/%05d.png'),
  '-c:v',
  'libx264',
  '-preset',
  'slow',
  '-crf',
  '16',
  '-pix_fmt',
  'yuv420p',
  '-movflags',
  '+faststart',
  join(out, `${base}.mp4`),
])
if (existsSync(join(dir, 'audio.wav')) && info.audioOffset !== null) {
  // The audio starts audioOffset seconds from the clip (negative: before it).
  run([
    '-ss',
    String(-info.audioOffset),
    '-i',
    join(dir, 'audio.wav'),
    '-t',
    String(info.seconds),
    '-af',
    'loudnorm=I=-15:TP=-1.5:LRA=11',
    '-ar',
    '48000',
    join(out, `${base}-sound.wav`),
  ])
}
console.log(`${base}.mp4: ${info.seconds} s at ${info.fps} fps`)
