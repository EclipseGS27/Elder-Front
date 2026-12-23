// Every number and name in the game. The rules that use them live in sim.ts, tricks.ts and omens.ts.
export type Faction = 'GC' | 'CC' | 'BG' | 'YS';
export const FACTIONS: Record<Faction, { name: string; color: string; tag: string; blurb: string; build: string }> = {
  GC: { name: 'Great Cthulhu', color: '#1fd68c', tag: 'The tide comes in', blurb: 'Strikes with the tide. Every two minutes the water rises: Gates pay double, and a hidden army surfaces all at once.', build: 'The Heart prepares a building, then you place it finished on your corruption, on land or water. It can hold two ready. There is only one Heart.' },
  CC: { name: 'Crawling Chaos', color: '#4a6bff', tag: 'You never saw them arrive', blurb: 'Hidden cells feed on enemy Gates. Pilgrims carry buildings anywhere, and flyers strike where nobody is looking. It cannot hold a line.', build: 'A pilgrim leaves the Heart, walks to any place you have explored and unfolds the building there. Kill the pilgrim and it is lost. Costs a fifth more. Stays hidden.' },
  BG: { name: 'Black Goat', color: '#ff3a26', tag: 'Leave it alone and it wins', blurb: 'Everything ripens with age. Gates pay more, Dens advance for free, and one order hatches a monster at every Den. The first minutes are its weakest.', build: 'Plant as many seeds as you can afford on your corruption, with no queue. They cost a tenth less, grow slowly and spread corruption.' },
  YS: { name: 'Yellow Sign', color: '#ffb21a', tag: 'Every death is applause', blurb: 'Every death it watches pays Power, whoever did the killing. Corpses rise for free. It never heals, and it starves on a quiet map.', build: 'Place a building, then Acolytes chant it up. More voices are faster. Any finished building can get up and walk.' },
};
export const FACTION_IDS = Object.keys(FACTIONS) as Faction[];

export type UnitType =
  | 'Acolyte' | 'HighPriest' | 'DeepOne' | 'Shoggoth' | 'Starspawn' | 'Cthulhu'
  | 'Nightgaunt' | 'FlyingPolyp' | 'HuntingHorror' | 'Nyarlathotep'
  | 'Ghoul' | 'Fungi' | 'DarkYoung' | 'ShubNiggurath'
  | 'Undead' | 'Byakhee' | 'KingInYellow' | 'Hastur' | 'Cell' | 'Pilgrim';
export type BuildKind = 'heart' | 'shrine' | 'den' | 'pit' | 'reliquary' | 'signature' | 'altar' | 'ward' | 'eye';

