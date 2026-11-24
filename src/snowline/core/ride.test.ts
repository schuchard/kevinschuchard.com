import { describe, expect, it } from 'vitest'
import { createTerrain, terrainFromPoints, type HillPoint } from './terrain'
import {
  FLOW,
  IDLE_LIMIT,
  PHYSICS,
  launchLimit,
  RELEASE,
  topSpeed,
  START_X,
  createRide,
  stepRide,
  type Ride,
  type RideEvent,
  type RideInput,
} from './ride'

const DT = 1 / 120
const hold: RideInput = { hold: true }
const free: RideInput = { hold: false }

/** Runs the ride until done() or the time runs out, and keeps every event. */
function run(
  ride: Ride,
  input: (ride: Ride) => RideInput,
  seconds: number,
  done?: () => boolean
): RideEvent[] {
  const events: RideEvent[] = []
  for (let t = 0; t < seconds; t += DT) {
    stepRide(ride, input(ride), DT)
    events.push(...ride.events)
    ride.events = []
    if (done?.()) break
  }
  return events
}

/** A ride already moving. */
function moving(points: HillPoint[], x: number, speed: number): Ride {
  const ride = createRide(terrainFromPoints(points))
  ride.status = 'riding'
  Object.assign(ride.rider, { x, y: ride.terrain.heightAt(x), speed })
  return ride
}

// Hills: down from x = 0 into a valley at 300, up to a peak at 600, and on.
const hill: HillPoint[] = [
  { x: 0, y: 100 },
  { x: 300, y: -100 },
  { x: 600, y: 100 },
  { x: 900, y: -100 },
  { x: 1200, y: 100 },
]

/** One long, gentle climb: the rider stays on the ground for a while. */
const longClimb: HillPoint[] = [
  { x: 0, y: 0 },
  { x: 2400, y: 400 },
]

/** Hold on the way down, let go at the bottom: the timing the game asks for. */
const timed = (ride: Ride): RideInput => {
  const r = ride.rider
  const down = r.grounded ? ride.terrain.slopeAt(r.x) < 0 : r.vy < 0
  return { hold: down }
}

