// Invented site lists shared by the tests. The same numbers give the same list every time.
export function makeSites(n, seed = 11) {
  const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  return Array.from({ length: n }, (_, i) => ({ id: 'S' + i, customers: Math.round(100 + r() * 900), battery: 1 + r() * 5, charge: 100, cover: r() * 50, cuts: 30, lat: 23.99 + (r() - .5) * .3, lon: 90.4 + (r() - .5) * .3, down: r() < .8, fixed: r() < .1, basicOk: true, lock: 'auto' }));
}