export interface UnitDef {
  name: string; from: BuildKind; cost: number; sup: number; hp: number; dps: number; range: number;
  /** Seconds between blows, and from the start of a blow to its landing. */ period: number; wind: number;
  splash?: number; speed: number; r: number; sight: number; fly?: boolean; swim?: boolean; air?: boolean; small?: boolean; god?: boolean; worker?: boolean; /** Neither fights nor guards. */ meek?: boolean;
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
  Nyarlathotep: U('Nyarlathotep', 'altar', 600, 12, 2400, 130, 4.2, 2.3, 10, 0, { splash: 3.5, range: 2.5, period: 2.4, wind: 1, god: true, sight: 22, air: true }, 'Wakes at three Spellbooks. Gains 8% health and damage for every Spellbook you and your strongest rival hold.'),
  Ghoul: U('Ghoul', 'den', 40, 1, 90, 9, 5, .5, 2.4, 2.5, { small: true, period: 1.2, wind: .45 }, 'Cheap, fast scavenger.'),
  Fungi: U('Fungi from Yuggoth', 'den', 115, 3, 160, 12, 5, .75, 3, 4, { fly: true, air: true, range: 7, period: 1.6 }, 'Flying shooter from another world.'),
  DarkYoung: U('Dark Young', 'pit', 180, 6, 560, 28, 2.9, 1.15, 4.3, 7, { splash: 2.2, period: 2 }, 'Walking tree that can plant itself and hold the line.'),
  ShubNiggurath: U('Shub-Niggurath', 'altar', 480, 12, 5000, 105, 2.4, 2.8, 10.5, 0, { splash: 5, range: 2.5, period: 2.6, wind: 1.3, god: true, sight: 22, air: true }, 'Mother of a thousand young. Two Acolytes must be given up, and her rite takes 120 seconds.'),
  Undead: U('Undead', 'den', 25, 1, 155, 12, 3, .5, 2.3, 2, { small: true, period: 1.4 }, 'Slow, cheap and never alone.'),
  Byakhee: U('Byakhee', 'pit', 85, 3, 260, 28, 7, .75, 3.1, 4, { fly: true, air: true, period: 1.5, wind: .8 }, 'Winged raider that can carry the dead.'),
  KingInYellow: U('The King in Yellow', 'signature', 250, 8, 1100, 38, 3.4, .95, 5.2, 14, { air: true, range: 5, period: 2, wind: 1 }, 'Your herald. One at a time. Spoils the land itself.'),
  Hastur: U('Hastur', 'altar', 600, 12, 3200, 140, 2.8, 2.4, 10.5, 0, { splash: 4, range: 2.5, period: 2.4, wind: 1, god: true, sight: 22, air: true }, 'He Who Is Not to Be Named. Hits harder for every three deaths you have watched.'),
  Cell: U('Cell', 'shrine', 75, 0, 60, 0, 0, .5, 2, 0, { small: true, meek: true, sight: 9 }, 'A hidden cultist that feeds on the Gate beside it. Only an Eye can find it.'),
  Pilgrim: U('Pilgrim', 'heart', 0, 0, 110, 0, 3.6, .5, 2, 0, { small: true, meek: true, sight: 9 }, 'Carries a building. It looks like any Acolyte.'),
};
/** One line on what each creature is for, shown on its card. */
export const ROLE: Record<UnitType, string> = {
  Acolyte: 'Makes your Power', HighPriest: 'Casts from behind the line', DeepOne: 'Swarms the shore', Shoggoth: 'Holds the line', Starspawn: 'Breaks big creatures', Cthulhu: 'Ends the battle',
  Nightgaunt: 'Hunts cultists', FlyingPolyp: 'Shells crowds from the air', HuntingHorror: 'Strikes and is gone', Nyarlathotep: 'Appears where it hurts', Ghoul: 'Floods the field', Fungi: 'Slows and shoots', DarkYoung: 'Holds the line', ShubNiggurath: 'Never stops breeding',
  Undead: 'Holds the line and never runs', Byakhee: 'Hunts priests and drops the dead', KingInYellow: 'Leads and spoils the land', Hastur: 'Scatters armies', Cell: 'Steals and watches', Pilgrim: 'Carries a building',
};
/** The big creatures' finishers: how long each takes, and when the victim dies in it (0 to 1). */
export const FINISH: Partial<Record<UnitType, { time: number; at: number }>> = {
  Cthulhu: { time: 2.6, at: .74 }, Starspawn: { time: 1.7, at: .6 }, Shoggoth: { time: 1.9, at: .62 }, Nyarlathotep: { time: 2, at: .62 }, HuntingHorror: { time: 1.7, at: .7 }, FlyingPolyp: { time: 1.9, at: .72 },
  ShubNiggurath: { time: 2.3, at: .64 }, DarkYoung: { time: 2, at: .62 }, Hastur: { time: 2.2, at: .66 }, KingInYellow: { time: 2, at: .66 },
};
export const ROSTER: Record<Faction, UnitType[]> = {
  GC: ['Acolyte', 'HighPriest', 'DeepOne', 'Shoggoth', 'Starspawn', 'Cthulhu'], CC: ['Acolyte', 'HighPriest', 'Nightgaunt', 'FlyingPolyp', 'HuntingHorror', 'Nyarlathotep'],
  BG: ['Acolyte', 'HighPriest', 'Ghoul', 'Fungi', 'DarkYoung', 'ShubNiggurath'], YS: ['Acolyte', 'HighPriest', 'Undead', 'Byakhee', 'KingInYellow', 'Hastur'],
};
export const GOD: Record<Faction, UnitType> = { GC: 'Cthulhu', CC: 'Nyarlathotep', BG: 'ShubNiggurath', YS: 'Hastur' };
export const modelOf = (t: UnitType, f: Faction) => (t === 'Cell' || t === 'Pilgrim' ? 'CC-Acolyte' : t === 'Acolyte' || t === 'HighPriest' ? `${f}-${t}` : t);

