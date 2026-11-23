export type TalkLinkKind = 'slides' | 'video' | 'repo' | 'podcast' | 'link'

/** How a link reads on the Speaking page. */
export const talkLinkLabel: Record<TalkLinkKind, string> = {
  slides: 'Slides',
  video: 'Video',
  repo: 'Code',
  podcast: 'Podcast',
  link: 'Event',
}

export type TalkLink = {
  title: string
  url: string
  kind: TalkLinkKind
}

export type Talk = {
  title: string
  description: string
  /** ISO date */
  date: string
  links?: TalkLink[]
  location?: {
    name?: string
    address?: string
    city?: string
    state?: string
    country?: string
  }
}

export const speakingTopics = [
  "Making AI-first development work across a team: standards, tooling, and knowing whether it's working",
  'Platforms teams build on: shared foundations that make the right thing the easy thing',
  'Keeping the quality bar as a team grows',
  'Modernizing legacy systems without pausing delivery',
]

export const talks: Talk[] = [
  {
    title: 'RMA - Angular Universal',
    description: 'Presentation at the Rocky Mountain Angular meetup on Angular Universal',
    date: '2017-05-24T00:00:00.000Z',
    location: {
      name: 'BrieBug',
      address: '12596 W Bayaud Ave Suite 201',
      city: 'Lakewood',
      state: 'Colorado',
      country: 'USA',
    },
    links: [
      {
        title: 'Slides',
        url: 'https://briebug.github.io/presentations/ng-meetup/2017/05/angular-universal',
        kind: 'slides',
      },
      {
        title: 'YouTube',
        url: 'https://youtu.be/OIYSdb9ATi0',
        kind: 'video',
      },
      {
        title: 'Meetup',
        url: 'https://www.meetup.com/RockyMountainAngular/events/239567196/',
        kind: 'link',
      },
    ],
  },
  {
    title: 'RMA - Service Worker',
    description:
      'Presentation at the Rocky Mountain Angular meetup on Service Workers (sw-precache)',
    date: '2017-11-08T00:00:00.000Z',
    location: {
      name: 'Qwinix Technologies',
      address: '9155 East Nichols Avenue',
      city: 'Centennial',
      state: 'Colorado',
      country: 'USA',
    },
    links: [
      {
        title: 'Slides',
        url: 'http://briebug.github.io/presentations/ng-meetup/2017/11/service-workers/#/',
        kind: 'slides',
      },
      {
        title: 'GitHub',
        url: 'https://github.com/schuchard/sw-precache-meetup-demo',
        kind: 'repo',
      },
      {
        title: 'Meetup',
        url: 'https://www.meetup.com/RockyMountainAngular/events/243785541/',
        kind: 'link',
      },
    ],
  },
  {
    title: 'RMA - Angular Panel',
    description: 'Panelist at the Rocky Mountain Angular meetup',
    date: '2018-06-20T00:00:00.000Z',
    location: {
      name: 'Battery 621',
      address: '621 Kalamath St',
      city: 'Denver',
      state: 'Colorado',
      country: 'USA',
    },
    links: [
      {
        title: 'Meetup',
        url: 'https://www.meetup.com/RockyMountainAngular/events/251276711/',
        kind: 'link',
      },
    ],
  },
  {
    title: 'RMA - Angular Service Worker',
    description: "Presentation at the Rocky Mountain Angular meetup on Angular's Service Worker",
    date: '2018-06-27T00:00:00.000Z',
    location: {
      name: 'BrieBug',
      address: '12596 W Bayaud Ave Suite 201',
      city: 'Lakewood',
      state: 'Colorado',
      country: 'USA',
    },
    links: [
      {
        title: 'Slides',
        url: 'https://docs.google.com/presentation/d/e/2PACX-1vRtCwhvkpNXyF7qWOo7ChazqyN04iPKYSnhRz5Wz3LQ3igukEjuJppdFPofB1H3wGE-fxwzyz-lIsPz/pub?start=false&loop=false&delayms=5000',
        kind: 'slides',
      },
      {
        title: 'YouTube',
        url: 'https://www.youtube.com/watch?v=v3iNcrz_4Q4',
        kind: 'video',
      },
      {
        title: 'GitHub',
        url: 'https://github.com/briebug/ng-service-worker',
        kind: 'repo',
      },
      {
        title: 'Meetup',
        url: 'https://www.meetup.com/RockyMountainAngular/events/251487685/',
        kind: 'link',
      },
    ],
  },
  {
    title: 'RMA - Testing: The Good Parts',
    description:
      "Presentation at the Rocky Mountain Angular meetup on Angular testing patterns. Testing if often thought off as having no obvious ROI, not worth the effort, or too difficult to maintain. Developers just want to build right? Yet companies often spend their resources manually verifying that features \"still work\" after every release. When it comes to testing, the DRY principal applies too. If you're repeatedly testing something it's time to automate it.It's also common for applications to reach a level of maturity where introducing new features simultaneously introduces new bugs. We've all experienced, or written ;), a file that no one wants to touch. While a discussion for refactoring is in order, you should also consider writing tests around it’s expected functionality so that you can confidently make changes without the fear introducing more bugs.",
    date: '2018-10-11T00:00:00.000Z',
    location: {
      name: 'Legwork Studio',
      address: '2854 Larimer St',
      city: 'Denver',
      state: 'Colorado',
      country: 'USA',
    },
    links: [
      {
        title: 'Slides',
        url: 'https://drive.google.com/open?id=1nB8n5BfwePMOB6sY6fm44ZXnPhLL13Dx43MWD4JRmnE',
        kind: 'slides',
      },
      {
        title: 'YouTube',
        url: 'https://www.youtube.com/watch?v=cgejz9hT1Dw',
        kind: 'video',
      },
      {
        title: 'GitHub',
        url: 'https://github.com/schuchard/ng-test',
        kind: 'repo',
      },
      {
        title: 'Meetup',
        url: 'https://www.meetup.com/RockyMountainAngular/events/255033294/',
        kind: 'link',
      },
    ],
  },
  {
    title: 'Adventures in Angular - podcast guest on Schematics',
    description: 'Podcast guest discussing schematics for Angular',
    date: '2018-12-05T00:00:00.000Z',
    links: [
      {
        title: 'Podcast',
        url: 'https://devchat.tv/adv-in-angular/aia-221-angular-schematics-from-the-ground-up-with-brian-love-kevin-schuchard/',
        kind: 'podcast',
      },
    ],
  },
  {
    title: 'ngHouston - podcast guest on Schematics',
    description: 'Podcast guest discussing schematics for Angular',
    date: '2019-01-02T00:00:00.000Z',
    links: [
      {
        title: 'YouTube',
        url: 'https://www.youtube.com/watch?v=phDaa6_eZsQ',
        kind: 'video',
      },
      {
        title: 'Meetup',
        url: 'https://www.meetup.com/ngHouston/events/257718669/',
        kind: 'link',
      },
    ],
  },
  {
    title: 'ngHouston - podcast panelist on HTTP2',
    description: 'Panelist discussing Angular Transports / HTTP2 with Ilia Idakiev',
    date: '2019-02-06T00:00:00.000Z',
    links: [
      {
        title: 'YouTube',
        url: 'https://www.youtube.com/watch?v=wmDwue-m1rY',
        kind: 'video',
      },
      {
        title: 'Meetup',
        url: 'https://www.meetup.com/ngHouston/events/258703766/',
        kind: 'link',
      },
    ],
  },
  {
    title: 'Angularlicious - Podcast guest on Schematics',
    description: 'Podcast guest discussing schematics for Angular',
    date: '2019-02-20T00:00:00.000Z',
    links: [
      {
        title: 'Podcast',
        url: 'https://soundcloud.com/angularlicious/angularlicious-schematics?in=angularlicious/sets/angularlicio-us-podcast',
        kind: 'podcast',
      },
    ],
  },
  {
    title: 'Angular Kansas City - Schematics: An Untapped Frontier',
    description: 'Preview presentation for ngConf 2019',
    date: '2019-03-12T00:00:00.000Z',
    links: [
      {
        title: 'Slides',
        url: 'https://docs.google.com/presentation/d/156wl847PwJE5kUQ4PiiS8Qw74tI8Fpj2q3hQTrg8e4U/edit?usp=sharing',
        kind: 'slides',
      },
      {
        title: 'Meetup',
        url: 'https://www.meetup.com/angularkc/events/259246816/',
        kind: 'link',
      },
    ],
  },
  {
    title: 'RMA - Schematics: An Untapped Frontier',
    description: 'Preview presentation for ngConf 2019',
    date: '2019-03-27T00:00:00.000Z',
    links: [
      {
        title: 'Slides',
        url: 'https://docs.google.com/presentation/d/156wl847PwJE5kUQ4PiiS8Qw74tI8Fpj2q3hQTrg8e4U/edit?usp=sharing',
        kind: 'slides',
      },
      {
        title: 'Meetup',
        url: 'https://www.meetup.com/RockyMountainAngular/events/259673280/',
        kind: 'link',
      },
    ],
  },
  {
    title: 'Angular Boulder - Schematics: An Untapped Frontier',
    description: 'Preview presentation for ngConf 2019',
    date: '2019-04-19T00:00:00.000Z',
    links: [
      {
        title: 'Slides',
        url: 'https://docs.google.com/presentation/d/156wl847PwJE5kUQ4PiiS8Qw74tI8Fpj2q3hQTrg8e4U/edit?usp=sharing',
        kind: 'slides',
      },
      {
        title: 'Meetup',
        url: 'https://www.meetup.com/angular-boulder/events/259793157/',
        kind: 'link',
      },
    ],
  },
  {
    title: 'NgConf - Schematics: An Untapped Frontier',
    description:
      'Schematics can accomplish nearly any task and published by anyone. Whether you want to generate hundreds of dynamic files or update source code, Kevin and Brian will demonstrate how accessible custom schematics are for you or your organization. If you find yourself repeating the same logic, enforcing similar patterns, or performing setup logic, again and again, you’ll take away the tools and understanding necessary to start your schematic learning journey.',
    date: '2019-05-02T00:00:00.000Z',
    links: [
      {
        title: 'Slides',
        url: 'https://docs.google.com/presentation/d/156wl847PwJE5kUQ4PiiS8Qw74tI8Fpj2q3hQTrg8e4U/edit?usp=sharing',
        kind: 'slides',
      },
      {
        title: 'YouTube',
        url: 'https://youtu.be/FeZ40kXS0OI',
        kind: 'video',
      },
      {
        title: 'NgConf',
        url: 'https://www.ng-conf.org/2019/speakers/kevin-schuchard/',
        kind: 'link',
      },
    ],
  },
  {
    title: 'NgConf - Schematic Odyssey workshop',
    description:
      '1hr workshop. Join as we venture into the unknown space of Angular Schematics. You’ll learn why Schematics can be a valuable tool to you as an Angular developer and how to create a collection of schematics for your organization. We’ll go from the launch pad to orbit and into the deep space of Angular Schematics.',
    date: '2019-05-02T00:00:00.000Z',
    links: [
      {
        title: 'Slides',
        url: 'https://docs.google.com/presentation/d/1h8s5tQssvbzSt77hs7VQT9w5IGAjFXNEUVap6HITjJA/edit?usp=sharing',
        kind: 'slides',
      },
      {
        title: 'YouTube',
        url: 'https://youtu.be/X06tuCohJPQ',
        kind: 'video',
      },
      {
        title: 'GitHub',
        url: 'http://bit.ly/2PyMJOr',
        kind: 'repo',
      },
      {
        title: 'NgConf',
        url: 'https://www.ng-conf.org/2019/speakers/kevin-schuchard/',
        kind: 'link',
      },
    ],
  },
  {
    title: 'RMA - NgConf in an hour',
    description:
      'We are still glowing from all the ng-Conf excitement, and we want to share it all with you people! Did you go to ng-Conf as well? Come contribute to the conversations! We will talk about trends, techniques, and tips that we saw and learned during our week in SLC.',
    date: '2019-05-22T00:00:00.000Z',
    links: [
      {
        title: 'YouTube',
        url: 'https://youtu.be/XK6cwpn_47Y',
        kind: 'video',
      },
      {
        title: 'Meetup',
        url: 'https://www.meetup.com/RockyMountainAngular/events/259679597/',
        kind: 'link',
      },
    ],
  },
  {
    title: 'Angular Denver - Angular Fundamentals Workshop (2 days)',
    description:
      'In this two-day workshop you will learn the basics of building single page application using Angular 6. Attendees will cover many topics, including TypeScript Basics, RxJS Basics, the Angular CLI, Project Structure and Architecture, Components and Templates, Services, Pipes, Forms, HTTPClient, Directives, Routing, and Testing.This workshop will focus on the fundamentals of building Angular applications using best practices. No prior experience with Angular is necessary, but an understanding of EcmaScript 6 and/or TypeScript is encouraged. Bring your laptop and be ready to learn the basics of Angular over two days',
    date: '2019-07-30T00:00:00.000Z',
    links: [
      {
        title: 'Schedule',
        url: 'https://angulardenver.com/workshops',
        kind: 'link',
      },
      {
        title: 'Workshop',
        url: 'https://angulardenver.com/angular-fundamentals',
        kind: 'link',
      },
    ],
  },
  {
    title: 'Angular Denver - Schematics: An Untapped Frontier',
    description:
      'Schematics can accomplish nearly any task and published by anyone. Whether you want to generate hundreds of dynamic files or update source code, Kevin and Brian will demonstrate how accessible custom schematics are for you or your organization. If you find yourself repeating the same logic, enforcing similar patterns, or performing setup logic, again and again, you’ll take away the tools and understanding necessary to start your schematic learning journey.',
    date: '2019-08-01T00:00:00.000Z',
    links: [
      {
        title: 'Angular Denver',
        url: 'https://angulardenver.com/',
        kind: 'link',
      },
    ],
  },
  {
    title: 'Angular Crash Course Workshop (3 days)',
    description:
      "In this three-day crash course, developed and instructed by BrieBug's team of expert software engineers, you will learn the basics of building single page applications using Angular. Attendees will cover many topics, including TypeScript Basics, RxJS Basics, the Angular CLI, Project Structure and Architecture, Components and Templates, Services, Pipes, Forms, HTTPClient, Directives, Routing, and Testing.",
    date: '2019-09-04T00:00:00.000Z',
    location: {
      name: 'BrieBug',
      address: '12596 W Bayaud Ave Suite 201',
      city: 'Lakewood',
      state: 'Colorado',
      country: 'USA',
    },
    links: [
      {
        title: 'Slides',
        url: 'https://briebug.gitbook.io/angular-fundamentals/',
        kind: 'slides',
      },
      {
        title: 'GitHub',
        url: 'https://github.com/schuchard/ng-crash-course-201909',
        kind: 'repo',
      },
      {
        title: 'Tickets',
        url: 'https://www.eventbrite.com/e/angular-crash-course-by-briebug-tickets-63881946622?aff=erelexpmlt#',
        kind: 'link',
      },
    ],
  },
  {
    title: 'Angular Air: Schematics',
    description:
      'Discussing Schematics with Justin Schwartzenberger, Bonnie Brennan, Mike Brocchi, and Alyssa Nicoll on Angular Air',
    date: '2019-11-27T00:00:00.000Z',
    links: [
      {
        title: 'Slides',
        url: 'https://docs.google.com/presentation/d/e/2PACX-1vQpnhSgp2YzM7zM6lPHVsn1574D2E57cwQNYNAdd3ebiLY0fT5grLwIeleWcmKW6bQ4bX1IVjtXOeLF/pub?start=false&loop=false&delayms=3000',
        kind: 'slides',
      },
      {
        title: 'YouTube',
        url: 'https://www.youtube.com/watch?v=V5K8IOvw0Gk',
        kind: 'video',
      },
      {
        title: 'GitHub',
        url: 'https://github.com/schuchard/schematic-starter',
        kind: 'repo',
      },
      {
        title: 'Schematic Resources',
        url: 'https://www.kevinschuchard.com/blog/2019-11-21-schematic-resources/',
        kind: 'link',
      },
    ],
  },
]
