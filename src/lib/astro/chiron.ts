// Chiron: NASA/JPL Horizons heliocentric state vectors (ICRF, TDB) at four epochs, numerically integrated
// with the Sun and planets' gravity (astronomy-engine GravitySimulator). Tested against Horizons positions.
import * as A from 'astronomy-engine'

const J2000_JD = 2451545
const ANCHORS: [number, number[]][] = [
  [2415020.0, [-2.090790955117738, -9.63249774202747, -3.159516733850021, 5.184972162814705e-3, -2.891524259422398e-3, -5.771276381582689e-4]],
  [2433282.5, [-2.740132567118795, -9.216496972237929, -3.059730130213896, 5.133152970699423e-3, -3.201717910395262e-3, -6.837181170018219e-4]],
  [2451545.0, [-3.529597323721606, -8.675401114502414, -2.935904700117774, 4.971227226758336e-3, -3.62641889448695e-3, -8.257960206970687e-4]],
  [2469807.5, [-4.387500259888862, -8.008474728744764, -2.778103294934064, 4.745895904230427e-3, -4.102677295805630e-3, -9.901449814041620e-4]],
]
const STEP = 20
const cache = new Map<string, number>()

function heliocentric(tt: number): A.Vector {
  let best = ANCHORS[0]
  for (const a of ANCHORS) if (Math.abs(a[0] - J2000_JD - tt) < Math.abs(best[0] - J2000_JD - tt)) best = a
  const t0 = best[0] - J2000_JD
  const start = A.AstroTime.FromTerrestrialTime(t0)
  const [x, y, z, vx, vy, vz] = best[1]
  const sim = new A.GravitySimulator(A.Body.Sun, start, [new A.StateVector(x, y, z, vx, vy, vz, start)])
  const n = Math.max(1, Math.ceil(Math.abs(tt - t0) / STEP))
  let state = sim.Update(start)[0]
  for (let i = 1; i <= n; i++) state = sim.Update(A.AstroTime.FromTerrestrialTime(t0 + ((tt - t0) * i) / n))[0]
  return new A.Vector(state.x, state.y, state.z, state.t)
}

/** Geocentric apparent-ish tropical longitude of date (light-time corrected). */
export function chironLongitude(date: Date): number {
  const key = String(date.getTime())
  const hit = cache.get(key)
  if (hit !== undefined) return hit
  const time = A.MakeTime(date)
  const earth = A.HelioVector(A.Body.Earth, time)
  let v = heliocentric(time.tt)
  const dist = Math.hypot(v.x - earth.x, v.y - earth.y, v.z - earth.z)
  v = heliocentric(time.tt - dist / 173.1446) // light-time
  const lon = A.Ecliptic(new A.Vector(v.x - earth.x, v.y - earth.y, v.z - earth.z, time)).elon
  if (cache.size > 500) cache.clear()
  cache.set(key, lon)
  return lon
}
