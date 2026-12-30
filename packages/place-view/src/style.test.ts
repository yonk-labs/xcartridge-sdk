import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PLACE_KINDS, PLACE_LIGHTS, PLACE_LOOKS } from '../../place-maps/src/places.js'
import { artOf, checkStyle, noirParts, PLAIN_SURFACES, ROOM_SURFACES, roomParts, roomStyle, STYLES, TOWN_SURFACES, type PlaceStyle } from './style.js'

const all = { looks: PLACE_LOOKS, lights: PLACE_LIGHTS, kinds: PLACE_KINDS }
it('needs nothing of three.js that the small copy in a city game lacks', () => {
  const code = ['engine', 'view', 'follow', 'effects'].map(f => readFileSync(new URL(`./${f}.ts`, import.meta.url), 'utf8')).join(''), used = new Set([...code.matchAll(/\bTHREE\.([A-Z]\w+)/g)].map(m => m[1]))
  expect(used.size).toBeGreaterThan(40)
  for (const game of ['city-fps', 'city-tps', 'city-tactics', 'city-brawler']) {
    const three = readFileSync(new URL(`../../../sdk/examples-${game}/three.js`, import.meta.url), 'utf8'), has = new Set([...three.slice(three.lastIndexOf('export{')).matchAll(/ as (\w+)/g)].map(m => m[1]))
    expect([...used].filter(n => !has.has(n)), `${game}: add these to tools/sdk/three.mjs`).toEqual([])
  }
})
describe('a style', () => {
  it('knows every surface there is art for, and no other', () => {
    const folders = (at: string) => readdirSync(new URL(`../art/${at}`, import.meta.url), { withFileTypes: true }).filter(f => f.isDirectory()).map(f => f.name).sort()
    expect([folders('textures'), folders('library')]).toEqual([TOWN_SURFACES, ROOM_SURFACES])
    const engine = readFileSync(new URL('./engine.ts', import.meta.url), 'utf8')
    for (const name of PLAIN_SURFACES) expect(engine, name).toMatch(new RegExp(`flat\\('${name}'`))
  })
  it('comes with ready ones that are right, survive a save, and have their art', () => {
    for (const [name, style] of Object.entries(STYLES)) {
      expect(checkStyle(JSON.parse(JSON.stringify(style)), all), name).toEqual(style)
      for (const s of artOf(style).surfaces) expect(existsSync(new URL(`../art/${ROOM_SURFACES.includes(s) ? 'library' : 'textures'}/${s}/color.jpg`, import.meta.url)), s).toBe(true)
    }
  })
  it.each<[unknown, string]>([
    [{ skies: 1 }, 'it has no skies. It takes sky,'], [{ sky: '#ffffff' }, 'sky must be a pair'], [{ sky: ['#fff', '#ffffff'] }, 'sky[0] must be a colour like'], [{ haze: [90, 20] }, 'haze must end after it starts'],
    [{ sun: { power: 'high' } }, 'sun.power must be a number from 0 to 5'], [{ brightness: NaN }, 'brightness must be a number'], [{ surfaces: { gras: '#ffffff' } }, 'surfaces has no gras'], [{ surfaces: { grass: { use: 'constructor' } } }, 'surfaces.grass.use cannot be "constructor"'],
    [{ surfaces: { water: { use: 'lava' } } }, 'surfaces.water has no picture to replace'], [{ rooms: { castle: {} } }, 'rooms knows no kind called castle'], [{ rooms: { cave: { look: 'cheese' } } }, 'rooms.cave.look cannot be "cheese"'],
    [{ rooms: { all: { wall: ['cheese', '#ffffff'] } } }, 'rooms.all.wall cannot be "cheese"'], [{ rooms: { all: { lamp: { color: 'red' } } } }, 'rooms.all.lamp.color must be a colour'], [{ noir: 'red' }, 'noir cannot be "red"'], [{ noir: { ink: '#12' } }, 'noir.ink must be a colour'], [{ noir: { dots: 1 } }, 'noir.dots must be true or false'], [{ exaggerate: 2 }, 'exaggerate must be true, false or a number from 0 to 1'], [{ exaggerate: 'a lot' }, 'exaggerate must be'], [[], 'it must be an object'],
  ])('refuses %j and says why', (style, why) => { expect(() => checkStyle(style as PlaceStyle, all)).toThrow('Style: ' + why) })
  it('says which inks noir prints with', () => {
    expect(noirParts({})).toEqual({})
    expect(noirParts({ noir: 'neon' })).toMatchObject({ name: 'neon', dots: true, grain: false })
    expect(noirParts(checkStyle({ noir: { ink: '#40ff80', dots: false } }))).toMatchObject({ name: 'custom', accent: '#40ff80', dots: false })
  })
  it('gives a room what is said for all, then for its kind, then for its name', () => {
    const style: PlaceStyle = { rooms: { all: { floor: '#111111', ambient: 0.2, lamp: { power: 0.5 } }, shop: { floor: '#222222', lamp: { color: '#ff0000' } }, Saloon: { floor: ['oak', '#333333'] } } }
    expect(checkStyle(style, all)).toBe(style)
    expect(roomStyle(style, { kind: 'shop', name: 'Bakery' })).toEqual({ floor: '#222222', ambient: 0.2, lamp: { power: 0.5, color: '#ff0000' } })
    expect(roomStyle(style, { kind: 'restaurant', name: 'Saloon' })).toEqual({ floor: ['oak', '#333333'], ambient: 0.2, lamp: { power: 0.5 } })
    expect(roomStyle({}, { kind: 'shop', name: 'constructor' })).toEqual({ lamp: {} })
    // A look starts afresh, but the lamps and what was not about walls stay.
    expect(roomStyle({ rooms: { all: { wall: '#111111', wood: '#222222', lamp: { power: 2 } }, cave: { look: 'ice', floor: '#333333' } } }, { kind: 'cave', name: 'x' })).toEqual({ look: 'ice', floor: '#333333', wood: '#222222', lamp: { power: 2 } })
    const base = { wall: ['pine', '#ffffff'], floor: ['oldplanks', '#ffffff'], dado: null, power: 1.5 }
    expect(roomParts(roomStyle(style, { kind: 'shop', name: 'x' }), base)).toEqual({ floor: ['oldplanks', '#222222'], ambient: 0.2, light: '#ff0000', second: null, flame: null, power: 0.75 })
    // A tint for something the room does not have changes nothing.
    expect(roomParts({ lower: '#123456', wall: null as never }, base)).toEqual({ wall: null })
    expect(roomParts({}, base)).toEqual({})
  })
})
