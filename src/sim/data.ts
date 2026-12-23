// Every number and name in the game. The rules that use them live in sim.ts, tricks.ts and omens.ts.
export type Faction = 'GC' | 'CC' | 'BG' | 'YS';
export const FACTIONS: Record<Faction, { name: string; color: string; tag: string; /** For the menu: how hard it is to learn. */ ease: string; blurb: string; build: string }> = {
  GC: { name: 'Great Cthulhu', color: '#1fd68c', tag: 'The tide comes in', ease: 'Easy to learn', blurb: 'Strikes with the tide. Every two minutes the water rises: Gates pay double, and a hidden army surfaces all at once.', build: 'The Heart prepares a building, then you place it finished on your corruption, on land or water.' },
  CC: { name: 'Crawling Chaos', color: '#4a6bff', tag: 'You never saw them arrive', ease: 'For experienced players', blurb: 'Hidden cells feed on enemy Gates. Pilgrims carry buildings anywhere, and flyers strike where nobody is looking. Never where you left it.', build: 'A pilgrim leaves the Heart, walks to any place you have explored and unfolds the building there. Kill the pilgrim and it is lost. Costs a fifth more. Stays hidden.' },
  BG: { name: 'Black Goat', color: '#ff3a26', tag: 'Leave it alone and it wins', ease: 'Best for a first game', blurb: 'Everything ripens with age. Gates pay more, Dens advance for free, and one order hatches a monster at every Den. Stronger with every minute it lives.', build: 'Plant as many seeds as you can afford on your corruption, all at once. They grow slowly and spread corruption.' },
  YS: { name: 'Yellow Sign', color: '#ffb21a', tag: 'Every death is applause', ease: 'Takes a game or two', blurb: 'Every death it watches pays Power, whoever did the killing. Corpses rise for free, so its army comes back instead of healing. The bloodier the map, the richer it gets.', build: 'Place a building, then Acolytes chant it up. More voices are faster. Any finished building can get up and walk.' },
};
export const FACTION_IDS = Object.keys(FACTIONS) as Faction[];

export type UnitType =
  | 'Acolyte' | 'HighPriest' | 'DeepOne' | 'Shoggoth' | 'Starspawn' | 'Cthulhu'
  | 'Nightgaunt' | 'FlyingPolyp' | 'HuntingHorror' | 'Nyarlathotep'
  | 'Ghoul' | 'Fungi' | 'DarkYoung' | 'ShubNiggurath'
  | 'Undead' | 'Byakhee' | 'KingInYellow' | 'Hastur' | 'Cell' | 'Pilgrim'
  | 'Dagon' | 'Haunter' | 'GnophKeh' | 'Dweller';
export type BuildKind = 'heart' | 'shrine' | 'den' | 'pit' | 'reliquary' | 'signature' | 'altar' | 'ward' | 'eye';

export interface UnitDef {
  name: string; from: BuildKind; cost: number; sup: number; hp: number; dps: number; range: number;
  /** Seconds between blows, and from the start of a blow to its landing. */ period: number; wind: number;
  splash?: number; speed: number; r: number; sight: number; fly?: boolean; swim?: boolean; air?: boolean; small?: boolean; god?: boolean; /** A Great Old servant: one at a time, and small creatures fear it. */ giant?: boolean; worker?: boolean; /** Neither fights nor guards. */ meek?: boolean;
  /** Metres tall on screen. */ tall: number; time: number; about: string;
}
const U = (name: string, from: BuildKind, cost: number, sup: number, hp: number, dps: number, speed: number, r: number, tall: number, time: number, o: Partial<UnitDef>, about: string): UnitDef =>
  ({ name, from, cost, sup, hp, dps, speed, r, tall, time, range: .9, period: 1.5, wind: .6, sight: 15, about, ...o });
