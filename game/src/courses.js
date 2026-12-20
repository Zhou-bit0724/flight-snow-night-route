// The three night routes of Snow Night Route: where each flies, how tight its
// rings are, what weather it throws at the pilot, and how the course is laid
// out. Layouts are seeded, so every pilot flies the same sky and the staged
// screenshots are reproducible.

export const ROUTES = [
  {
    id: 'snow-city',
    name: 'Snow City Circuit',
    chinese: '雪城环线',
    goal: '12 rings over the snowy downtown',
    rings: 12,
    spacing: 270,
    ringRadius: 0.46,
    time: 62,
    fuel: 100,
    heading: 42,
    altBase: 780,
    clouds: 5,
    towers: 4,
    palette: {
      skyTop: '#0a1633', skyMid: '#16294f', skyLow: '#3d4a73',
      ground: '#101c33', groundFar: '#27365a', building: '#131f38',
      accent: '#ffc45c', ring: '#ffcf5e', ringEdge: '#e33b3b',
      moon: true, river: false, dawn: false,
    },
  },
  {
    id: 'river-lights',
    name: 'River Lights Run',
    chinese: '江灯航线',
    goal: '14 rings along the lantern river',
    rings: 14,
    spacing: 255,
    ringRadius: 0.41,
    time: 66,
    fuel: 96,
    heading: 118,
    altBase: 640,
    clouds: 8,
    towers: 5,
    palette: {
      skyTop: '#071228', skyMid: '#10244a', skyLow: '#2c4470',
      ground: '#0c1830', groundFar: '#1f3358', building: '#101c34',
      accent: '#ffd27a', ring: '#ffb84d', ringEdge: '#ff4747',
      moon: true, river: true, dawn: false,
    },
  },
  {
    id: 'dawn-landing',
    name: 'Dawn Landing',
    chinese: '黎明进近',
    goal: '16 rings to the dawn runway',
    rings: 16,
    spacing: 245,
    ringRadius: 0.37,
    time: 72,
    fuel: 92,
    heading: 274,
    altBase: 520,
    clouds: 7,
    towers: 7,
    palette: {
      skyTop: '#1c2348', skyMid: '#57406b', skyLow: '#c96f4a',
      ground: '#1a2038', groundFar: '#4a3a52', building: '#1d2138',
      accent: '#ffcf87', ring: '#ffd76a', ringEdge: '#e8452c',
      moon: false, river: false, dawn: true,
    },
  },
];

// Small deterministic PRNG (mulberry32) so a route is the same sky every run.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Lay out one route: rings wander smoothly so the racing line is flyable,
// snow squalls and radio towers sit off that line as real choices, and
// floating sky-lanterns refund fuel and boost to pilots who detour for them.
export function buildCourse(routeIndex) {
  const route = ROUTES[routeIndex];
  const rand = seededRandom(20261220 + routeIndex * 7919);
  const rings = [];
  let x = 0;
  let y = 0.08;
  for (let i = 0; i < route.rings; i++) {
    const last = i === route.rings - 1;
    x = clamp(x + (rand() - 0.5) * 1.05, -0.78, 0.78);
    y = clamp(y + (rand() - 0.5) * 0.72, -0.42, 0.58);
    if (routeIndex === 2 && i >= route.rings - 3) {
      // The dawn approach descends and centres onto the runway.
      const k = (i - (route.rings - 3)) / 2;
      x *= 1 - k * 0.85;
      y = y * (1 - k) + -0.52 * k;
    }
    rings.push({
      n: i + 1,
      z: 420 + i * route.spacing,
      x: last && routeIndex === 2 ? 0 : x,
      y: last && routeIndex === 2 ? -0.52 : y,
      r: route.ringRadius * (last ? 1.12 : 1),
      state: 'wait',
    });
  }
  const length = rings[rings.length - 1].z + 520;

  const hazards = [];
  const scatter = (count, kind) => {
    for (let i = 0; i < count; i++) {
      const z = 650 + rand() * (length - 1100);
      const near = rings.reduce((best, r) =>
        Math.abs(r.z - z) < Math.abs(best.z - z) ? r : best, rings[0]);
      // Park the hazard beside the racing line: close enough to punish a
      // lazy line, far enough that a deliberate one threads past.
      const side = rand() < 0.5 ? -1 : 1;
      hazards.push({
        kind,
        z,
        x: clamp(near.x + side * (0.52 + rand() * 0.4), -1.05, 1.05),
        y: kind === 'tower' ? -0.78 : clamp(near.y + (rand() - 0.5) * 0.8, -0.5, 0.65),
        r: kind === 'tower' ? 0.3 : 0.42,
        hit: false,
        seed: rand() * 100,
      });
    }
  };
  scatter(route.clouds, 'cloud');
  scatter(route.towers, 'tower');
  hazards.sort((a, b) => a.z - b.z);

  const pickups = [];
  for (let i = 0; i < 6; i++) {
    const ring = rings[Math.min(rings.length - 1, 1 + i * 2)];
    pickups.push({
      z: ring.z + route.spacing * 0.5,
      x: clamp(ring.x + (rand() - 0.5) * 0.9, -0.85, 0.85),
      y: clamp(ring.y + (rand() - 0.5) * 0.6, -0.45, 0.6),
      taken: false,
      seed: rand() * 100,
    });
  }
  return { route, rings, hazards, pickups, length };
}
