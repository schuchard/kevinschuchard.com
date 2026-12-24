import { createFileRoute } from '@tanstack/react-router'
import { sleighhaven } from '@content/projects'
import { GameProjectPage, type GameScreenshot } from '@/components/GameProjectPage'
import { seo } from '@/lib/seo'

const intro =
  'Sleighhaven started with an idea to make our own North Pole. You can walk out of Santa’s workshop, board the sleigh and fly over snowy villages.'

const workshop: GameScreenshot = {
  id: 'workshop',
  title: 'The North Pole',
  src: '/static/sleighhaven/workshop.jpg',
  avifSrcSet:
    '/static/sleighhaven/workshop-800.avif 800w, /static/sleighhaven/workshop-1280.avif 1280w',
  width: 1440,
  height: 810,
  alt: 'Santa’s red sleigh and reindeer wait outside the lit workshop under green northern lights.',
  caption:
    'Leave the workshop on foot, board the sleigh and take off with all nine reindeer, led by Rudolph. Follow the frozen river under the lantern bridge or fly behind Glacier Falls.',
}

const delivery: GameScreenshot = {
  id: 'delivery',
  title: 'Deliveries',
  src: '/static/sleighhaven/chimney-delivery.jpg',
  avifSrcSet:
    '/static/sleighhaven/chimney-delivery-800.avif 800w, /static/sleighhaven/chimney-delivery-1440.avif 1440w',
  width: 1440,
  height: 810,
  alt: 'Santa’s sleigh flies above homes trimmed with holiday lights. A dotted arc leads to the gold aiming ring.',
  caption:
    'Drop a gift down a chimney and the windows light up. Deliver to the whole neighborhood and the snow glows too.',
}

export const Route = createFileRoute('/projects_/sleighhaven')({
  head: () =>
    seo({
      title: sleighhaven.title,
      path: sleighhaven.href,
      description: sleighhaven.description,
      image: workshop.src,
      imageAlt: workshop.alt,
      imageSize: workshop,
    }),
  component: Sleighhaven,
})

function Sleighhaven() {
  return (
    <GameProjectPage
      title={sleighhaven.title}
      intro={
        <>
          {intro}
          <a href="https://sleighhaven.kevinschuchard.com/" className="mt-3 block w-fit">
            Play Sleighhaven
            <span aria-hidden="true" className="ml-3 inline-block">
              🎮
            </span>
          </a>
        </>
      }
      screenshots={[workshop, delivery]}
    />
  )
}