export const UNITS: Record<UnitType, UnitDef> = {
  Acolyte: U('Acolyte', 'shrine', 25, 1, 60, 4, 3.5, .5, 2, 3, { small: true, worker: true, sight: 11 }, 'Chants at Gates for Power, claims Gates and wakes your god. Protect them.'),
  HighPriest: U('High Priest', 'shrine', 100, 3, 140, 15, 3.2, .55, 2.5, 6, { range: 9, air: true, small: true, period: 1.8 }, 'Fragile support caster. Hits flyers.'),
  DeepOne: U('Deep One', 'den', 50, 2, 190, 16, 4.5, .6, 2.6, 3, { swim: true, small: true, period: 1.3, wind: .5 }, 'Quick fighter, faster still in water.'),
  Shoggoth: U('Shoggoth', 'pit', 120, 4, 530, 22, 2.8, 1.15, 3.7, 6, { splash: 2, period: 2 }, 'Slow wall of flesh that hits everything near it.'),
  Starspawn: U('Starspawn', 'pit', 200, 6, 650, 38, 3, 1.2, 4.6, 8, { period: 1.9, air: true }, 'Heavy brute that can stun a crowd. Reaches flyers.'),
  Cthulhu: U('Great Cthulhu', 'altar', 600, 12, 4000, 120, 2.6, 2.7, 11, 0, { splash: 4.5, range: 2.5, period: 2.4, wind: .9, god: true, sight: 22, air: true, swim: true }, 'The drowned god.'),
  Nightgaunt: U('Nightgaunt', 'den', 50, 2, 185, 14, 6, .6, 2.8, 3, { fly: true, air: true, small: true }, 'Flying kidnapper.'),
  FlyingPolyp: U('Flying Polyp', 'pit', 140, 4, 400, 21, 3.8, 1.05, 3.4, 6, { fly: true, range: 6, splash: 1.6, period: 2, wind: .9 }, 'Floating horror that throws wind and can vanish.'),
  HuntingHorror: U('Hunting Horror', 'pit', 190, 6, 520, 36, 7.5, 1.1, 4.2, 8, { fly: true, air: true, period: 1.7 }, 'The fastest hunter in the sky.'),
  Nyarlathotep: U('Nyarlathotep', 'altar', 600, 12, 2400, 130, 4.2, 2.3, 10, 0, { splash: 3.5, range: 2.5, period: 2.4, wind: 1, god: true, sight: 22, air: true }, 'Gains 4% health and damage for every secret you and your wisest rival know.'),
  Ghoul: U('Ghoul', 'den', 40, 1, 90, 9, 5, .5, 2.4, 2.5, { small: true, period: 1.2, wind: .45 }, 'Cheap, fast scavenger.'),
  Fungi: U('Fungi from Yuggoth', 'den', 115, 3, 160, 12, 5, .75, 3, 4, { fly: true, air: true, range: 7, period: 1.6 }, 'Flying shooter from another world.'),
  DarkYoung: U('Dark Young', 'pit', 180, 6, 560, 28, 2.9, 1.15, 4.3, 7, { splash: 2.2, period: 2 }, 'Walking tree that can plant itself and hold the line.'),
  ShubNiggurath: U('Shub-Niggurath', 'altar', 600, 12, 5000, 105, 2.4, 2.8, 10.5, 0, { splash: 5, range: 2.5, period: 2.6, wind: 1.3, god: true, sight: 22, air: true }, 'Mother of a thousand young.'),
  Undead: U('Undead', 'den', 25, 1, 155, 12, 3, .5, 2.3, 2, { small: true, period: 1.4 }, 'Slow, cheap and never alone.'),
  Byakhee: U('Byakhee', 'pit', 85, 3, 260, 28, 7, .75, 3.1, 4, { fly: true, air: true, period: 1.5, wind: .8 }, 'Winged raider that can carry the dead.'),
  KingInYellow: U('The King in Yellow', 'signature', 250, 8, 1100, 38, 3.4, .95, 5.2, 14, { air: true, range: 5, period: 2, wind: 1 }, 'Your herald. One at a time. Spoils the land itself.'),
  Hastur: U('Hastur', 'altar', 600, 12, 3200, 140, 2.8, 2.4, 10.5, 0, { splash: 4, range: 2.5, period: 2.4, wind: 1, god: true, sight: 22, air: true }, 'He Who Is Not to Be Named. Hits harder for every three deaths you have watched.'),
  Dagon: U('Father Dagon', 'pit', 500, 10, 2100, 72, 2.7, 1.9, 7.6, 22, { splash: 3, range: 1.6, period: 2.2, wind: .85, giant: true, swim: true, air: true, sight: 18 }, 'The sea walks with him. The ground round him is water, and your reserve can surface beside him.'),
  Haunter: U('The Haunter of the Dark', 'pit', 480, 10, 1550, 80, 3.6, 1.6, 8, 22, { splash: 2, range: 2, period: 2.2, wind: 1.1, giant: true, air: true, sight: 18 }, 'Night walks with it. Enemy buildings near it stop working, and your creatures near it cannot be seen from afar.'),
  GnophKeh: U('Gnoph-Keh', 'pit', 440, 10, 1500, 66, 3.3, 1.8, 6.4, 22, { splash: 2.4, range: 1.2, period: 2, wind: .8, giant: true, sight: 18 }, 'Tramples small creatures under its feet. It never stops growing: by age, and faster when it eats the dead.'),
  Dweller: U('The Dweller of Hali', 'pit', 360, 10, 1700, 62, 2.5, 1.8, 6.6, 20, { splash: 3, range: 1.6, period: 2.1, wind: .8, giant: true, air: true, sight: 18 }, 'Swallows the dead to heal, and keeps up to ten inside. If it falls, they all climb out.'),
  Cell: U('Cell', 'shrine', 75, 0, 60, 0, 0, .5, 2, 0, { small: true, meek: true, sight: 9 }, 'A hidden cultist that feeds on the Gate beside it. Only an Eye can find it.'),
  Pilgrim: U('Pilgrim', 'heart', 0, 0, 110, 0, 3.6, .5, 2, 0, { small: true, meek: true, sight: 9 }, 'Carries a building. It looks like any Acolyte.'),
};
/** One line on what each creature is for, shown on its card. */
export const ROLE: Record<UnitType, string> = {
  Acolyte: 'Makes your Power', HighPriest: 'Casts from behind the line', DeepOne: 'Swarms the shore', Shoggoth: 'Holds the line', Starspawn: 'Breaks big creatures', Cthulhu: 'Ends the battle',
  Nightgaunt: 'Hunts cultists', FlyingPolyp: 'Shells crowds from the air', HuntingHorror: 'Strikes and is gone', Nyarlathotep: 'Appears where it hurts', Ghoul: 'Floods the field', Fungi: 'Slows and shoots', DarkYoung: 'Holds the line', ShubNiggurath: 'Never stops breeding',
  Undead: 'Holds the line and never runs', Byakhee: 'Hunts priests and drops the dead', KingInYellow: 'Leads and spoils the land', Hastur: 'Scatters armies', Dagon: 'Brings the sea with him', Haunter: 'Brings the night with it', GnophKeh: 'Tramples and grows', Dweller: 'Swallows the dead', Cell: 'Steals and watches', Pilgrim: 'Carries a building',
};
/** The big creatures' finishers: how long each takes, and when the victim dies in it (0 to 1). */
export const FINISH: Partial<Record<UnitType, { time: number; at: number }>> = {
  Cthulhu: { time: 2.6, at: .74 }, Starspawn: { time: 1.7, at: .6 }, Shoggoth: { time: 1.9, at: .62 }, Nyarlathotep: { time: 2, at: .62 }, HuntingHorror: { time: 1.7, at: .7 }, FlyingPolyp: { time: 1.9, at: .72 },
  ShubNiggurath: { time: 2.3, at: .64 }, DarkYoung: { time: 2, at: .62 }, Hastur: { time: 2.2, at: .66 }, KingInYellow: { time: 2, at: .66 },
  Dagon: { time: 2, at: .6 }, Haunter: { time: 2.1, at: .64 }, GnophKeh: { time: 1.8, at: .58 }, Dweller: { time: 2.1, at: .6 },
};
export const ROSTER: Record<Faction, UnitType[]> = {
  GC: ['Acolyte', 'HighPriest', 'DeepOne', 'Shoggoth', 'Starspawn', 'Dagon', 'Cthulhu'], CC: ['Acolyte', 'HighPriest', 'Nightgaunt', 'FlyingPolyp', 'HuntingHorror', 'Haunter', 'Nyarlathotep'],
  BG: ['Acolyte', 'HighPriest', 'Ghoul', 'Fungi', 'DarkYoung', 'GnophKeh', 'ShubNiggurath'], YS: ['Acolyte', 'HighPriest', 'Undead', 'Byakhee', 'KingInYellow', 'Dweller', 'Hastur'],
};
/** The first dream: a few seconds in, everyone takes one of three small gifts. After a while the third comes by itself. */
export const DREAM = { from: 10, until: 75, hands: 3, hoard: 110 };
export const SCOUTS: Record<Faction, [UnitType, number]> = { GC: ['DeepOne', 2], CC: ['Nightgaunt', 2], BG: ['Ghoul', 3], YS: ['Undead', 4] };
/** The one giant of each faction. */
export const GIANT: Record<Faction, UnitType> = { GC: 'Dagon', CC: 'Haunter', BG: 'GnophKeh', YS: 'Dweller' };
export const GOD: Record<Faction, UnitType> = { GC: 'Cthulhu', CC: 'Nyarlathotep', BG: 'ShubNiggurath', YS: 'Hastur' };
/** Whose model a creature wears, and the colour it is dyed. */
export const BODY: Partial<Record<UnitType, string>> = { Dagon: 'Abomination', Haunter: 'Ithaqua', GnophKeh: 'GnophKeh', Dweller: 'FormlessSpawn' };
export const modelOf = (t: UnitType, f: Faction) => (t === 'Cell' || t === 'Pilgrim' ? 'CC-Acolyte'  : t === 'Acolyte' || t === 'HighPriest' ? `${f}-${t}` : BODY[t] ?? t);
/** The picture on its card. */
export const faceOf = (t: UnitType, f: Faction) => (BODY[t] ? t : modelOf(t, f));

