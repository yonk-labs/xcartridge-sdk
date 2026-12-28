// The whole story as data. `quests.chain` joins steps in the order written. The SDK's quest module runs it, and
// `checkQuests` walks every route in the tests, so a dead end is found before a player finds it.
//
// Added for this game, on top of the module's own fields:
//   say, then   lines to show before a step is done, and after it (or after a choice)
//   past        what the journal says once the step is done
//   offer       what they say when they hand it out
//   by          who hands the quest out (quests without it start by themselves)
import { quests } from './sdk.js'

const beat = foe => ({ flag: 'beat:' + foe })
const have = (item, n) => ({ metric: 'have:' + item, gte: n })
const after = quest => ({ flag: 'quest:' + quest })

const STORY = [
  // ---- Line 1 ----
  { id: 'forge', kind: 'road', title: 'The Cold Forge', summary: 'Emberford has no fire. The hearth under the inn went out on the first night of frost.', auto: true, steps: quests.chain([
    { id: 'inn', at: 'village/hesk', title: 'Talk to Hesk at the inn', hint: 'She runs the inn, by the blue roof north of the road.', past: 'Hesk said the hearth in the cellars is out, and that Corin went to look and has not come back.',
      say: [['hesk', 'You are the new road warden. I wrote for one in spring. Sit down, you are letting the cold in. Well. More of it.'],
        ['hesk', 'The hearth is under us, in the root cellars. It heated this whole village for longer than the inn has had a roof. First night of frost, out it went.'],
        ['hesk', 'Corin took his shield and went down to look. That was three suppers ago. I have kept all three.'],
        ['hesk', 'Take the bread. And mind your head on the iron pear by the door, everybody hits it once.']],
      sets: ['met-hesk'], reward: { items: { bread: 2, red: 1 }, xp: 5 } },
    { id: 'hounds', at: 'cellars/hounds', title: 'Get past the ash hounds', hint: 'The stairs down are east of the inn.', when: beat('cellars/hounds'), past: 'Two ash hounds held the passage. They come where a fire has died.' },
    { id: 'knock', at: 'cellars/closet', title: 'Find out who is knocking', hint: 'East side of the cellars, past the first hall.', past: 'Corin is behind the store room door. The latch is broken and the rats have the key.',
      say: [['', 'Three slow knocks. Then a voice that is trying to sound rested.'],
        ['corin', 'If you are a rat, you have learned manners. If you are not, the latch broke off on my side.'],
        ['corin', 'There is a key on a hook. There was a key on a hook. I watched a rat take it under the door, and it looked at me while it did.'],
        ['corin', 'No hurry. I have most of a cheese.']], reward: { xp: 5 } },
    { id: 'key', at: 'cellars/keychest', title: 'Get the key back from the rats', hint: 'They nest in the south west room.', when: { flag: 'open:cellars/keychest' }, gives: { key: 1 }, past: 'The rats had put the key in a chest, with a spoon and a button. They had a system.' },
    { id: 'free', at: 'cellars/closet', title: 'Let Corin out', takes: { key: 1 }, past: 'Corin is free. His knee will not carry him until it is warm. A thing made of tallow is sitting on the hearth.',
      say: [['corin', 'You are not Aldous. No. You would not be, would you. Corin. I kept the gate when there was somebody to keep it for.'],
        ['corin', 'The hearth is south of here. Something is sitting on it. Four hundred years of candle ends, and it has stood up.'],
        ['corin', 'It lifts its arm before it hits. When you see that, get your guard up. My knee stays here until there is a fire to warm it at. I come with you after.']],
      sets: ['corin-free'], reward: { xp: 15, items: { bandage: 1, tallow: 3 } } },
    { id: 'golem', at: 'cellars/golem', title: 'Beat the Tallow Golem', hint: 'Watch what it is about to do. Maren in the village can beat a better weapon out of cold ore first.', when: beat('cellars/golem'), past: 'The Tallow Golem ran away down the drains, in the slowest sense.' },
    { id: 'light', at: 'cellars/hearth', title: 'Light the cellar hearth', past: 'The cellar hearth burns. The heat melted the tallow that had sealed the lower stair.',
      say: [['', 'You open your lantern and tip the flame onto the stones. It thinks about it.'], ['', 'Then the whole floor breathes in. Pipes tick. Far above, somebody drops a pan and laughs.']],
      then: [['corin', 'There. That is the first time my knee has bent since the frost.'], ['corin', 'The tallow is running off the walls. Look, that was the lower stair. I had forgotten there was a lower stair.'], ['corin', 'Go up and see their faces first. Maren will have her forge lit before you reach the top. Then we go down. I am with you.']],
      reward: { xp: 40, coin: 20, items: { ore: 2 } } },
  ]) },

  // ---- Line 2 ----
  { id: 'bell', kind: 'road', title: 'The Drowned Bell', summary: 'Below the cellars the old waterworks are flooded. The next hearth is somewhere behind the water.', auto: true, needs: after('forge'), steps: quests.chain([
    { id: 'grette', at: 'cellars/grette', title: 'Ask Grette what is down there', hint: 'She has made a camp in the cellars, where the wall melted open.', past: 'Grette the miner camps in the cellars now. She has heard something hum under the water.',
      say: [['grette', 'You lit it! I had ten coins on you being eaten. Best ten I ever lost.'],
        ['grette', 'I have pitched my tent, I have found a seam. Dig there all you like, I get bored of being rich.'],
        ['grette', 'Now. The lower stair. The Flooded Works. Nine years under water, and the hearth on the far side of it. Put your ear to the floor. Hear that? Things that drown do not hum. That one hums.']],
      reward: { xp: 10, items: { bandage: 1 } } },
    { id: 'look', at: 'works/bell', title: 'Find what is humming', hint: 'Down the lower stair, then east along the walkway.', past: 'A bronze bell stands in the works, up to its shoulders in water. Its clapper is gone. The writing says to ring it to open the sluice.',
      say: [['', 'A bell as tall as a cart, up to its shoulders in black water. The current makes it hum.'], ['', 'There are letters around the rim: RING ONCE FOR THE SLUICE. RING TWICE AND YOU MAY EXPLAIN IT TO THE KEEPER.'],
        ['corin', 'No clapper. Somebody took it. It would be iron, about so long. Shaped like a pear.'], ['', 'You have hit your head on something like that.']], reward: { xp: 15 } },
    { id: 'clapper', at: 'village/hesk', title: 'Ask Hesk for the iron pear', hint: 'It hangs by the door of the inn.', gives: { clapper: 1 }, past: 'The iron pear by Hesk\'s door was the clapper. Aldous gave it to her.',
      say: [['hesk', 'The pear? It is a door knocker. Aldous gave it to me. He said it was to keep it out of the wrong hands, and I thought he was being charming.'],
        ['hesk', 'He was the warden before you. Fourteen years at my table. He went down the Road one night with a full lantern, and that is eleven winters now.'],
        ['hesk', 'Out of a bell. That man. Take it, then. I want it back. Not for the door. I just want it back.']], reward: { xp: 15, items: { bread: 2 } } },
    { id: 'ring', at: 'works/bell', title: 'Hang the clapper and ring the bell', takes: { clapper: 1 }, sets: ['bell-rung'], past: 'The bell rang once. The sluice opened, and the water in the middle of the works went down.',
      say: [['', 'The clapper goes home on its hook as if it had only been away for lunch. You lean on it.'], ['', 'One note. It goes out over the water, finds the far wall, and comes back with friends.']],
      then: [['', 'Something heavy turns under the floor. The black water drops, and drops, and there is a walkway where it was.'], ['', 'From across the works, a voice: "Hey! Bell people! Over here! I have been on this rock since TUESDAY!"']], reward: { xp: 25 } },
    { id: 'sedge', at: 'works/sedge', title: 'Find whoever is shouting', hint: 'East, over the walkway that came up.', past: 'Sedge came down for marsh herbs and the water rose behind her. She knows what lives by the hearth.',
      say: [['sedge', 'Sedge. I pick things. I came for brookmint, the water came up, and then I had a rock and a lot of brookmint.'],
        ['sedge', 'That is a guard on your sleeve. Bitter? Good, chew it. Your friend with the knee too. Two leaves, not three.'],
        ['corin', 'What does three do?'], ['sedge', 'Two leaves.'],
        ['sedge', 'The hearth is south of the bell. There is an eel around it with a bell for a collar. When that bell swings it hits everybody, so do not all be nearly dead at the time. I am staying on my rock until you have dealt with it.']], reward: { xp: 15, items: { red: 2, blue: 1, herb: 3 } } },
    { id: 'eel', at: 'works/eel', title: 'Beat the Bell Eel', hint: 'It hates frost. Maren can put frost in a weapon now.', when: beat('works/eel'), past: 'The Bell Eel went back into the deep pipes and took its collar along.' },
    { id: 'light', at: 'works/hearth', title: 'Light the hearth of the works', past: 'The second hearth burns. The cistern in the cellars ran dry, and a way opened down to the Glass Deep.',
      say: [['', 'Wet stones, a wet hearth, and one dry flame. You shield it with your body until it stops shaking.']],
      then: [['sedge', 'It is warm. My socks are going to be dry. You have no idea.'], ['sedge', 'I am coming with you. You two get hurt like it is a hobby. I will put my cauldron up in the village first, there is good soil behind the cottage.'],
        ['corin', 'Listen. The cistern over the cellars is draining. There was a whole wing behind that water, when I was young.'], ['', 'Under your feet, very far down, something turns over. The dust jumps once, and lies still.']],
      reward: { xp: 70, coin: 40, items: { ore: 3, glass: 1 } } },
  ]) },

  // ---- Line 3 ----
  { id: 'warden', kind: 'road', title: 'The First Warden', summary: 'Somebody shut the Road below the works from the inside, and did it carefully.', auto: true, needs: after('bell'), steps: [
    { id: 'gate', at: 'deep/gate', title: 'Find the black gate in the Glass Deep', hint: 'The stair is in the hearth hall of the works. Follow the cavern east.', next: ['orchard', 'closet', 'island'], past: 'A gate of black glass, shut with three seals. The writing is Aldous\'s hand.',
      say: [['', 'A gate of black glass. Somebody has cut words into it, small and straight, like a man filling in a ledger.'],
        ['', '"Three stones keep this shut. I have put them where I was happy, so that I would not go and look. Beside the cottage, with the cabbages. In the store room, with Corin and the cards. On the rock where the child learned to swim. A."'],
        ['corin', 'He cheated, you know. At cards. He did it so that I would win.'], ['sedge', 'I am the child. That is my rock.']], reward: { xp: 30 } },
    { id: 'orchard', at: 'village/seal', title: 'Break the seal beside the cottage', hint: 'Hesk may remember how he used to come in.', next: ['camp'], past: 'You knocked twice, and the first stone let go.',
      say: [['', 'A standing stone among the cabbages, with a sun cut into it. It was not here yesterday, or nobody looked.'], ['', 'Under the sun is a small carved door. It has no handle.']],
      choices: [
        { id: 'lantern', label: 'Hold your lantern to it', retry: true, reply: 'The stone gets warm. It has been warm before. The little door stays shut. A door like that wants something people do at doors.' },
        { id: 'name', label: 'Say his name', retry: true, reply: '"Aldous." Nothing. He never did answer to it, says Hesk from the fence. Lived in my house for fourteen years, and still knocked. Twice. Every time.' },
        { id: 'knock', label: 'Knock twice', reply: 'Knock, knock. The sun goes out like a lamp in a room where somebody has gone to bed.' }], reward: { xp: 45 } },
    { id: 'closet', at: 'cellars/seal', title: 'Break the seal in the store room', hint: 'A stone warden stands in the door Corin once knocked on.', next: ['camp'], past: 'The second stone stood where Corin and Aldous used to play cards.',
      say: [['', 'The stone stands on a card table. Two hands are still dealt, under eleven years of dust.'], ['corin', 'He left me the good hand. Of course he did.'], ['', 'Corin lays his cards down. The sun on the stone goes out.']], reward: { xp: 45 } },
    { id: 'island', at: 'works/seal', title: 'Break the seal on Sedge\'s rock', hint: 'Across the works, where you found her.', next: ['camp'], past: 'The third stone stood on the rock where Aldous taught Sedge to swim.',
      say: [['sedge', 'I sat here for four days and it was not here. He put it up behind me. He has been HERE.'], ['sedge', 'He held me up by the back of my shirt, and he said, I have got you, I have got you. He had let go ages before.'], ['', 'She puts her hand flat on the stone, and it goes dark.']], reward: { xp: 45 } },
    { id: 'camp', at: 'deep/aldous', title: 'Go through the gate and find Aldous', hint: 'Three seals are broken. The gate in the deep is open.', after: ['orchard', 'closet', 'island'], next: ['duel'], past: 'Aldous put the hearths out himself. Their heat runs down the Road and feeds the Sleeper, a drake under the mountain.',
      say: [['aldous', 'You are the one who has been lighting them. Two hearths in one autumn. I took eleven years to put them out.'],
        ['aldous', 'There is a drake under this mountain. We call it the Sleeper, as if that were its name and not a hope. The hearths warm the Road, the Road runs down, and the heat pools under it like water under a door.'],
        ['aldous', 'When it is warm enough it will wake. So I made it cold. One hearth, wait a year. One hearth, wait a year. I wrote it all down.']],
      choices: [
        { id: 'hear', label: '"They are freezing up there. Why did you never tell them?"', sets: ['heard-him'], then: [['aldous', 'Because Hesk would have come down here after me. With soup.'], ['aldous', 'I wrote to her. I wrote most weeks. I did not send them, because a letter would have had to say where I was.'], ['corin', 'You could have told me, you old fool. I had a shield and nothing to do.'], ['aldous', '...Yes. I have had time to think about that one.'], ['aldous', 'It changes nothing. One more fire and it wakes. I cannot let you go by.']], reward: { xp: 20 } },
        { id: 'enough', label: '"Step aside. I will deal with the drake."', sets: ['cut-short'], then: [['aldous', 'I said that too, at your age. In nearly that voice.'], ['aldous', 'Then I went down and looked at it. No. You will turn around, or you will go through me.']], reward: { coin: 10 } }] },
    { id: 'duel', at: 'deep/duel', title: 'Beat Aldous', hint: 'The Long Night hits everybody. Fire and heavy blows get through his coat.', when: beat('deep/duel'), next: ['yield'], past: 'He fought like a man holding a door. In the end he sat down.' },
    { id: 'yield', at: 'deep/aldous', title: 'Decide what happens to Aldous', end: 'done', past: 'Aldous gave you the last ember, and the way down.',
      say: [['aldous', 'That is enough. My hands are cold. They have been cold for so long that I took it for a plan.'], ['aldous', 'Here. The last ember of the first hearth. I could never put this one out. I told myself it was for study.'],
        ['aldous', 'It is waking whatever I do, now. So somebody has to go down, and it had better be somebody who does not go alone.']],
      choices: [
        { id: 'home', label: '"Go home. She has kept your supper."', sets: ['aldous-home'], then: [['aldous', 'After eleven years?'], ['corin', 'She keeps everybody\'s supper. You have no idea of the state of that larder.'], ['aldous', 'Then I shall knock. Twice.'], ['', 'He leaves his lantern by the tent, takes three steps, and comes back for it.']] },
        { id: 'watch', label: '"Stay here and keep the stair. You know it best."', sets: ['aldous-below'], then: [['aldous', 'Yes. Good. A post. I am all right with a post.'], ['aldous', 'I will keep a kettle on for you, and a cot. Come back up when you are hurt. That is an order, if I still give them.'], ['', 'He moves his chair so that it faces the stair. Then, after a moment, so that there is room for a second one.']] }],
      reward: { xp: 60, items: { ember: 3, red: 2 } } },
  ] },

  // ---- Finale ----
  { id: 'ember', kind: 'road', title: 'The Last Ember', summary: 'The Sleeper is waking. You carry the only thing it wants.', auto: true, needs: after('warden'), steps: [
    { id: 'choose', at: 'heart/sleeper', title: 'Find the Sleeper in the Heart', hint: 'The stair is behind Aldous\'s tent.', past: 'You stood in front of the Sleeper with the last ember in your lantern.',
      say: [['', 'It lies around the pit like a hill that somebody has forgotten to put grass on. One eye is open. Not all the way.'], ['', 'The ember in your lantern leans toward it.'],
        ['corin', 'Two ways to do this, as I see it. Send that ember up the Road, and every hearth in the village burns for good. It will not like that. We would have to put it down.'],
        ['sedge', 'Or we keep the fire low. Bank it. A little heat, always the same, so it dozes and never wakes. But it is dreaming already, and what it dreams walks around. We would have to stand here until it settles.'], ['', 'There is no wrong answer here. You will not get to try the other one.']],
      choices: [
        { id: 'feed', label: 'Send the ember up the Road, and fight the Sleeper', sets: ['chose-feed'], next: ['drake'], then: [['', 'You open the lantern. The ember goes up the shaft like a bird that has seen the window.'], ['', 'The Sleeper stands up. It takes some time. There is a lot of it.']] },
        { id: 'bank', label: 'Bank the fire low, and hold until it sleeps', sets: ['chose-bank'], next: ['wave1'], then: [['', 'You rake ash over the ember until it is a red line, and then half of that.'], ['', 'The great eye drifts. Around the pit, its dreams get up and look for whoever did this.']] }] },
    { id: 'drake', at: 'heart/drake', title: 'Fight the Sleeper', hint: 'Frost and arrows. When it breathes, have a ward up.', when: beat('heart/drake'), end: 'fed', past: 'The Sleeper lay down for the last time. It looked, if anything, relieved.', reward: { xp: 100 } },
    { id: 'wave1', at: 'heart/wave1', title: 'Hold the first dream', when: beat('heart/wave1'), next: ['wave2'], past: 'It dreamed of hounds and moths. You held.' },
    { id: 'wave2', at: 'heart/wave2', title: 'Hold the second dream', when: beat('heart/wave2'), next: ['wave3'], past: 'It dreamed of water. You held.' },
    { id: 'wave3', at: 'heart/wave3', title: 'Hold the last dream', when: beat('heart/wave3'), end: 'banked', past: 'It dreamed of the first wardens, standing in a row. When they fell, it sighed, and slept.', reward: { xp: 100 } },
  ] },

  // ---- Side jobs ----
  // Two leads in any order that join again.
  { id: 'rats', kind: 'job', by: 'village/hesk', title: 'What the rats took', summary: 'Hesk is missing a ring and her good ladle.', needs: { flag: 'met-hesk' }, offer: [['hesk', 'Since you are going down there. The rats have had my ring, and they have had my good ladle, and I know which one I would rather have back. Do not ask which.']], start: ['ring', 'ladle'], steps: [
    { id: 'ring', at: 'cellars/nest1', title: 'Search the nest by the first hall', next: ['back'], gives: { ring: 1 }, past: 'The ring was in a nest made of a whole cookbook.', say: [['', 'A nest of torn paper. "Take six onions" is still readable. In the middle, on a cushion of its own, sits a ring.']], reward: { xp: 8, items: { tallow: 1 } } },
    { id: 'ladle', at: 'cellars/nest2', title: 'Search the nest in the rat room', next: ['back'], gives: { ladle: 1 }, past: 'The ladle was in use. They slept in it.', say: [['', 'Four very small rats are asleep in a ladle. You lift them out one by one. The fourth one bites you, without waking up.']], reward: { xp: 8, items: { hide: 1 } } },
    { id: 'back', at: 'village/hesk', title: 'Bring both back to Hesk', after: ['ring', 'ladle'], takes: { ring: 1, ladle: 1 }, sets: ['recipe:amulet'], end: 'done', past: 'Hesk put the ladle on its hook and the ring in her apron, and taught you to make a hearth amulet.',
      say: [['hesk', 'My ladle! Oh, look at it, they have polished it.'], ['hesk', 'And that. Yes. He was going to ask me something with that. Then he went for a walk down the Road with a lantern.'], ['hesk', 'Come here, I will show you how my mother made an amulet. It only looks like cooking.']], reward: { xp: 30, coin: 15, items: { ring: 1 } } },
  ] },
  // The world decides this one: beat the nest in time, or do not.
  { id: 'wager', kind: 'job', by: 'cellars/grette', title: 'Grette\'s wager', summary: 'Clear the crab nest in the works before you have rested twice.', needs: { flag: 'did:bell:grette' }, offer: [['grette', 'Bet you cannot clear the crab nest in the works before you have slept twice. South west corner, three of them, big as stoves.'], ['grette', 'You win, you get my lucky gloves, or the way to make them. I win, you buy me a drink. Resting anywhere counts as sleeping. I will know.']], steps: [
    { id: 'nest', at: 'works/nest', title: 'Clear the crab nest before your second rest', hint: 'South west corner of the works.', choices: [
      { id: 'won', label: 'Cleared in time', when: { all: [beat('works/nest'), { metric: 'nights:wager', lte: 1 }] }, next: ['collect'] },
      { id: 'late', label: 'Too late', when: { metric: 'nights:wager', gte: 2 }, next: ['pay'] }], past: 'The nest in the works.' },
    { id: 'collect', at: 'cellars/grette', title: 'Collect your winnings', sets: ['recipe:gloves'], end: 'won', past: 'Grette lost, and was delighted. You know how to make lucky gloves now.', say: [['grette', 'All three? In time? HA! Corin, you owe me. I bet him I would lose.'], ['grette', 'Here is how the gloves go. The trick is the thumb. Everybody gets the thumb wrong.']], reward: { xp: 60, items: { hide: 3, glass: 1 } } },
    { id: 'pay', at: 'cellars/grette', title: 'Buy Grette a drink', end: 'lost', past: 'You slept twice. Grette had her drink, and showed you a corner of the seam for losing well.', say: [['grette', 'Twice! I heard you snore from here. One cider, warm. And sit down with me while I have it, that is part of the bet.']], reward: { xp: 20, coin: -8, items: { ore: 4 } } },
  ] },
  // Gather, make, and give away.
  { id: 'lantern', kind: 'job', by: 'village/pim', title: 'Pim\'s lantern', summary: 'Pim wants to walk the Road. His mother says not without a light.', needs: after('forge'), offer: [['pim', 'I have counted the lamps. There are four on the road and none after the gate. That is where all the good things are.'], ['pim', 'Mother says I can go as far as my light goes. So I need a lantern. A proper one. Are you allowed to make one? You look allowed.']], steps: quests.chain([
    { id: 'make', at: 'village/maren', title: 'Make a lantern at the forge', hint: 'One glass and two tallow. A purple crystal grows in the works.', sets: ['pim-asked'], when: have('lantern', 1), past: 'Maren held the frame while you set the glass.' },
    { id: 'give', at: 'village/pim', title: 'Give Pim his lantern', needs: have('lantern', 1), past: 'Pim has a lantern now, and stands under a lamp that was not there before.', sets: ['pim-lit'], end: 'done', say: [['pim', 'It is heavier than I thought. That means it is good.'], ['pim', 'I will put a lamp by the south gate, so people can see where the dark starts. Then I will move it. A bit more every day.'], ['pim', 'You can have my stone. It is a frost one. I licked it once and it stuck.']], reward: { xp: 50, take: { lantern: 1 }, items: { 'stone-frost': 1 } } },
  ]) },
  // A choice that a later step, two places and the ending all remember.
  { id: 'thief', kind: 'job', by: 'village/maren', title: 'The honest thief', summary: 'Somebody took the winter money out of Maren\'s till and left a receipt.', needs: after('bell'), offer: [['maren', 'Winter money is gone. Sixty coins. For coal, before there was a fire.'], ['maren', 'He left a receipt. Look. "Taken, sixty, by me, sorry. D." I have been robbed by an idiot. Mud on the floor, and it is cistern mud.']], steps: [
    { id: 'find', at: 'cellars/dov', title: 'Look for the thief in the dry cistern', hint: 'East side of the cellars, where the water was.', past: 'Dov had the money in the dry cistern, and had not spent any of it.',
      say: [['dov', 'Don\'t, all right, don\'t. It is all here. Count it. I counted it. Sixty.'], ['dov', 'I was going to get out before the snow. Buy a cart seat. Then the fire came back on, and now I am, I am a thief in a warm village, which is much worse.'], ['dov', 'If you take me up there she will use the tongs.']],
      choices: [
        { id: 'hand', label: 'Take him to Maren', sets: ['dov-caught'], next: ['sentence'], then: [['dov', 'Yes. No. Yes. Right. Can we walk slowly?'], ['', 'He carries the bag himself. He holds it out in front of him, like something that might go off.']] },
        { id: 'free', label: 'Take the money and let him go', sets: ['dov-free'], next: ['owed'], then: [['dov', 'Just like that? People don\'t... Right. I owe you one. I will write it down.'], ['', 'He does write it down. He gives you the receipt.']] }], reward: { xp: 25 } },
    { id: 'sentence', at: 'village/maren', title: 'Hear what Maren decides', next: ['caught'], past: 'Maren gave Dov a broom.', say: [['maren', 'Sixty. It is all there. Hm.'], ['maren', 'He sweeps. Until spring. He sleeps by the forge, because I am not a monster. Then we are even.'], ['maren', 'You did that right. Take this shield apart if you like. That is how you learn one.']], reward: { xp: 30, coin: 20, items: { shield: 1 } } },
    { id: 'caught', at: 'village/dov', title: 'Look in on Dov at the forge', end: 'handed', past: 'Dov sweeps the forge. He has started to hum.', say: [['dov', 'She lets me hold the tongs. Not near the, not near anything hot. But I hold them.'], ['dov', 'I was so angry with you for about a week. Here. I found it in the ash. I asked her first! I asked if I could give it to you.']], reward: { xp: 30, items: { 'stone-venom': 1 } } },
    { id: 'owed', at: 'village/maren', title: 'Bring Maren her money', next: ['repaid'], past: 'You brought the money back and said nothing about Dov. Maren noticed.', say: [['maren', 'Sixty. And him?'], ['maren', 'You are not saying. Fine. I did not ask, then.']], reward: { xp: 30, coin: 20 } },
    { id: 'repaid', at: 'deep/dov', title: 'Find Dov again, further down the Road', hint: 'He went down, not out. Look in the Glass Deep.', end: 'freed', past: 'Dov runs a stall in the Glass Deep. All of it is paid for. He has receipts.', say: [['dov', 'You! Good. Sit. I have a shop. Everything in it is bought, look, receipts, receipts.'], ['dov', 'It turns out that nobody else will come down here to sell things. It is the first honest work I ever found that I had to run away from a village to do.'], ['dov', 'That one is yours. That is what I owed. Now cross it off, you have to cross it off.']], reward: { xp: 30, items: { 'stone-light': 1, red: 1 } } },
  ] },
  // Wrong answers that teach. Each one gives a detail from the letter.
  { id: 'letters', kind: 'job', by: 'works/boat', title: 'Letters down the Road', summary: 'Aldous\'s boat is tied up in the works, full of letters he never sent.', needs: after('warden'), offer: [['', 'A rowing boat, tied with a very good knot. It is full of letters. None has a name on it, and all of them are sealed but one.']], steps: quests.chain([
    { id: 'read', at: 'works/boat', title: 'Work out who the letters are for', past: 'The letters were for Hesk.', say: [['', '"Today I heard the bell hum and thought of the door. I have your mother\'s word for it that I hit my head on that pear more than any man living. I hope you still salt the soup twice. I hope there is somebody there to complain."']],
      choices: [
        { id: 'maren', label: 'They are for Maren', retry: true, reply: 'You read it again. Maren does not make soup. Maren makes soup spoons.' },
        { id: 'corin', label: 'They are for Corin', retry: true, reply: 'You read it again. "Your mother\'s word for it." Corin\'s mother lived in another valley. And the pear hung by one door only.' },
        { id: 'hesk', label: 'They are for Hesk', reply: 'The pear by the door, and soup salted twice. There is only one kitchen like that. You tie the letters up with your bootlace.' }], gives: { letters: 1 }, reward: { xp: 40 } },
    { id: 'bring', at: 'village/hesk', title: 'Take the letters to Hesk', takes: { letters: 1 }, sets: ['letters-read', 'recipe:ring'], end: 'done', past: 'Hesk is reading one letter an evening. There are enough for the winter.',
      say: [['hesk', 'All of these? All of these.'], ['hesk', 'He could have sent ONE.'], ['', 'She reads the top one standing up. Then she sits down and reads it again.'], ['hesk', 'There is a drawing here of my ring. With measurements. He was going to have it made better. You take the drawing, you have the forge for it. I have the ring.']], reward: { xp: 60, coin: 30, items: { glass: 2, ember: 2 } } },
  ]) },
]
// Every finished step sets `did:<quest>:<step>`, so a place can change in the middle of a quest.
export const QUESTS = STORY.map(q => ({ ...q, steps: q.steps.map(s => ({ ...s, sets: [...s.sets ?? [], `did:${q.id}:${s.id}`] })) }))
export const questOf = id => QUESTS.find(q => q.id === id)
export const stepOf = (quest, step) => questOf(quest).steps.find(s => s.id === step)
// The three story lines and the finale, in order.
export const ROAD = QUESTS.filter(q => q.kind === 'road').map(q => q.id)

