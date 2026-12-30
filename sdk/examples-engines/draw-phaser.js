// The garden in Phaser, seen from above. It reads the numbers `look` gives it and decides nothing.
import * as Phaser from './phaser.js'
import { H, HIVE, W } from './rules.js'
import { ANGRY, INK, LAWN, PETALS, POLLEN } from './palette.js'

export const name = 'Phaser ' + Phaser.VERSION
const M = 96 // Pixels for one meter, before the camera zooms.
const tint = color => parseInt(color.slice(1), 16)
const PICTURES = { bee: 192, wasp: 192, wing: 96, petals: 192, leaves: 192, hive: 384, bush: 192, grass: 256 }

/** Starts Phaser inside `host`. `still` leaves out the shaking. */
export const create = (host, still) => new Promise(ready => {
  let now, seen, scene, bee, wasps, flowers, pollen, dust = 0
  const insect = (body, size) => {
    const wings = [-1, 1].map(side => scene.add.image(-0.05 * M, side * 0.12 * M, 'wing').setOrigin(0.45, side < 0 ? 0.95 : 0.05).setFlipY(side > 0))
    const all = scene.add.container(0, 0, [scene.add.image(0, 0, body).setScale(size * M / 192), ...wings])
    return { all, wings, shadow: scene.add.ellipse(0, 0, 0.75 * M, 0.4 * M, 0x1d4a3a, 0.3).setDepth(2) }
  }
  const fly = (who, at, time) => {
    who.all.setPosition(at.x * M, at.y * M).setRotation(at.angle)
    who.shadow.setPosition(at.x * M, (at.y + 0.42) * M)
    who.wings.forEach(w => w.setScale(0.42, 0.34 + 0.14 * Math.sin(time * 0.06)))
  }
  const happened = { // One entry for each piece of news from the rules.
    pick: n => { pollen.explode(8, n.x * M, n.y * M) },
    home: n => {
      pollen.explode(26, n.x * M, n.y * M)
      const text = scene.add.text(n.x * M, (n.y - 1.1) * M, '+' + n.n, { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '72px', fontStyle: 'bold', color: '#fff', stroke: INK, strokeThickness: 14 }).setOrigin(0.5).setDepth(9)
      scene.tweens.add({ targets: text, y: '-=110', alpha: { from: 1, to: 0, ease: 'Cubic.easeIn' }, duration: 1100, onComplete: () => text.destroy() })
      scene.tweens.add({ targets: scene.hive, scale: { from: scene.hive.scale * 1.12, to: 2.3 * M / 384 }, duration: 300 })
    },
    sting: () => { if (!still) scene.cameras.main.shake(220, 0.012) },
  }

  const game = new Phaser.Game({
    type: Phaser.AUTO, parent: host, width: 320, height: 320, backgroundColor: LAWN, banner: false,
    scale: { mode: Phaser.Scale.NONE }, audio: { noAudio: true }, input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    scene: {
      preload() { for (const [key, size] of Object.entries(PICTURES)) this.load.svg(key, `./art/${key}.svg`, { width: size, height: size }) },
      create() {
        scene = this
        this.add.tileSprite(W / 2 * M, H / 2 * M, 60 * M, 60 * M, 'grass')
        for (let x = -0.4; x < W + 0.6; x += 0.85) for (const y of [-0.5, H + 0.5]) this.add.image(x * M, y * M, 'bush').setScale(0.62).setAngle(x * 77).setDepth(7)
        for (let y = 0.4; y < H; y += 0.85) for (const x of [-0.5, W + 0.5]) this.add.image(x * M, y * M, 'bush').setScale(0.62).setAngle(y * 77).setDepth(7)
        this.hive = this.add.image(HIVE.x * M, HIVE.y * M, 'hive').setScale(2.3 * M / 384).setDepth(1)
        pollen = this.add.particles(0, 0, 'pollen', { speed: { min: 60, max: 210 }, lifespan: 600, scale: { start: 1, end: 0 }, emitting: false }).setDepth(8)
        this.events.on('update', time => {
          if (!now) return
          flowers ??= now.flowers.map((f, i) => ({
            leaves: this.add.image(f.x * M, f.y * M, 'leaves').setScale(0.42 * M / 96), size: 0,
            petals: this.add.image(f.x * M, f.y * M, 'petals').setTint(tint(PETALS[i % 4])).setAngle(i * 25), heart: this.add.circle(f.x * M, f.y * M, 0.17 * M, tint(POLLEN)).setStrokeStyle(4, tint(INK)),
          }))
          wasps ??= now.wasps.map(() => ({ ...insect('wasp', 0.95), ring: this.add.circle(0, 0, 0.62 * M).setStrokeStyle(7, tint(ANGRY)).setDepth(3) }))
          now.flowers.forEach((f, i) => {
            const it = flowers[i], want = f.open ? 1 : 0.25 + 0.3 * f.bud
            it.size += (want - it.size) * 0.18
            it.petals.setScale(it.size * 1.15 * M / 192); it.heart.setScale(f.open ? it.size : 0)
          })
          now.wasps.forEach((w, i) => {
            const it = wasps[i]
            fly(it, w, time + i * 300)
            it.all.setDepth(5).setVisible(w.here); it.shadow.setVisible(w.here)
            it.ring.setVisible(w.here && w.angry).setPosition(w.x * M, w.y * M).setScale(1 + 0.12 * Math.sin(time * 0.02))
          })
          fly(bee, now.bee, time)
          bee.all.setDepth(6).setAlpha(now.bee.stung && Math.floor(time / 90) % 2 ? 0.35 : 1)
          bee.load.setScale(now.bee.load ? 0.5 + now.bee.load * 0.16 : 0)
          if (now.bee.load && now.bee.moving && time - dust > 260 - now.bee.load * 35) { dust = time; pollen.emitParticleAt(now.bee.x * M, now.bee.y * M, 1) }
          for (const n of now.news) if (n.id > seen) { seen = n.id; happened[n.type]?.(n) }
        })
        bee = insect('bee', 1)
        bee.load = this.add.circle(-0.1 * M, 0, 0.17 * M, tint(POLLEN)).setStrokeStyle(4, tint(INK)); bee.all.add(bee.load)
        ready({
          draw(look) { if (!now) seen = look.news.at(-1)?.id ?? 0; now = look },
          resize(width, height, ratio) {
            game.scale.resize(Math.round(width * ratio), Math.round(height * ratio))
            this.zoom = Math.min(width / (W + 1.4), height / (H + 1.4)) * ratio / M
            scene.cameras.main.setZoom(this.zoom).centerOn(W / 2 * M, H / 2 * M)
          },
          show(on) { if (on) { now = undefined; game.loop.wake() } else game.loop.sleep() },
        })
      },
    },
  })
  // A round grain of pollen, drawn once.
  game.events.once('ready', () => { const grain = game.textures.createCanvas('pollen', 32, 32), pen = grain.context; pen.fillStyle = INK; pen.beginPath(); pen.arc(16, 16, 15, 0, 7); pen.fill(); pen.fillStyle = POLLEN; pen.beginPath(); pen.arc(16, 16, 11, 0, 7); pen.fill(); grain.refresh() })
})