export interface BuildDef { name: string; cost: number; hp: number; size: number; tall: number; time: number; needs?: BuildKind; line: 'base' | 'guard'; sight: number; about: string }
export const BUILDS: Record<BuildKind, BuildDef> = {
  heart: { name: 'Heart', cost: 500, hp: 2200, size: 8, tall: 9, time: 40, line: 'base', sight: 18, about: 'Your home. Nothing can be built without it.' },
  shrine: { name: 'Shrine', cost: 100, hp: 700, size: 5, tall: 6, time: 12, line: 'base', sight: 14, about: 'Summons Acolytes and High Priests.' },
  den: { name: 'Den', cost: 150, hp: 800, size: 6, tall: 5, time: 15, needs: 'shrine', line: 'base', sight: 14, about: 'Summons basic monsters.' },
  pit: { name: 'Pit', cost: 250, hp: 1000, size: 7, tall: 6, time: 22, needs: 'den', line: 'base', sight: 14, about: 'Summons strong monsters.' },
  reliquary: { name: 'Reliquary', cost: 200, hp: 700, size: 5, tall: 8, time: 20, needs: 'den', line: 'base', sight: 14, about: 'Lets you use Omens, and build the Altar.' },
  signature: { name: 'Signature', cost: 200, hp: 800, size: 6, tall: 8, time: 20, needs: 'den', line: 'base', sight: 14, about: '' },
  altar: { name: 'Altar', cost: 300, hp: 1300, size: 8, tall: 6, time: 30, needs: 'reliquary', line: 'base', sight: 14, about: 'Where your god is woken.' },
  ward: { name: 'Ward stone', cost: 75, hp: 450, size: 2, tall: 5, time: 10, needs: 'shrine', line: 'guard', sight: 16, about: 'Slow, long-range defence against ground units.' },
  eye: { name: 'Eye', cost: 60, hp: 300, size: 2, tall: 6, time: 8, needs: 'shrine', line: 'guard', sight: 26, about: 'Sees far and through hiding. Shoots flyers.' },
};
export const BUILD_IDS = Object.keys(BUILDS) as BuildKind[];
export const SIGNATURE: Record<Faction, { name: string; about: string }> = {
  GC: { name: 'Tide Cave', about: 'Your reserve can surface here at any time. Right-click a cave with an army to leave by your other cave.' },
  CC: { name: 'Black Obelisk', about: 'Hides and heals your creatures nearby. Shows every enemy cultist on the map.' },
  BG: { name: 'Birthing Tree', about: 'Gives birth to a free Ghoul every 25 seconds, up to 6 alive.' },
  YS: { name: 'Theatre', about: 'Summons the King in Yellow. Corpses near it rise by themselves, and Undead near it never crumble.' },
};
export const buildName = (k: BuildKind, f: Faction) => (k === 'signature' ? SIGNATURE[f].name : BUILDS[k].name);
export const buildAbout = (k: BuildKind, f: Faction) => (k === 'signature' ? SIGNATURE[f].about : BUILDS[k].about);
export const buildCost = (k: BuildKind, f: Faction) => (f === 'GC' && k === 'ward' ? 110 : Math.round(BUILDS[k].cost * (f === 'BG' ? .95 : 1)));