export const PEOPLE = {
  hesk: { name: 'Hesk', art: ['folk', 0] }, maren: { name: 'Maren', art: ['folk', 1] }, pim: { name: 'Pim', art: ['folk', 2] }, grette: { name: 'Grette', art: ['folk', 3] },
  dov: { name: 'Dov', art: ['folk', 4] }, aldous: { name: 'Aldous', art: ['folk', 5] }, corin: { name: 'Corin', art: ['cast', 4] }, sedge: { name: 'Sedge', art: ['cast', 5] },
}
// What people say when they have no part in a step right now. The first line whose rule is true is used.
const done = quest => ({ flag: 'quest:' + quest })
export const BARKS = {
  hesk: [[{ flag: 'quest:ember:fed' }, 'Every hearth in the village, warden. I have had to open a window. A WINDOW.'], [{ flag: 'quest:ember:banked' }, 'Warm enough for one blanket. I like a blanket. Sit, there is soup.'],
    [{ flag: 'aldous-home' }, 'He knocked. Twice. I made him do it again so I could hear it.'], [done('bell'), 'The floor shook last night. Only the once. The cups did not like it.'], [{ flag: 'started:warden' }, 'He always knocked, you know. Twice. In his own house.'], [done('forge'), 'You hear that? Pipes. I had forgotten they tick.'], [null, 'Soup is cold, bed is cold, I am cold. Off you go.']],
  maren: [[{ flag: 'quest:ember' }, 'You are still alive. Good steel, then.'], [done('bell'), 'Deepsteel. Bring me ember and I can work it. Been wanting to since I was twelve.'], [done('forge'), 'Forge is hot. Ask me for something hard.'], [null, 'No fire. I can beat things cold. Ugly, but it holds.']],
  pim: [[{ flag: 'pim-lit' }, 'It is moved four steps already. Four and a half.'], [done('forge'), 'All four lamps are lit. I checked them. Then I checked them again from the other side.'], [null, 'There are four lamps on this road. None of them work. I am keeping a list.']],
  grette: [[done('bell'), 'The cistern is dry! I had money on spring. There is something in there with teeth, mind. I have money on that too.'], [null, 'Dig, rest, warm your hands. Bet you two coins you hit your thumb.']],
  dov: [[{ flag: 'dov-free' }, 'Fair prices. I looked up what fair is.'], [{ flag: 'dov-caught' }, 'I am sweeping. This is me sweeping. Tell her you saw.'], [null, 'I am not here. You did not see, right, fine, you did see.']],
  aldous: [[{ flag: 'quest:ember' }, 'It is quiet. I keep listening for it, and it is quiet. I shall have to take up a hobby.'], [{ flag: 'aldous-home' }, 'She has put me by the stove. I am told that I may leave the stove in spring.'], [{ flag: 'aldous-below' }, 'Kettle is on. The cot is yours. Sit down before you fall down.'], [null, 'Turn around, please.']],
}

