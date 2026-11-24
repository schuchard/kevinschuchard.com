// Turns a capture into the film's media: rig/frames → assets/gameplay.mp4, and
// rig/game-audio.wav → assets/game-sound.wav, trimmed to the film and set to
// social loudness (-15 LUFS target, -1.5 dBTP).
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const timing = JSON.parse(readFileSync(join(here, 'timing.json'), 'utf8'))
const run = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' })

run([
  '-framerate',
  String(timing.fps),
  '-i',
  join(here, 'frames/%05d.png'),
  '-c:v',
  'libx264',
  '-preset',
  'slow',
  '-crf',
  '14',
  '-pix_fmt',
  'yuv420p',
  '-movflags',
  '+faststart',
  join(root, 'assets/gameplay.mp4'),
])
const seconds = (timing.total - (timing.audioOffset ?? 0)).toFixed(3)
run([
  '-i',
  join(here, 'game-audio.wav'),
  '-t',
  seconds,
  '-af',
  'loudnorm=I=-15:TP=-1.5:LRA=11',
  '-ar',
  '48000',
  join(root, 'assets/game-sound.wav'),
])
console.log(
  `gameplay.mp4: ${timing.total.toFixed(2)} s at ${timing.fps} fps; game-sound.wav starts at ${timing.audioOffset} s`
)