export const RULES = {
  tick: 20, startPower: 650, chanters: 4, gateCost: 150, gateTime: 20, gateHp: 1000, captureTime: 15, captureBy: 1, captive: 40,
  stain: 30, stainGrow: .5, stainDie: 1.5, heartStain: 18, supBase: 40, supGate: 15, supMax: 120, /** Bots stop at this many buildings for each Gate. */ feeds: 6,
  /** What the Heart gives each second to a side that holds no Gate, so nobody sits with nothing to do. */ heartPay: 1.5,
  ritualBy: 4, /** Seconds the Awakening takes, and the Doom a woken god brings. */ riteTime: 90, godDoom: 10, doomGoal: 120, doomEvery: 6, banish: 60, circleHp: 60, circleClear: 8, corpse: 40,
  /** What a Gate with four chanters pays each second. */ gatePay: 3.2, tideLow: 2.8, tidePay: 5.6, ripeFrom: 2.8, ripeBy: .3, ripeTo: 4.6,
  tideEvery: 120, tideHigh: 30, shallows: 10, waterHeal: .02, waterHaste: 1.25,
  cellCost: 50, cellMost: 3, cellSteal: 1, applause: .35, applauseR: 20, darkHeal: .03, darkR: 14,
  /** How much of every blow a fighting creature feels. Cultists feel all of it, so raids stay deadly. Wards and Omens hit at full strength. The one dial for how long fights last. */ hurt: .3, /** The same for blows on buildings and Gates. */ brick: .6,
  /** Acolytes at the first Gate, and one dial over what every Gate pays. */ firstCult: 6, rich: 1.6,
  /** Running home: how much faster, and how much of a shot and of a claw a runner feels. */ fleeFast: 1.35, fleeShot: .6, fleeClaw: 1.3,
  /** A finisher needs a small enemy this weak, breaks on a blow worth this share of the killer's health, and is ready again after this many seconds. */ finAt: .4, finBreak: .04, finEvery: 9,
  /** A standing order leaves this much Power for the player. */ standing: 60,
  reserve: 24, boil: 3, crumble: 90, crumbleR: 18, unfold: 8, pilgrims: 3, fed: 45, actOff: 5,
  /** Secrets needed to call your giant, and to wake your god. */ giantAt: 3, ritualAt: 6,
  /** Lore, which fills towards the next secret: what the first one takes and how much more each one after, a slow drip, what each Gate adds, and what a death pays its killer and its owner for each supply. A leader's kills pay less: they are divided by 1 + earned / loreFade. */ loreFirst: 1, loreMore: .2, loreDrip: .0085, loreGate: .0024, loreKill: .11, loreLoss: .055, loreFade: 12,
  /** Gate posts, by level: health, sight, extra Power, healing a second, and how near counts. */ postHp: [1, 1.7, 2.6], postSight: [18, 26, 34], postPay: [0, .35, .8], postHeal: [0, .015, .03], postR: 9, postCost: [150, 280], postTime: [18, 28],
  /** A rich Gate pays this much more. */ richGate: 1.5, /** A barricade. */ wallHp: 700, /** Seconds of warning before a great Omen lands. */ omenWarn: 3.5,
};
/** What each step of advancing costs and how long it takes: Depths, single upgrades, the ages of a Den, and Acts. */
export const STEP: Record<Faction, { name: string; cost: [number, number]; time: [number, number] }> = {
  GC: { name: 'Depth', cost: [150, 300], time: [20, 30] }, CC: { name: 'Level', cost: [120, 240], time: [12, 18] }, BG: { name: 'Age', cost: [0, 0], time: [90, 240] }, YS: { name: 'Act', cost: [120, 250], time: [0, 0] },
};
export const ROMAN = ['', 'I', 'II', 'III'];
/** The least level a creature or a building needs. */
export const LEVEL: Record<Faction, Partial<Record<UnitType | BuildKind, number>>> = {
  GC: { Shoggoth: 2, Starspawn: 3, Dagon: 3, pit: 2, altar: 3 }, CC: { HuntingHorror: 2, Haunter: 3, altar: 3 }, BG: { Fungi: 2, DarkYoung: 3, GnophKeh: 3, pit: 2 }, YS: { pit: 2, signature: 2, Dweller: 2, altar: 3 },
};
/** Gates needed to earn Doom, by number of rival sides, and by players when everyone is alone. */
export const doomGates = (players: number, sides: number) => (sides < players ? 7 : sides > 2 ? 3 : 4);

