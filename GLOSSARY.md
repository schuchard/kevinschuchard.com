# kevinschuchard.com

Kevin Schuchard's personal site: his work history, long-form writing, talks, and projects.

## Writing

**Post**:
A long-form article on the blog, identified by a dated slug (`YYYY-MM-DD-title`) that never changes.
_Avoid_: Article, blog entry

**Draft**:
A Post that is visible while writing locally and hidden from the production site.
_Avoid_: Unpublished, WIP

**Published**:
The state of a Post that is not a Draft in the current environment.

**Tag**:
A topic label on a Post. Two labels that produce the same slug are the same Tag.
_Avoid_: Category, topic

**Catalog**:
The ordered set of Published Posts, newest first, with their Tags. Every page, Feed, and the sitemap read from it.
_Avoid_: Content index, library

**Feed**:
The RSS document that lists Published Posts for subscribers.
_Avoid_: RSS (as a noun for the concept), newsletter

## Other content

**Talk**:
A conference talk, meetup presentation, workshop, or podcast appearance.
_Avoid_: Event

**Project**:
A product, open-source repository, or experiment shown on the Projects page.

**Role**:
A job title held at an employer, or a client engagement done through that employer, with its dates. Listed in `content/work.ts`.
_Avoid_: Job, position

**Timeline**:
The home page list of every Role, Project, Post, and Talk, newest first. A Talk given at several events is one Timeline entry.
_Avoid_: Record, feed, activity

**Snow Line**:
The small game hidden in the rule above the Timeline. Clicking the rule zooms into it, and the rule becomes the ground of the course. Its own domain in `src/snowline/` (see its README).
_Avoid_: Easter egg (as its name), mini-game