export interface BuildDef { name: string; cost: number; hp: number; size: number; tall: number; time: number; needs?: BuildKind; line: 'base' | 'guard'; sight: number; about: string }
export const BUILDS: Record<BuildKind, BuildDef> = {
  heart: { name: 'Heart', cost: 500, hp: 2200, size: 8, tall: 9, time: 40, line: 'base', sight: 18, about: 'Grows your other buildings, one at a time. Can uproot and move.' },
  shrine: { name: 'Shrine', cost: 100, hp: 700, size: 5, tall: 6, time: 12, line: 'base', sight: 14, about: 'Summons Acolytes and High Priests.' },
  den: { name: 'Den', cost: 150, hp: 800, size: 6, tall: 5, time: 15, needs: 'shrine', line: 'base', sight: 14, about: 'Summons basic monsters.' },
  pit: { name: 'Pit', cost: 250, hp: 1000, size: 7, tall: 6, time: 22, needs: 'den', line: 'base', sight: 14, about: 'Summons strong monsters. Something angry escapes if it breaks.' },
  reliquary: { name: 'Reliquary', cost: 200, hp: 700, size: 5, tall: 8, time: 20, needs: 'den', line: 'base', sight: 14, about: 'Unlocks Omens, the Altar, and more than 3 Spellbooks.' },
  signature: { name: 'Signature', cost: 200, hp: 800, size: 6, tall: 8, time: 20, needs: 'den', line: 'base', sight: 14, about: '' },
  altar: { name: 'Altar', cost: 300, hp: 1300, size: 8, tall: 6, time: 30, needs: 'reliquary', line: 'base', sight: 14, about: 'Where your god is woken.' },
  ward: { name: 'Ward stone', cost: 75, hp: 450, size: 2, tall: 5, time: 10, needs: 'shrine', line: 'guard', sight: 16, about: 'Slow, long-range defence against ground units.' },
  eye: { name: 'Eye', cost: 60, hp: 300, size: 2, tall: 6, time: 8, needs: 'shrine', line: 'guard', sight: 26, about: 'Sees far and through hiding. Shoots flyers.' },
};
export const BUILD_IDS = Object.keys(BUILDS) as BuildKind[];
export const SIGNATURE: Record<Faction, { name: string; about: string }> = {
  GC: { name: 'Tide Cave', about: 'Your reserve can surface here at any time. It buys its own Depth. Right-click a cave with an army to leave by your other cave.' },
  CC: { name: 'Black Obelisk', about: 'Its dark hides your units and heals them, the only healing you have. Shows every enemy cultist on the map.' },
  BG: { name: 'Birthing Tree', about: 'Gives birth to a free Ghoul every 25 seconds, up to 6 alive.' },
  YS: { name: 'Theatre', about: 'Summons the King in Yellow. Corpses near it rise by themselves, and Undead near it never crumble.' },
};
export const buildName = (k: BuildKind, f: Faction) => (k === 'signature' ? SIGNATURE[f].name : BUILDS[k].name);
export const buildAbout = (k: BuildKind, f: Faction) => (k === 'signature' ? SIGNATURE[f].about : BUILDS[k].about);
export const buildCost = (k: BuildKind, f: Faction) => (f === 'GC' && k === 'ward' ? 110 : Math.round(BUILDS[k].cost * (f === 'BG' ? .95 : 1)));

