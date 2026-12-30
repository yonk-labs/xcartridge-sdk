// The town and the places of the quests. Everything here follows from a seed, so none of it is in the save.
import { places } from './sdk.js'
import { DOORS, TOWN } from './data.js'
import { jobs, SORTS } from './quests.js'

/** The house of the Red Hoods is a large one, and the guild hall a small one, whatever the builder would pick. */
export const home = places.makeRegion(TOWN)
export const doorOf = name => places.doorOf(home, DOORS[name])
/** What a door is called in the story: guild, inn, smithy, market, hideout, watch, sexton, crypt, or null. */
const names = Object.fromEntries(Object.entries(DOORS).map(([name, id]) => [id, name]))
/** Where the road leaves the town: the way to the quests. */
export const road = { ...home.start }

/** The quest that was taken, with everything that follows from its three values. */
export const jobOf = run => run.quest && jobs.job(run.quest)
/** The region the squad walks in: the town, the town with one more way out of it, or a village. */
export const regionOf = run => run.quest && (run.away || !SORTS[run.quest.sort].town) ? jobs.region(run.quest, home, road) : home
export const mapOf = run => places.mapAt(regionOf(run), run.at)
export const nameAt = run => run.away ? null : run.at.door === null ? 'street' : names[run.at.door] ?? null
/** True where a quest is being done, and not in town. */
export const onQuest = run => !!run.quest && (run.away || run.at.door === 'quest')
export const hereOf = run => `${run.away ? 'away:' : ''}${run.at.door ?? 'street'}/${run.at.level}`
export const doorName = (run, id) => { const d = places.doorOf(regionOf(run), id), n = run.away ? null : names[id]; return n === 'guild' ? 'Lantern Guild' : n === 'hideout' ? 'The big house' : d.name === 'House' ? 'A home' : d.name }
