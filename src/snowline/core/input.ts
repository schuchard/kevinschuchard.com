// The one button, as a timeline. The browser says when a key or finger went
// down or up (the event's timestamp), but the game only steps once a frame.
// Reading the button at the frame moved every press and release to the next
// frame: up to 17 ms late at 60 Hz, 33 ms at 30 Hz, in a perfect window of
// ±70 ms. Here each change waits in a queue with its time, and each physics
// step takes the changes that happened nearest its own start. Pure, so tests
// can drive it.

/** A press (down) or a release (up), at a time in milliseconds. */
export type InputEdge = { t: number; down: boolean }

export type InputTimeline = {
  /** The button after the last change applied. */
  down: boolean
  /** Changes not applied yet, oldest first. */
  edges: InputEdge[]
}

export function createInput(): InputTimeline {
  return { down: false, edges: [] }
}

/**
 * Records a change at time t. A change that does not change anything is
 * ignored, and times never go backwards, so the queue stays in order.
 */
export function pushEdge(input: InputTimeline, t: number, down: boolean): void {
  const lastEdge = input.edges[input.edges.length - 1]
  const current = lastEdge ? lastEdge.down : input.down
  if (down === current) return
  input.edges.push({ t: lastEdge ? Math.max(t, lastEdge.t) : t, down })
}

/**
 * The button for a physics step that starts at `start` and lasts `length`
 * milliseconds. It applies every change up to the middle of the step, so a
 * change lands on the step that starts nearest to it. A press and a release
 * that both fall in one step still hold that step, so a quick tap is never lost.
 */
export function holdForStep(input: InputTimeline, start: number, length: number): boolean {
  const until = start + length / 2
  let pressed = false
  while (input.edges.length > 0 && input.edges[0].t <= until) {
    const edge = input.edges.shift()!
    input.down = edge.down
    if (edge.down) pressed = true
  }
  return input.down || pressed
}
