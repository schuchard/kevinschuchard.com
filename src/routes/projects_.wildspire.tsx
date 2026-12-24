import { createFileRoute } from '@tanstack/react-router'
import { wildspire } from '@content/projects'
import { GameProjectPage, type GameScreenshot } from '@/components/GameProjectPage'
import { seo } from '@/lib/seo'

const intro =
  'My son wanted to make a game where you could explore a vast world with animals and fly wherever you wanted. We started with a desert valley.'

const flight: GameScreenshot = {
  id: 'flight',
  title: 'Flying to Sun Bridge',
  src: '/static/wildspire/flight.jpg',
  avifSrcSet: '/static/wildspire/flight-800.avif 800w, /static/wildspire/flight-1440.avif 1440w',
  width: 1440,
  height: 810,
  alt: 'A rider on a winged lion flies over the palms toward the gold domes of Sun Bridge.',
  caption:
    'Grow your own wings or give them to a lion. Fly under Sun Bridge and follow the river into Ribbon Canyon.',
}

const ribbonCanyon: GameScreenshot = {
  id: 'ribbon-canyon',
  title: 'Ribbon Canyon',
  src: '/static/wildspire/ribbon-canyon.jpg',
  avifSrcSet:
    '/static/wildspire/ribbon-canyon-800.avif 800w, /static/wildspire/ribbon-canyon-1440.avif 1440w',
  width: 1440,
  height: 900,
  alt: 'A turquoise diving board juts out above the rooftops of Cliff Village in Ribbon Canyon.',
  caption:
    'Jump from the diving board above Cliff Village. You can open your wings on the way down or plunge straight into the river.',
}

const sunrift: GameScreenshot = {
  id: 'sunrift',
  title: 'Beneath Mirror Lake',
  src: '/static/wildspire/sunrift.jpg',
  avifSrcSet: '/static/wildspire/sunrift-800.avif 800w, /static/wildspire/sunrift-1440.avif 1440w',
  width: 1440,
  height: 900,
  alt: 'A swimmer approaches a blue and gold arch among the underwater ruins of Sunrift.',
  caption:
    'Dive under the sun gate into Sunrift. You can ride the manta, swim through crystal caves or follow the canyon 150 meters down to the Lost Plaza.',
}

export const Route = createFileRoute('/projects_/wildspire')({
  head: () =>
    seo({
      title: wildspire.title,
      path: wildspire.href,
      description: wildspire.description,
      image: flight.src,
      imageAlt: flight.alt,
      imageSize: flight,
    }),
  component: Wildspire,
})

function Wildspire() {
  return (
    <GameProjectPage
      title={wildspire.title}
      intro={
        <>
          {intro}
          <a href="https://wildspire.kevinschuchard.com/" className="mt-3 block w-fit">
            Play Wildspire
            <span aria-hidden="true" className="ml-3 inline-block">
              🎮
            </span>
          </a>
        </>
      }
      screenshots={[flight, ribbonCanyon, sunrift]}
    />
  )
}