/** Half of a faction's secrets. The other half, in lore.ts, opens new moves. on: what it helps, or nothing for everyone. */
export interface BookDef { id: string; name: string; on: (UnitType | BuildKind | 'gate')[]; gives: string }
const B = (id: string, name: string, on: BookDef['on'], gives: string): BookDef => ({ id, name, on, gives });
export const BOOKS: Record<Faction, BookDef[]> = {
  GC: [B('Devolve', 'Devolve', ['Acolyte'], 'Acolytes can become Deep Ones for 25 Power'), B('Submerge', 'Submerge', [], 'Armies can sink into water and come up in other water you can see (key Y)'), B('Regenerate', 'Regenerate', ['Shoggoth', 'Starspawn'], 'Shoggoths and Starspawn heal 2% a second'),
    B('Dreams', 'Dreams', ['HighPriest'], 'High Priests convert Acolytes they hit'), B('Absorb', 'Absorb', ['Shoggoth'], 'A Shoggoth also hits harder for everything it absorbs'), B('YhaNthlei', "Y'ha-nthlei", ['gate'], 'Gates near water make 1 extra Power a second')],
  CC: [B('Abduct', 'Abduct', [], 'Every cultist you kill pays twice as much'), B('Invisibility', 'Invisibility', ['FlyingPolyp'], 'A vanishing Polyp hides everyone near it'), B('SeekAndDestroy', 'Seek and Destroy', ['HuntingHorror'], 'Hunting Horrors dive twice as often'),
    B('Madness', 'Madness', ['HighPriest'], 'Whisper drives a whole group mad'), B('Emissary', 'The Emissary', ['Nyarlathotep'], 'Waking your god costs a quarter less'), B('ThousandForms', 'The Thousand Forms', ['Nyarlathotep'], 'Nyarlathotep changes place twice as often')],
  BG: [B('Frenzy', 'Frenzy', ['Acolyte'], 'Acolytes fight three times as hard'), B('Necrophagy', 'Necrophagy', ['Ghoul'], 'Ghouls heal when anything dies near them'), B('Ghroth', 'Ghroth', ['gate'], 'Enemy Gates make 15% less Power'),
    B('RedSign', 'The Red Sign', ['DarkYoung'], 'A rooted Dark Young leaves corruption behind'), B('BloodSacrifice', 'Blood Sacrifice', ['HighPriest'], 'Sacrifices pay twice as much'), B('ThousandYoung', 'The Thousand Young', [], 'Monsters cost 10% less')],
  YS: [B('Passion', 'Passion', ['Acolyte'], 'Lost Acolytes give their Power back'), B('Shriek', 'Shriek of the Byakhee', ['Byakhee'], 'Byakhee fly 40% faster'), B('ScreamingDead', 'The Screaming Dead', ['Undead'], 'Undead run when a King or god is near'),
    B('Zingaya', 'Zingaya', ['HighPriest'], 'Raise also turns one enemy Acolyte nearby into your Undead'), B('ThirdEye', 'The Third Eye', ['KingInYellow'], 'Every place the King desecrates watches the land and makes 0.5 Power a second'), B('Unnamed', 'He Who Is Not to Be Named', ['Hastur'], 'Hastur can appear beside any of your Acolytes (key Y)')],
};
/** Three free powers. Each opens after so many secrets, grows after a few more, and is at its strongest once your god has walked. */
export const OMEN_AT = [1, 3, 5], OMEN_GROW = 4;
export interface OmenDef { name: string; about: string; r: [number, number, number]; n: [number, number, number]; cd: number; icon: string }
const O = (name: string, r: [number, number, number], n: [number, number, number], cd: number, icon: string, about: string): OmenDef => ({ name, r, n, cd, icon, about });
export const OMENS: Record<Faction, OmenDef[]> = {
  GC: [O('Storm Surge', [9, 13, 17], [25, 35, 50], 90, 'wave', 'Floods an area for # seconds, making it water.'), O('The Call', [6, 8, 11], [7, 10, 13], 120, 'Dreams', 'Enemies in the area sleep for # seconds, or until hit.'), O("R'lyeh Rises", [9, 14, 18], [50, 80, 120], 240, 'YhaNthlei', 'A piece of the sunken city surfaces with its own corruption. Hurts everything there by #.')],
  CC: [O('Lightless Hour', [9, 12, 15], [14, 20, 28], 90, 'Invisibility', 'Enemy buildings in the area stop working for # seconds.'), O('Stolen Faces', [7, 8, 10], [3, 5, 8], 120, 'ThousandForms', 'Up to # enemies in the area are copied, and the copies fight for you for 30 seconds.'), O('The Black Wind', [7, 10, 13], [6, 8, 10], 240, 'Madness', 'A killing wind tears the area apart for # seconds.')],
  BG: [O('Fertile Rain', [9, 12, 16], [30, 50, 80], 90, 'heart', 'Your units in the area heal by #% and run faster.'), O('Grasping Wood', [7, 10, 13], [4, 6, 8], 120, 'RedSign', 'Roots hold every enemy walker in the area for # seconds.'), O('The Dark Birth', [5, 6, 7], [5, 7, 11], 240, 'ThousandYoung', '# monsters burst out of the ground: Ghouls, with Dark Young among them from level II.')],
  YS: [O('Strange Moon', [18, 26, 34], [15, 20, 30], 75, 'moon', 'Reveals a large area and everything hiding in it for # seconds.'), O('The Masque', [6, 8, 11], [3, 4, 5], 120, 'Passion', 'Enemies in the area attack each other for # seconds.'), O('The Last Act', [9, 12, 15], [14, 20, 28], 240, 'ScreamingDead', 'For # seconds, everything that dies in the area rises as your Undead.')],
};
