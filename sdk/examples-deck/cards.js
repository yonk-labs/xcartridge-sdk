// How a card, a relic and the small marks look. Pictures are files; the marks are drawn here.
import { CARDS, RELICS, WORDS } from './data.js'
import { costOf, spec } from './fight.js'
import { cardText, plain } from './words.js'

const shapes = {
  hit: '<path d="M20 3 8.5 14.5M6 11l7 7M8 16l-4 4"/>',
  guard: '<path d="M12 3l8 3v5c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z"/>',
  powder: '<path d="M7 9h10l1.5 9a3 3 0 0 1-3 3h-7a3 3 0 0 1-3-3zM9 9V6h6v3M15 6c0-3 3-1 4-4"/>',
  charge: '<path d="M13 2 5 13h6l-1 9 9-12h-6z"/>',
  barbs: '<path d="M12 2v20M2 12h20M5 5l14 14M19 5 5 19"/>',
  fury: '<path d="M12 21c-4 0-7-3-7-7 0-3 2-5 3-8 2 1 3 3 3 5 1-2 1-5 0-8 5 2 8 6 8 11 0 4-3 7-7 7z"/>',
  crack: '<path d="M4 4h16v16H4zM13 4l-3 6 5 3-4 7"/>',
  soak: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>',
  power: '<path d="M4 20V9l4-4v15M8 7c5-4 7 3 12-1v9c-5 4-7-3-12 1"/>',
  hazard: '<path d="M12 3 22 20H2zM12 9v5M12 17v.5"/>',
  heal: '<path d="M12 4v16M4 12h16"/>',
  call: '<path d="M4 9v6h4l7 5V4L8 9zM18 9c1.5 2 1.5 4 0 6"/>',
  faded: '<path d="M3 8c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0"/>',
}
export const icon = name => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${shapes[name]}</svg>`
export const boat = '<svg class="boat" viewBox="0 0 40 40" aria-hidden="true"><path class="hull" d="M4 27h32l-6 9H10z"/><path class="sail" d="M19 4v20H6C7 14 12 8 19 4zM22 8c7 3 10 9 11 16H22z"/></svg>'

export const cardName = c => CARDS[c.card].name + (c.up ? ' +' : '')
// s and foe give the numbers of this moment. tag is a line under the card, such as a price.
export function cardHtml(c, { s, foe, attrs = '', cls = '', tag = '', off = '', cost } = {}) {
  const card = spec(c), now = cost ?? (s?.f ? costOf(s, c) : card.cost), text = cardText(c, s, foe)
  const label = `${cardName(c)}. ${now === null ? 'Cannot be played' : `Costs ${now} energy`}. ${plain(text)}${tag ? ' ' + plain(tag) : ''}${off ? ' ' + off : ''}`
  return `<button type="button" class="card ${card.kind} ${cls}${off ? ' off' : ''}" ${attrs} aria-label="${label}"><span class="face"><span class="name">${cardName(c)} </span><img src="./art/c${card.art}.webp" alt="" draggable="false"><span class="text">${text} </span>${tag ? `<span class="tag">${tag} </span>` : ''}</span>${now === null ? '' : `<span class="cost${now < card.cost ? ' less' : ''}">${now} </span>`}</button>`
}
export const relicImg = (id, size = 44) => `<img src="./art/r${id}.webp" alt="" width="${size}" height="${size}" class="relic">`
export const relicHtml = (id, price = '') => `${relicImg(id, 48)}<span><b>${RELICS[id].name} </b>${RELICS[id].text}${price ? ` <em>${price}</em>` : ''}</span>`
export const wordHtml = k => `<p class="word">${icon(k === 'cannon' ? 'powder' : k === 'once' ? 'faded' : k)}<span><b>${WORDS[k][0]}.</b> ${WORDS[k][1]}</span></p>`
