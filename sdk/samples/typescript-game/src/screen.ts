// Turns a Night into DOM updates. It never changes the game.
import { GOAL, HOURS, over, type Night } from './rules.js'

export const element = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T

function message(s: Night) {
  if (s.stowed >= GOAL) return `Home with ${s.stowed} fish. You win!`
  if (s.hour >= HOURS) return `Dawn. Only ${s.stowed} of ${GOAL} fish stowed. You lose.`
  if (s.last === 0) return 'A squall empties the hold.'
  if (s.last) return `You haul up ${s.last}.`
  return s.hour ? 'Stowed safely below.' : 'Cast for fish, then stow them before a squall.'
}

export function draw(s: Night, paused: boolean) {
  element('stowed').textContent = `${s.stowed} / ${GOAL}`
  element('hold').textContent = String(s.hold)
  element('hours').textContent = String(HOURS - s.hour)
  element<HTMLMeterElement>('progress').value = Math.min(s.stowed, GOAL)
  element('net').textContent = '🐟'.repeat(Math.min(s.hold, 30))
  // Only write when the words change, so screen readers hear each one once.
  if (element('status').textContent !== message(s)) element('status').textContent = message(s)
  element<HTMLButtonElement>('cast').disabled = paused || over(s)
  element<HTMLButtonElement>('stow').disabled = paused || over(s) || !s.hold
  element<HTMLButtonElement>('again').disabled = paused
}
