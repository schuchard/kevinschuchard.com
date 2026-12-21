import { createFileRoute } from '@tanstack/react-router'
import { sleighhaven } from '@content/projects'
import { GameProjectPage, type GameScreenshot } from '@/components/GameProjectPage'
import { seo } from '@/lib/seo'

const intro =
  'Sleighhaven started with an idea to make our own North Pole. We built it in Godot so you can walk out of Santa’s workshop, board the sleigh and fly over snowy villages.'

const workshop: GameScreenshot = {
  id: 'workshop',
  title: 'The North Pole',
  src: '/static/sleighhaven/workshop.jpg',
  width: 1440,
  height: 810,
  alt: 'Santa’s red sleigh and reindeer wait outside the lit workshop under green northern lights.',
  caption:
    'Leave the workshop on foot, board the sleigh and take off with Rudolph and eight other reindeer. Follow the frozen river under the lantern bridge or fly behind Glacier Falls.',
}

const delivery: GameScreenshot = {
  id: 'delivery',
  title: 'Deliveries',
  src: '/static/sleighhaven/chimney-delivery.jpg',
  width: 1280,
  height: 720,
  alt: 'Presents follow a dotted arc from Santa’s sleigh toward a green aiming ring on a chimney.',
  caption:
    'Line up the green ring with a chimney. The dotted arc shows where the gift will fly. The first gift lights the windows, and finishing a neighborhood lights up the snow.',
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
    <GameProjectPage title={sleighhaven.title} intro={intro} screenshots={[workshop, delivery]} />
  )
}
