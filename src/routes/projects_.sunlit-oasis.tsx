import { createFileRoute } from '@tanstack/react-router'
import { sunlitOasis } from '@content/projects'
import { GameProjectPage, type GameScreenshot } from '@/components/GameProjectPage'
import { seo } from '@/lib/seo'

const intro =
  'My son wanted to make a game where you could explore a vast world with animals and fly wherever you wanted. We started with a desert valley in Godot. Take off on foot and you get the wings. Take off on a lion and the lion gets them.'

const flight: GameScreenshot = {
  id: 'flight',
  title: 'Above the oasis',
  src: '/static/sunlit-oasis/flight.jpg',
  width: 1100,
  height: 620,
  alt: 'A rider on a winged lion flies over a turquoise pond toward Sun Bridge.',
  caption:
    'Follow gold rings on a timed course or fly through the valley at your own pace. The map points to places like Sun Bridge and Mirror Lake.',
}

const ribbonCanyon: GameScreenshot = {
  id: 'ribbon-canyon',
  title: 'Ribbon Canyon',
  src: '/static/sunlit-oasis/ribbon-canyon.jpg',
  width: 1100,
  height: 620,
  alt: 'Balconies and clotheslines hang over the river between the walls of Ribbon Canyon.',
  caption:
    'Fly past the balconies of Cliff Village or jump from the diving board above the river. A purple kayak upstream takes you over the falls into Mirror Lake.',
}

const sunrift: GameScreenshot = {
  id: 'sunrift',
  title: 'Beneath Mirror Lake',
  src: '/static/sunlit-oasis/sunrift.jpg',
  width: 1100,
  height: 620,
  alt: 'Golden fish trail past a stone gate as a manta swims above the ruins of Sunrift.',
  caption:
    'Dive under the sun gate into Sunrift. You can ride the manta, swim through crystal caves or follow the canyon 150 meters down to the Lost Plaza.',
}

export const Route = createFileRoute('/projects_/sunlit-oasis')({
  head: () =>
    seo({
      title: sunlitOasis.title,
      path: sunlitOasis.href,
      description: sunlitOasis.description,
      image: flight.src,
      imageAlt: flight.alt,
      imageSize: flight,
    }),
  component: SunlitOasis,
})

function SunlitOasis() {
  return (
    <GameProjectPage
      title={sunlitOasis.title}
      intro={intro}
      screenshots={[flight, ribbonCanyon, sunrift]}
    />
  )
}