export const RULES = {
  tick: 20, startPower: 650, chanters: 4, gateCost: 150, gateTime: 20, gateHp: 1000, captureTime: 15, captureBy: 2, captive: 40,
  stain: 30, stainGrow: .5, stainDie: 1.5, heartStain: 18, supBase: 40, supGate: 15, supMax: 120, feeds: 6,
  ritualBy: 4, doomGoal: 150, doomEvery: 6, banish: 60, circleHp: 60, circleClear: 8, corpse: 40,
  /** What a Gate with four chanters pays each second. */ gatePay: 3.2, tideLow: 2.8, tidePay: 5.6, ripeFrom: 2.8, ripeBy: .3, ripeTo: 4.6,
  tideEvery: 120, tideHigh: 30, shallows: 10, waterHeal: .02, waterHaste: 1.25,
  /** Only the first few captured High Priests give an Elder Sign. */ priestSigns: 2, cellCost: 50, cellMost: 3, cellSteal: 1, applause: .35, applauseR: 20, darkHeal: .03, darkR: 14,
  /** How much of every blow a fighting creature feels. Cultists feel all of it, so raids stay deadly. Wards and Omens hit at full strength. The one dial for how long fights last. */ hurt: .3, /** The same for blows on buildings and Gates. */ brick: .6,
  /** Acolytes at the first Gate, and one dial over what every Gate pays. */ firstCult: 6, rich: 1.6,
  /** Running home: how much faster, and how much of a shot and of a claw a runner feels. */ fleeFast: 1.35, fleeShot: .6, fleeClaw: 1.3,
  /** A finisher needs a small enemy this weak, breaks on a blow worth this share of the killer's health, and is ready again after this many seconds. */ finAt: .4, finBreak: .04, finEvery: 9,
  /** A standing order leaves this much Power for the player. */ standing: 60,
  depthR: 25, reserve: 24, boil: 3, crumble: 90, crumbleR: 18, unfold: 8, pilgrims: 3, theft: 15, theftR: 9, fed: 45, actOff: 5,
};
/** What each step of advancing costs and how long it takes: Depths, single upgrades, the ages of a Den, and Acts. */
export const STEP: Record<Faction, { name: string; cost: [number, number]; time: [number, number] }> = {
  GC: { name: 'Depth', cost: [150, 300], time: [20, 30] }, CC: { name: 'Level', cost: [120, 240], time: [12, 18] }, BG: { name: 'Age', cost: [0, 0], time: [90, 240] }, YS: { name: 'Act', cost: [120, 250], time: [0, 0] },
};
export const ROMAN = ['', 'I', 'II', 'III'];
/** The least level a creature or a building needs. */
export const LEVEL: Record<Faction, Partial<Record<UnitType | BuildKind, number>>> = {
  GC: { Shoggoth: 2, Starspawn: 3, pit: 2, altar: 3 }, CC: { HuntingHorror: 2, altar: 3 }, BG: { Fungi: 2, DarkYoung: 3, pit: 2 }, YS: { pit: 2, signature: 2, altar: 3 },
};
export const ritualBooks = (f: Faction) => (f === 'CC' ? 3 : 4);
export const ritualTime = (f: Faction) => (f === 'BG' ? 120 : 90);
/** Gates needed to earn Doom, by number of rival sides, and by players when everyone is alone. */
export const doomGates = (players: number, sides: number) => (sides < players ? 7 : sides > 2 ? 3 : 4);