describe('stepRide', () => {
  it('waits for the first press, then pushes off', () => {
    const ride = createRide(createTerrain(1))
    run(ride, () => free, 1)
    expect(ride.status).toBe('ready')
    expect(ride.rider.x).toBe(START_X)
    run(ride, () => hold, DT)
    expect(ride.status).toBe('riding')
    expect(ride.rider.speed).toBeGreaterThan(PHYSICS.pushOff - 10)
  })

  it('gains more speed down a hill while the button is held', () => {
    const held = moving(hill, 1, 200)
    const loose = moving(hill, 1, 200)
    run(
      held,
      () => hold,
      3,
      () => held.rider.x >= 300
    )
    run(
      loose,
      () => free,
      3,
      () => loose.rider.x >= 300
    )
    expect(held.rider.speed).toBeGreaterThan(loose.rider.speed * 1.2)
  })

  it('loses speed up a hill while the button is held past the grace, so you let go', () => {
    const held = moving(longClimb, 10, 700)
    const loose = moving(longClimb, 10, 700)
    run(held, () => hold, 1.2)
    run(loose, () => free, 1.2)
    expect(held.rider.grounded && loose.rider.grounded).toBe(true)
    expect(loose.rider.speed).toBeGreaterThan(held.rider.speed + 50)
  })

  it('flies off the lip when you let go, and later when you hold into the climb', () => {
    /** Where the rider first leaves the ground, climbing from the valley at 300. */
    const launchX = (input: RideInput) => {
      const ride = moving(hill, 300, 700)
      run(
        ride,
        () => input,
        3,
        () => !ride.rider.grounded
      )
      return ride.rider.grounded ? Infinity : ride.rider.x
    }
    const loose = launchX(free)
    expect(loose).toBeLessThan(650)
    expect(launchX(hold)).toBeGreaterThan(loose)
  })

  it('boosts a clean landing along a downslope', () => {
    const ride = moving(hill, 650, 0)
    const slope = ride.terrain.slopeAt(700)
    // Just above the downslope at x = 700, moving along it.
    Object.assign(ride.rider, {
      x: 700,
      y: ride.terrain.heightAt(700) + 1,
      vx: 500,
      vy: 500 * slope,
      grounded: false,
    })
    ride.airTime = 1
    // Speed on the ground is horizontal, so compare with the horizontal speed in.
    const before = ride.rider.vx
    const events = run(
      ride,
      () => hold,
      1,
      () => ride.rider.grounded
    )
    expect(events).toContainEqual(
      expect.objectContaining({ type: 'land', clean: true, thud: false })
    )
    expect(ride.rider.speed).toBeGreaterThan(before)
    expect(ride.cleanLandings).toBe(1)
  })

  it('is not clean on the rounded top or low on the slope, even along the ground', () => {
    // The downhill runs from the crest at 600 to the valley at 900.
    for (const x of [615, 860]) {
      const ride = moving(hill, 650, 0)
      const slope = ride.terrain.slopeAt(x)
      Object.assign(ride.rider, {
        x,
        y: ride.terrain.heightAt(x) + 1,
        vx: 500,
        vy: 500 * slope,
        grounded: false,
      })
      const events = run(
        ride,
        () => hold,
        1,
        () => ride.rider.grounded
      )
      expect(events).toContainEqual(
        expect.objectContaining({ type: 'land', clean: false, thud: false })
      )
    }
  })

  it('loses speed, but not all of it, on a landing into an uphill face', () => {
    const ride = moving(hill, 400, 0)
    Object.assign(ride.rider, {
      x: 500,
      y: ride.terrain.heightAt(500) + 1,
      vx: 900,
      vy: -540,
      grounded: false,
    })
    ride.airTime = 1
    const events = run(
      ride,
      () => free,
      1,
      () => ride.rider.grounded
    )
    expect(events).toContainEqual(
      expect.objectContaining({ type: 'land', clean: false, thud: true })
    )
    // A setback, not a restart: it keeps a good part of its horizontal speed.
    expect(ride.rider.speed).toBeLessThan(900 * 0.9)
    expect(ride.rider.speed).toBeGreaterThan(900 * 0.5)
  })

  describe('letting go at the bottom of a valley', () => {
    /** A rider at x on the hill, holding since holdFrom, moving at 600. */
    const at = (x: number, holdFrom = 0) => {
      const ride = moving(hill, x, 600)
      ride.held = true
      ride.holdFrom = holdFrom
      return ride
    }
    /** Lets go for one step; returns the event and the speed against a rider that kept holding. */
    const letGo = (x: number, holdFrom = 0) => {
      const ride = at(x, holdFrom)
      const control = at(x, holdFrom)
      const events = run(ride, () => free, DT)
      run(control, () => hold, DT)
      return { events, ride, gain: ride.rider.speed / control.rider.speed }
    }

    it('is perfect right at the bottom, and boosts the speed', () => {
      const { events, ride, gain } = letGo(300)
      expect(events).toContainEqual(expect.objectContaining({ type: 'release', grade: 'perfect' }))
      expect(gain).toBeGreaterThan(RELEASE.perfectBoost - 0.02)
      expect(ride.boost).toBeGreaterThan(1)
      expect(ride.perfectReleases).toBe(1)
    })

    it('is perfect a little early too, and good a little later', () => {
      const early = 300 - 0.8 * RELEASE.perfect * 600
      const later = 300 + ((RELEASE.perfect + RELEASE.good) / 2) * 600
      expect(letGo(early).events).toContainEqual(
        expect.objectContaining({ type: 'release', grade: 'perfect' })
      )
      expect(letGo(later).events).toContainEqual(
        expect.objectContaining({ type: 'release', grade: 'good' })
      )
    })

    it('says how far from the bottom the release was, in seconds: early below 0, late above', () => {
      const early = letGo(300 - 0.05 * 600).events.find((e) => e.type === 'release')
      const late = letGo(300 + 0.3 * 600).events.find((e) => e.type === 'release')
      expect(early).toMatchObject({ grade: 'perfect' })
      expect(early && 'off' in early && early.off).toBeCloseTo(-0.05, 6)
      expect(late).toMatchObject({ grade: 'miss' })
      expect(late && 'off' in late && late.off).toBeCloseTo(0.3, 6)
    })

    it('is a miss well up the next hill, with no boost', () => {
      const { events, ride } = letGo(300 + 2 * RELEASE.good * 600)
      expect(events).toContainEqual(expect.objectContaining({ type: 'release', grade: 'miss' }))
      expect(ride.boost).toBe(0)
    })

    it('does not grade a release at the bottom of a small bump', () => {
      const bump: HillPoint[] = [
        { x: 0, y: 0 },
        { x: 120, y: -RELEASE.minDrop * 0.6 },
        { x: 240, y: 0 },
      ]
      const ride = moving(bump, 120, 600)
      ride.held = true
      ride.holdFrom = 0
      const events = run(ride, () => free, DT)
      expect(events.filter((e) => e.type === 'release')).toEqual([])
    })

    it('does not count a hold that started near the bottom', () => {
      const { events } = letGo(300, 150)
      expect(events.filter((e) => e.type === 'release')).toEqual([])
    })
  })

  it('measures each jump from where it left the ground', () => {
    const ride = moving(hill, 300, 700)
    const events = run(
      ride,
      () => free,
      4,
      () => ride.rider.grounded && ride.rider.x > 700
    )
    const jumps = events.flatMap((e) => (e.type === 'land' ? [e.jump] : []))
    expect(jumps.length).toBeGreaterThan(0)
    expect(Math.max(...jumps)).toBeGreaterThan(5)
    expect(ride.longestJump).toBe(Math.max(...jumps))
  })

  it('builds the dive over a moment after a press, and drops it at once on release', () => {
    const ride = moving([{ x: 0, y: 0 }], 100, 300)
    run(ride, () => hold, DT)
    expect(ride.weight).toBeGreaterThan(0)
    expect(ride.weight).toBeLessThan(0.1)
    run(ride, () => hold, PHYSICS.weightUp)
    expect(ride.weight).toBe(1)
    run(ride, () => free, DT)
    expect(ride.weight).toBe(0)
  })

  it('stops speeding up in a long fall', () => {
    const ride = moving([{ x: 0, y: 0 }], 100, 0)
    Object.assign(ride.rider, { y: 5000, vx: 100, vy: 0, grounded: false })
    run(ride, () => free, 3)
    expect(ride.rider.vy).toBeCloseTo(-PHYSICS.maxFall)
    run(ride, () => hold, 3)
    expect(ride.rider.vy).toBeCloseTo(-PHYSICS.maxDiveFall)
  })

  it('counts the time since the last press or release, held or not', () => {
    const ride = moving([{ x: 0, y: 0 }], 100, 600)
    run(ride, () => free, 2)
    expect(ride.idle).toBeCloseTo(2, 1)
    run(ride, () => hold, DT)
    expect(ride.idle).toBe(0)
    // Holding down without a let-go is not input either.
    run(ride, () => hold, 3)
    expect(ride.idle).toBeCloseTo(3, 1)
    expect(IDLE_LIMIT).toBe(30)
  })

  describe('Flow', () => {
    /** Lets go right at the bottom of the valley at 300: a perfect release. */
    const perfect = (ride: Ride) => {
      Object.assign(ride.rider, { x: 300, y: ride.terrain.heightAt(300), grounded: true })
      ride.held = true
      ride.holdFrom = 0
      return run(ride, () => free, DT)
    }

    it(`starts after ${FLOW.chain} perfect releases in a row, with a kick and a higher top speed`, () => {
      const ride = moving(hill, 300, 500)
      let events: RideEvent[] = []
      for (let i = 0; i < FLOW.chain; i++) events = perfect(ride)
      expect(ride.chain).toBe(FLOW.chain)
      expect(events).toContainEqual({ type: 'flow' })
      expect(ride.flow).toBeGreaterThan(0)
      expect(ride.flows).toBe(1)
      expect(topSpeed(ride)).toBeGreaterThan(PHYSICS.maxSpeed)
    })

    it('ends on a miss', () => {
      const ride = moving(hill, 300, 500)
      for (let i = 0; i < FLOW.chain; i++) perfect(ride)
      Object.assign(ride.rider, { x: 300 + 2 * RELEASE.good * 600, speed: 600 })
      ride.held = true
      ride.holdFrom = 0
      run(ride, () => free, DT)
      expect(ride.chain).toBe(0)
      expect(ride.flow).toBe(0)
    })

    it('counts only perfect releases: a good one neither builds nor breaks the chain', () => {
      const ride = moving(hill, 300, 500)
      perfect(ride)
      expect(ride.chain).toBe(1)
      // A good release: a little after the bottom of the valley.
      const late = 300 + ((RELEASE.perfect + RELEASE.good) / 2) * 600
      Object.assign(ride.rider, {
        x: late,
        y: ride.terrain.heightAt(late),
        speed: 600,
        grounded: true,
      })
      ride.held = true
      ride.holdFrom = 0
      const events = run(ride, () => free, DT)
      expect(events).toContainEqual(expect.objectContaining({ type: 'release', grade: 'good' }))
      expect(ride.chain).toBe(1)
    })

    it('does not build the chain from a clean landing', () => {
      const ride = moving(hill, 650, 0)
      const slope = ride.terrain.slopeAt(700)
      Object.assign(ride.rider, {
        x: 700,
        y: ride.terrain.heightAt(700) + 1,
        vx: 500,
        vy: 500 * slope,
        grounded: false,
      })
      ride.airTime = 1
      const events = run(
        ride,
        () => hold,
        1,
        () => ride.rider.grounded
      )
      expect(events).toContainEqual(expect.objectContaining({ type: 'land', clean: true }))
      expect(ride.chain).toBe(0)
    })

    it('keeps going through a cased landing, one step down the chain', () => {
      const ride = moving(hill, 400, 0)
      ride.flow = 3
      ride.chain = 3
      Object.assign(ride.rider, {
        x: 500,
        y: ride.terrain.heightAt(500) + 1,
        vx: 500,
        vy: -300,
        grounded: false,
      })
      ride.airTime = 1
      run(
        ride,
        () => free,
        1,
        () => ride.rider.grounded
      )
      expect(ride.flow).toBeGreaterThan(0)
      expect(ride.chain).toBe(2)
    })

    it('times each Flow and keeps the longest this ride', () => {
      const ride = moving([{ x: 0, y: 0 }], 100, 600)
      ride.flow = 1.5
      run(ride, () => free, 2)
      expect(ride.flow).toBe(0)
      expect(ride.longestFlow).toBeCloseTo(1.5, 1)
      // A shorter Flow later does not lower the longest.
      ride.flow = 0.5
      ride.flowTime = 0
      run(ride, () => free, 1)
      expect(ride.longestFlow).toBeCloseTo(1.5, 1)
    })

    it('runs out after a while without another perfect', () => {
      const ride = moving([{ x: 0, y: 0 }], 100, 300)
      ride.flow = 1
      ride.chain = FLOW.chain
      run(ride, () => free, 1.1)
      expect(ride.flow).toBe(0)
      expect(ride.chain).toBe(0)
    })
  })

  it('pushes harder down a hill when slow: the comeback', () => {
    const slow = moving(hill, 1, PHYSICS.minSpeed)
    const before = slow.rider.speed
    run(slow, () => hold, 0.5)
    const fast = moving(hill, 1, 700)
    run(fast, () => hold, 0.5)
    expect(slow.rider.speed - before).toBeGreaterThan(fast.rider.speed - 700)
  })

  it('throws you up off the next lip after a timed downhill', () => {
    // Taller hills, like the generated course: crest 0, valley 400, crest 800.
    const tall: HillPoint[] = [
      { x: 0, y: 150 },
      { x: 400, y: -150 },
      { x: 800, y: 150 },
      { x: 1200, y: -150 },
    ]
    const ride = moving(tall, 1, 300)
    let peak = 0
    const events = run(
      ride,
      (r) => ({ hold: r.rider.x < 400 }),
      4,
      () => {
        if (!ride.rider.grounded) {
          peak = Math.max(peak, ride.rider.y - ride.terrain.heightAt(ride.rider.x))
        }
        return ride.rider.x > 820 && ride.rider.grounded
      }
    )
    const launchAt = events.findIndex((e) => e.type === 'launch')
    expect(launchAt).toBeGreaterThanOrEqual(0)
    expect(peak).toBeGreaterThan(40)
  })

  it('forgives holding through the valley into the climb, but not a long hold uphill', () => {
    // Up a long climb, holding for a short or a long time.
    const climb = (holdFor: number) => {
      const ride = moving(longClimb, 10, 600)
      ride.weight = 1
      run(ride, (r) => ({ hold: r.time < holdFor }), 1.2)
      return ride.rider.speed
    }
    const letGo = climb(0)
    expect(climb(PHYSICS.digGrace * 0.8)).toBeGreaterThan(letGo - 15)
    expect(climb(1.2)).toBeLessThan(letGo - 60)
  })

  describe('a timed downhill and the climb after it', () => {
    // From halfway down (x = 150), hold to the valley at 300, then let go up the climb.
    const ride = moving(hill, 150, 500)
    let valley = 0
    let halfwayUp = 0
    run(
      ride,
      (r) => ({ hold: r.rider.x < 300 }),
      3,
      () => {
        if (!valley && ride.rider.x >= 300) valley = ride.rider.speed
        if (valley && !halfwayUp && ride.rider.x >= 450) halfwayUp = ride.rider.speed
        return halfwayUp > 0 || !ride.rider.grounded
      }
    )

    it('speeds you up, but not in a rush', () => {
      expect(valley).toBeGreaterThan(500)
      expect(valley).toBeLessThan(500 * 1.3)
    })

    it('carries nearly all of that speed up the next climb', () => {
      expect(halfwayUp).toBeGreaterThan(valley * 0.9)
    })
  })

  it('carries a dive landing through the valley and into the climb, button held', () => {
    // Falling along the downslope at x = 650 (crest 600, valley 900), holding.
    const ride = moving(hill, 640, 0)
    const slope = Math.atan(ride.terrain.slopeAt(650))
    Object.assign(ride.rider, {
      x: 650,
      y: ride.terrain.heightAt(650) + 1,
      vx: 900 * Math.cos(slope),
      vy: 900 * Math.sin(slope),
      grounded: false,
    })
    ride.airTime = 1
    ride.weight = 1
    let landed = 0
    let valley = 0
    let intoClimb = 0
    run(
      ride,
      (r) => ({ hold: r.rider.x < 900 + 0.3 * 300 }),
      3,
      () => {
        if (!landed && ride.rider.grounded) landed = ride.rider.speed
        if (!valley && ride.rider.x >= 900) valley = ride.rider.speed
        if (valley && !intoClimb && ride.rider.x >= 990) intoClimb = ride.rider.speed
        return intoClimb > 0 || (landed > 0 && !ride.rider.grounded)
      }
    )
    expect(landed).toBeGreaterThan(900 * 0.95)
    expect(valley).toBeGreaterThanOrEqual(landed)
    expect(intoClimb).toBeGreaterThan(valley * 0.95)
  })

  it('climbs a hill in one piece: one lift-off, and most of the speed kept', () => {
    const ride = moving(hill, 300, 500)
    let liftOff = 0
    const events = run(
      ride,
      () => free,
      3,
      () => {
        if (!ride.rider.grounded && !liftOff) liftOff = ride.rider.speed
        return ride.rider.x > 700
      }
    )
    const launches = events.filter((e) => e.type === 'launch').length
    expect(launches).toBe(1)
    expect(liftOff).toBeGreaterThan(500 * 0.88)
  })

  it('leaves the lip at full speed, and eases a huge rise in the air', () => {
    const steep: HillPoint[] = [
      { x: 0, y: -100 },
      { x: 200, y: 300 },
      { x: 400, y: -100 },
    ]
    const ride = moving(steep, 100, 1600)
    ride.rider.angle = Math.atan(ride.terrain.slopeAt(100))
    run(
      ride,
      () => free,
      2,
      () => !ride.rider.grounded
    )
    const atLip = Math.hypot(ride.rider.vx, ride.rider.vy)
    expect(atLip).toBeGreaterThan(ride.rider.speed * 0.97)
    // A moment later the rise is near the limit, much less than gravity alone allows.
    const vy = ride.rider.vy
    run(ride, () => free, 0.4)
    expect(ride.rider.vy).toBeLessThan(vy - PHYSICS.airGravity * 0.4 - 100)
  })

  it('lets you fly higher in Flow', () => {
    const ride = moving(hill, 300, 500)
    const normal = launchLimit(ride)
    ride.flow = 1
    expect(launchLimit(ride)).toBeCloseTo(normal * FLOW.lift)
    expect(FLOW.lift).toBeGreaterThan(1)
  })

  it('rewards timing: hold down and let go up beats never pressing', () => {
    const far = (policy: (ride: Ride) => RideInput) => {
      const ride = createRide(createTerrain(11))
      // The ride is endless: compare how far each gets in two minutes.
      run(ride, (r) => (r.status === 'ready' ? hold : policy(r)), 120)
      return ride.distance
    }
    expect(far(timed)).toBeGreaterThan(far(() => free) * 1.5)
  })
})
