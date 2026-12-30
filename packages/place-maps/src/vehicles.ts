// @ts-nocheck
// Copied by tools/sdk/import-maps.mjs. Do not edit: change the original and copy it again.
// Vehicle models: height in tiles, paint roughness, height off the ground.
// Walk mode's eye (.72) is a person's, so a tile is about 2.3 m: a 1.5 m sedan is .65 tall.
const PROPS = {
  cart: [.6, .9], farmwagon: [.87, .85], wagonhorse: [1.1, .85], stagecoach: [1.17, .7], carriage: [.95, .6],
  conv50: [.62, .3], coupe50: [.65, .3], truck50: [.78, .45], compact60: [.65, .35], muscle60: [.6, .3], roadster60: [.6, .3],
  sedan: [.65, .4], hatch90: [.7, .4], minivan90: [.78, .4], van: [.9, .45],
  sedan00: [.65, .35], hatch00: [.65, .35], suv00: [.76, .35], pickup00: [.78, .4], coupe00: [.58, .3], semi: [1.55, .45],
  police: [.65, .35], ambulance: [1.1, .4], firetruck: [1.35, .4], humvee: [.85, .8], bradley: [1.25, .8], abrams: [1.05, .75],
  hover: [.6, .3, .14],
};
const VEHICLES = {
  medieval: ['cart', 'farmwagon'], castle: ['cart', 'farmwagon'], japan: ['cart'],
  west: ['wagonhorse', 'stagecoach', 'farmwagon'], victorian: ['carriage', 'stagecoach'],
  fifties: ['conv50', 'coupe50', 'truck50', 'compact60', 'muscle60', 'roadster60'],
  mainstreet: ['conv50', 'coupe50', 'truck50'],
  future: ['hover'],
};
// Modern and 1990s streets share one mix.
VEHICLES.modern = VEHICLES.nineties = ['sedan00', 'hatch00', 'suv00', 'pickup00', 'coupe00', 'van', 'sedan', 'hatch90', 'minivan90', 'sedan00', 'suv00', 'pickup00', 'semi'];
// An emergency vehicle now and then in traffic, station or not (about one in eight).
VEHICLES.modern.push('police', 'ambulance'); // the same list the 1990s use
VEHICLES.fifties.push('police'); // ponytail: modern-shaped, swap in period models when there are some
const SERVICE = { police: ['police'], fire: ['firetruck', 'firetruck', 'ambulance'] };
const MILITARY = ['humvee', 'humvee', 'bradley', 'abrams'];
VEHICLES.comic = ['muscle60', 'compact60', 'roadster60', 'coupe50', 'truck50', 'muscle60', 'compact60', 'police', 'ambulance'];
const MOTORED = /fifties|modern|nineties|comic|future/; // vehicles at every kerb, and war brings armour

// Length, height and width of each model. A model is drawn so that its height comes out as the first number in PROPS.
const SHAPE = {"abrams":[0.999,0.373,0.396],"ambulance":[0.999,0.491,0.455],"bradley":[1.01,0.57,0.545],"carriage":[1,0.483,0.329],"cart":[1,0.617,0.525],"compact60":[1.004,0.406,0.436],"conv50":[1.001,0.301,0.399],"coupe00":[0.999,0.319,0.437],"coupe50":[1.004,0.313,0.398],"farmwagon":[1.004,0.388,0.338],"firetruck":[1.008,0.477,0.398],"hatch00":[1.005,0.439,0.555],"hatch90":[1.002,0.547,0.559],"hover":[1,0.292,0.782],"humvee":[1.022,0.545,0.545],"minivan90":[1,0.392,0.418],"muscle60":[1.002,0.297,0.403],"pickup00":[1.003,0.369,0.426],"police":[1,0.369,0.461],"roadster60":[0.998,0.32,0.39],"sedan":[1,0.341,0.451],"sedan00":[1,0.366,0.48],"semi":[1.009,0.29,0.217],"stagecoach":[1.017,0.506,0.352],"suv00":[1.002,0.408,0.467],"truck50":[1.002,0.418,0.44],"van":[0.995,0.43,0.449],"wagonhorse":[1.008,0.492,0.341]}
export { PROPS, VEHICLES, SERVICE, MILITARY, MOTORED, SHAPE }