export interface BookDef { id: string; name: string; how: string; gives: string }
const B = (id: string, name: string, how: string, gives: string): BookDef => ({ id, name, how, gives });
export const BOOKS: Record<Faction, BookDef[]> = {
  GC: [B('Devolve', 'Devolve', 'Kill 5 enemy units', 'Acolytes can become Deep Ones for 25 Power'), B('Submerge', 'Submerge', 'Hold 2 Gates near water', 'Armies can sink and surface in other water you can see (Y)'), B('Regenerate', 'Regenerate', 'Lose 10 units', 'Shoggoths and Starspawn heal 2% a second'),
    B('Dreams', 'Dreams', 'Bring a High Priest onto enemy corruption', 'High Priests convert Acolytes they hit'), B('Absorb', 'Absorb', 'Kill 20 enemy units', 'Absorbed units also add damage to the Shoggoth'), B('YhaNthlei', "Y'ha-nthlei", 'Hold 3 Gates', 'Gates near water make 1 extra Power a second')],
  CC: [B('Abduct', 'Abduct', 'Capture 3 cultists', 'Captives are worth twice as much'), B('Invisibility', 'Invisibility', 'Hold 2 Gates', 'A vanishing Polyp hides everyone near it'), B('SeekAndDestroy', 'Seek and Destroy', 'Kill 8 enemy units', 'Hunting Horrors dive twice as often'),
    B('Madness', 'Madness', 'Bring a High Priest onto enemy corruption', 'Whisper drives a whole group mad'), B('Emissary', 'The Emissary', 'Store 500 Power', 'Your god costs a quarter less'), B('ThousandForms', 'The Thousand Forms', 'Hold 3 Gates', 'Nyarlathotep changes place twice as often')],
  BG: [B('Frenzy', 'Frenzy', 'Have monsters in 4 regions', 'Acolytes fight three times as hard'), B('Necrophagy', 'Necrophagy', 'Eat 6 corpses', 'Ghouls heal when anything dies near them'), B('Ghroth', 'Ghroth', 'Have monsters in 7 regions', 'Enemy Gates make 15% less Power'),
    B('RedSign', 'The Red Sign', 'Kill 10 enemy units', 'A rooted Dark Young leaves corruption behind'), B('BloodSacrifice', 'Blood Sacrifice', 'Sacrifice 2 Acolytes', 'Sacrifices pay twice as much'), B('ThousandYoung', 'The Thousand Young', 'Hold 3 Gates', 'Monsters cost 10% less')],
  YS: [B('Passion', 'Passion', 'Lose 5 Acolytes', 'Lost Acolytes give their Power back'), B('Shriek', 'Shriek of the Byakhee', 'Kill 3 cultists', 'Byakhee fly 40% faster'), B('ScreamingDead', 'The Screaming Dead', 'Raise 15 Undead', 'Undead run when a King or god is near'),
    B('Zingaya', 'Zingaya', 'Desecrate 1 place', 'Raise also turns an enemy Acolyte into your Undead'), B('ThirdEye', 'The Third Eye', 'Summon the King in Yellow', 'Desecrated places see and make 0.5 Power a second'), B('Unnamed', 'He Who Is Not to Be Named', 'Desecrate 3 places', 'Hastur can appear beside any of your Acolytes (Y)')],
};
/** Each Omen has a line of two Spellbooks. The first unlocks it, the second raises it to level II, and waking your god raises it to III. */
export interface OmenDef { name: string; line: string; books: [string, string]; about: string; r: [number, number, number]; n: [number, number, number]; cd: number; icon: string }
const O = (name: string, line: string, books: [string, string], r: [number, number, number], n: [number, number, number], cd: number, icon: string, about: string): OmenDef => ({ name, line, books, r, n, cd, icon, about });
export const OMENS: Record<Faction, OmenDef[]> = {
  GC: [O('Storm Surge', 'Flesh', ['Regenerate', 'Absorb'], [9, 13, 17], [25, 35, 50], 90, 'wave', 'Floods an area for # seconds, making it water.'), O('The Call', 'Dream', ['Dreams', 'Devolve'], [6, 8, 11], [7, 10, 13], 120, 'Dreams', 'Enemies in the area sleep for # seconds, or until hit.'), O("R'lyeh Rises", 'Tide', ['Submerge', 'YhaNthlei'], [9, 14, 18], [50, 80, 120], 240, 'YhaNthlei', 'A piece of the sunken city surfaces with its own corruption. Hurts everything there by #.')],
  CC: [O('Lightless Hour', 'Shadow', ['Invisibility', 'Abduct'], [9, 12, 15], [14, 20, 28], 90, 'Invisibility', 'Enemy buildings in the area stop working for # seconds.'), O('Stolen Faces', 'Masks', ['Emissary', 'ThousandForms'], [7, 8, 10], [3, 5, 8], 120, 'ThousandForms', 'Up to # enemies in the area are copied, and the copies fight for you for 30 seconds.'), O('The Black Wind', 'Hunt', ['SeekAndDestroy', 'Madness'], [7, 10, 13], [6, 8, 10], 240, 'Madness', 'A killing wind tears the area apart for # seconds.')],
  BG: [O('Fertile Rain', 'Hunger', ['Necrophagy', 'BloodSacrifice'], [9, 12, 16], [30, 50, 80], 90, 'heart', 'Your units in the area heal by #% and run faster.'), O('Grasping Wood', 'Forest', ['RedSign', 'Ghroth'], [7, 10, 13], [4, 6, 8], 120, 'RedSign', 'Roots hold every enemy walker in the area for # seconds.'), O('The Dark Birth', 'Brood', ['Frenzy', 'ThousandYoung'], [5, 6, 7], [5, 7, 11], 240, 'ThousandYoung', '# monsters burst out of the ground: Ghouls, with Dark Young among them from level II.')],
  YS: [O('Strange Moon', 'The Wind', ['Shriek', 'Unnamed'], [18, 26, 34], [15, 20, 30], 75, 'moon', 'Reveals a large area and everything hiding in it for # seconds.'), O('The Masque', 'The Court', ['Passion', 'ThirdEye'], [6, 8, 11], [3, 4, 5], 120, 'Passion', 'Enemies in the area attack each other for # seconds.'), O('The Last Act', 'The Dead', ['ScreamingDead', 'Zingaya'], [9, 12, 15], [14, 20, 28], 240, 'ScreamingDead', 'For # seconds, everything that dies in the area rises as your Undead.')],
};