// The ending names what you did. Every line whose rule is true is shown, in this order.
export const EPILOGUE = [
  [{ flag: 'quest:ember:fed' }, 'The ember went up the Road and into every hearth in Emberford, and none of them has gone out since. Under the mountain it is quiet. People come up from the valley to be warm, and Hesk charges them for it.'],
  [{ flag: 'quest:ember:banked' }, 'The fire under the mountain is kept low, and the Sleeper sleeps. The village is warm enough, with a coat on. Every evening somebody goes down with one shovel of ash, and they take turns, and nobody has to do it alone.'],
  [{ flag: 'aldous-home' }, 'Aldous sits by the stove at the inn. He has complained about the soup once. He was heard to say that it was salted twice, and that this was correct.'],
  [{ flag: 'aldous-below' }, 'Aldous keeps the lower stair, with a kettle and two chairs. On most evenings the second chair is in use.'],
  [{ flag: 'heard-him' }, 'Corin asked him about the eleven years, and got an answer. It took most of a night and a pack of cards.'],
  [{ all: [{ flag: 'letters-read' }, { flag: 'aldous-home' }] }, 'Hesk reads one letter an evening. She has started to write back, although he is mostly in the next room.'],
  [{ all: [{ flag: 'letters-read' }, { flag: 'aldous-below' }] }, 'Hesk reads one letter an evening. She has started to write back. Somebody carries it down with the soup.'],
  [{ flag: 'dov-caught' }, 'Dov swept until spring, and then went on sweeping. Maren says he is not allowed near the anvil. He has his own tongs.'],
  [{ flag: 'dov-free' }, 'Dov\'s stall in the Glass Deep turned a profit. He sent the village a receipt.'],
  [{ flag: 'pim-lit' }, 'Pim\'s lamp is a hundred and six steps past the gate, and moving.'],
  [{ flag: 'quest:rats' }, 'The ladle hangs over the stove. The ring does not hang anywhere. She wears it.'],
  [{ flag: 'quest:wager:won' }, 'Grette tells everyone that she lost a bet to you. The crabs get bigger every time.'],
  [{ flag: 'quest:wager:lost' }, 'Grette still tells people how loudly you snore.'],
  [null, 'Corin keeps the gate again. Sedge has planted three rows of something that she says is for tea. Two leaves, not three.'],
]
