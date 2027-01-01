import { expect, it } from 'vitest'
import { buildAt, builtAt, canPlaceAt, destroyAt, makeRegion, updateAt, walkable, TILE } from './places.js'

it('builds a road up to a door, and bridges that people can cross', () => {
  let bridges = 0, roads = 0
  for (const seed of [1, 2, 3, 4]) for (const options of [{ setting: 'openland', water: 'river' }, { setting: 'rural', water: 'river' }] as const) {
    const region = makeRegion({ seed, ...options }), { map } = region
    for (let y = 0; y < map.height; y += 2) for (let x = 0; x < map.width; x += 2) for (const facing of [0, 1] as const) {
      if (map.tiles[y][x] !== TILE.WATER || !canPlaceAt(region, x, y, 'bridge', facing)) continue
      const was = JSON.stringify(map.tiles), squares = buildAt(region, x, y, 'bridge', { facing, stage: 0 })
      expect(squares.length).toBeGreaterThan(0)
      expect(JSON.stringify(map.tiles)).toBe(was) // nobody crosses before it is finished
      updateAt(region, x, y, { stage: 1 })
      const b = builtAt(region, x, y)!
      expect(facing ? b.h : b.w).toBe(2)
      for (let j = b.y; j < b.y + b.h; j++) for (let i = b.x; i < b.x + b.w; i++) expect(walkable(map, i, j)).toBe(true)
      expect(destroyAt(region, x, y).length).toBe(squares.length)
      expect(JSON.stringify(map.tiles)).toBe(was)
      bridges++
    }
    for (const { spot } of region.doors) { const x = Math.floor(spot.x), y = Math.floor(spot.y); if (canPlaceAt(region, x, y, 'road')) { expect(buildAt(region, x, y, 'road').length).toBe(1); expect(walkable(map, x, y)).toBe(true); roads++ } }
  }
  expect(bridges).toBeGreaterThan(50)
  expect(roads).toBeGreaterThan(0)
})
