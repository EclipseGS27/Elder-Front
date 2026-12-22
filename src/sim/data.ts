// Every number and name in the game. The rules that use them live in sim.ts, tricks.ts and omens.ts.
export type Faction = 'GC' | 'CC' | 'BG' | 'YS';
export const FACTIONS: Record<Faction, { name: string; color: string; tag: string; blurb: string; build: string }> = {
  GC: { name: 'Great Cthulhu', color: '#1fd68c', tag: 'The drowned city rises', blurb: 'A few strong monsters that own the water. Buildings burst whole out of land or sea.', build: 'Prepare a building first, then place it on your corruption, on land or water. It rises at once.' },
  CC: { name: 'Crawling Chaos', color: '#4a6bff', tag: 'You never saw them arrive', blurb: 'Flyers, kidnappers and things you cannot see. Buildings stay hidden until someone comes close.', build: 'Place buildings near any of your units, even off your corruption. They cost a fifth more and stay hidden.' },
  BG: { name: 'Black Goat', color: '#ff3a26', tag: 'The woods give birth', blurb: 'Grows stronger the more places it stands in. Buildings grow like trees and spread corruption.', build: 'Place buildings on your corruption. They cost a tenth less, grow on their own and spread corruption.' },
  YS: { name: 'Yellow Sign', color: '#ffb21a', tag: 'The dead attend the play', blurb: 'Endless weak bodies that come back. Buildings can get up and walk.', build: 'Place a building, then Acolytes raise it by chanting. More Acolytes build faster. Finished buildings can walk.' },
};
export const FACTION_IDS = Object.keys(FACTIONS) as Faction[];

export type UnitType =
  | 'Acolyte' | 'HighPriest' | 'DeepOne' | 'Shoggoth' | 'Starspawn' | 'Cthulhu'
  | 'Nightgaunt' | 'FlyingPolyp' | 'HuntingHorror' | 'Nyarlathotep'
  | 'Ghoul' | 'Fungi' | 'DarkYoung' | 'ShubNiggurath'
  | 'Undead' | 'Byakhee' | 'KingInYellow' | 'Hastur';
export type BuildKind = 'heart' | 'shrine' | 'den' | 'pit' | 'reliquary' | 'signature' | 'altar' | 'ward' | 'eye';

export interface UnitDef {
  name: string; from: BuildKind; cost: number; sup: number; hp: number; dps: number; range: number;
  /** Seconds between blows, and from the start of a blow to its landing. */ period: number; wind: number;
  splash?: number; speed: number; r: number; sight: number; fly?: boolean; swim?: boolean; air?: boolean; small?: boolean; god?: boolean; worker?: boolean;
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
  Nightgaunt: U('Nightgaunt', 'den', 55, 2, 130, 11, 6, .6, 2.8, 3, { fly: true, air: true, small: true }, 'Flying kidnapper.'),
  FlyingPolyp: U('Flying Polyp', 'pit', 140, 4, 360, 19, 3.8, 1.05, 3.4, 6, { fly: true, range: 6, splash: 1.6, period: 2, wind: .9 }, 'Floating horror that throws wind and can vanish.'),
  HuntingHorror: U('Hunting Horror', 'pit', 190, 6, 520, 36, 7.5, 1.1, 4.2, 8, { fly: true, air: true, period: 1.7 }, 'The fastest hunter in the sky.'),
  Nyarlathotep: U('Nyarlathotep', 'altar', 600, 12, 3400, 130, 4.2, 2.3, 10, 0, { splash: 3.5, range: 2.5, period: 2.4, wind: 1, god: true, sight: 22, air: true }, 'The Crawling Chaos in one of a thousand forms.'),
  Ghoul: U('Ghoul', 'den', 40, 1, 90, 9, 5, .5, 2.4, 2.5, { small: true, period: 1.2, wind: .45 }, 'Cheap, fast scavenger.'),
  Fungi: U('Fungi from Yuggoth', 'den', 115, 3, 160, 12, 5, .75, 3, 4, { fly: true, air: true, range: 7, period: 1.6 }, 'Flying shooter from another world.'),
  DarkYoung: U('Dark Young', 'pit', 180, 6, 560, 28, 2.9, 1.15, 4.3, 7, { splash: 2.2, period: 2 }, 'Walking tree that can plant itself and hold the line.'),
  ShubNiggurath: U('Shub-Niggurath', 'altar', 600, 12, 5000, 105, 2.4, 2.8, 10.5, 0, { splash: 5, range: 2.5, period: 2.6, wind: 1.3, god: true, sight: 22, air: true }, 'Mother of a thousand young.'),
  Undead: U('Undead', 'den', 25, 1, 135, 12, 3, .5, 2.3, 2, { small: true, period: 1.4 }, 'Slow, cheap and never alone.'),
  Byakhee: U('Byakhee', 'pit', 85, 3, 260, 28, 7, .75, 3.1, 4, { fly: true, air: true, period: 1.5, wind: .8 }, 'Winged raider that can carry the dead.'),
  KingInYellow: U('The King in Yellow', 'signature', 250, 8, 1100, 38, 3.4, .95, 5.2, 14, { air: true, range: 5, period: 2, wind: 1 }, 'Your herald. One at a time. Spoils the land itself.'),
  Hastur: U('Hastur', 'altar', 600, 12, 3200, 140, 2.8, 2.4, 10.5, 0, { splash: 4, range: 2.5, period: 2.4, wind: 1, god: true, sight: 22, air: true }, 'He Who Is Not to Be Named.'),
};
export const ROSTER: Record<Faction, UnitType[]> = {
  GC: ['Acolyte', 'HighPriest', 'DeepOne', 'Shoggoth', 'Starspawn', 'Cthulhu'], CC: ['Acolyte', 'HighPriest', 'Nightgaunt', 'FlyingPolyp', 'HuntingHorror', 'Nyarlathotep'],
  BG: ['Acolyte', 'HighPriest', 'Ghoul', 'Fungi', 'DarkYoung', 'ShubNiggurath'], YS: ['Acolyte', 'HighPriest', 'Undead', 'Byakhee', 'KingInYellow', 'Hastur'],
};
export const GOD: Record<Faction, UnitType> = { GC: 'Cthulhu', CC: 'Nyarlathotep', BG: 'ShubNiggurath', YS: 'Hastur' };
export const modelOf = (t: UnitType, f: Faction) => (t === 'Acolyte' || t === 'HighPriest' ? `${f}-${t}` : t);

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
  GC: { name: 'Tide Cave', about: 'Right-click a cave with an army to leave by your other cave.' },
  CC: { name: 'Black Obelisk', about: 'Shows every enemy cultist on the map and hides your units that stand near it.' },
  BG: { name: 'Birthing Tree', about: 'Gives birth to a free Ghoul every 25 seconds, up to 6 alive.' },
  YS: { name: 'Theatre', about: 'Summons the King in Yellow. Corpses near it rise by themselves.' },
};
export const buildName = (k: BuildKind, f: Faction) => (k === 'signature' ? SIGNATURE[f].name : BUILDS[k].name);
export const buildAbout = (k: BuildKind, f: Faction) => (k === 'signature' ? SIGNATURE[f].about : BUILDS[k].about);
export const buildCost = (k: BuildKind, f: Faction) => Math.round(BUILDS[k].cost * (f === 'CC' ? 1.2 : f === 'BG' ? .9 : 1));

export const RULES = {
  tick: 20, startPower: 400, chant: .7, chanters: 4, gateCost: 150, gateTime: 20, gateHp: 1000, captureTime: 15, captureBy: 2, captive: 40,
  stain: 30, stainGrow: .5, stainDie: 1.5, heartStain: 18, supBase: 40, supGate: 15, supMax: 120, feeds: 6,
  ritualCost: 600, ritualTime: 90, ritualBooks: 4, ritualBy: 4, doomGoal: 150, doomEvery: 6, banish: 60, circleHp: 60, circleClear: 8, corpse: 40,
};
/** Gates needed to earn Doom, by number of rival sides, and by players when everyone is alone. */
export const doomGates = (players: number, sides: number) => (sides < players ? 7 : players <= 3 ? 4 : 5);

export interface BookDef { id: string; name: string; how: string; gives: string }
const B = (id: string, name: string, how: string, gives: string): BookDef => ({ id, name, how, gives });
export const BOOKS: Record<Faction, BookDef[]> = {
  GC: [B('Devolve', 'Devolve', 'Kill 5 enemy units', 'Acolytes can become Deep Ones for 25 Power'), B('Submerge', 'Submerge', 'Hold 2 Gates near water', 'Armies can sink and surface in other water you can see (W)'), B('Regenerate', 'Regenerate', 'Lose 10 units', 'Shoggoths and Starspawn heal 2% a second'),
    B('Dreams', 'Dreams', 'Bring a High Priest onto enemy corruption', 'High Priests convert Acolytes they hit'), B('Absorb', 'Absorb', 'Kill 20 enemy units', 'Absorbed units also add damage to the Shoggoth'), B('YhaNthlei', "Y'ha-nthlei", 'Hold 3 Gates', 'Gates near water make 1 extra Power a second')],
  CC: [B('Abduct', 'Abduct', 'Capture 3 cultists', 'Captives are worth twice as much'), B('Invisibility', 'Invisibility', 'Hold 2 Gates', 'A vanishing Polyp hides everyone near it'), B('SeekAndDestroy', 'Seek and Destroy', 'Kill 8 enemy units', 'Hunting Horrors dive twice as often'),
    B('Madness', 'Madness', 'Bring a High Priest onto enemy corruption', 'Whisper drives a whole group mad'), B('Emissary', 'The Emissary', 'Store 500 Power', 'Your god costs a quarter less'), B('ThousandForms', 'The Thousand Forms', 'Hold 3 Gates', 'Nyarlathotep changes place twice as often')],
  BG: [B('Frenzy', 'Frenzy', 'Have monsters in 4 regions', 'Acolytes fight three times as hard'), B('Necrophagy', 'Necrophagy', 'Eat 6 corpses', 'Ghouls heal when anything dies near them'), B('Ghroth', 'Ghroth', 'Have monsters in 7 regions', 'Enemy Gates make 15% less Power'),
    B('RedSign', 'The Red Sign', 'Kill 10 enemy units', 'A rooted Dark Young leaves corruption behind'), B('BloodSacrifice', 'Blood Sacrifice', 'Sacrifice 2 Acolytes', 'Sacrifices pay twice as much'), B('ThousandYoung', 'The Thousand Young', 'Hold 3 Gates', 'Monsters cost 10% less')],
  YS: [B('Passion', 'Passion', 'Lose 5 Acolytes', 'Lost Acolytes give their Power back'), B('Shriek', 'Shriek of the Byakhee', 'Kill 3 cultists', 'Byakhee fly 40% faster'), B('ScreamingDead', 'The Screaming Dead', 'Raise 15 Undead', 'Undead run when a King or god is near'),
    B('Zingaya', 'Zingaya', 'Desecrate 1 place', 'Raise also turns an enemy Acolyte into your Undead'), B('ThirdEye', 'The Third Eye', 'Summon the King in Yellow', 'Desecrated places see and make 0.5 Power a second'), B('Unnamed', 'He Who Is Not to Be Named', 'Desecrate 3 places', 'Hastur can appear beside any of your Acolytes (W)')],
};
export interface OmenDef { name: string; about: string; r: number; cd: number; at: number; icon: string }
const O = (name: string, r: number, cd: number, at: number, icon: string, about: string): OmenDef => ({ name, r, cd, at, icon, about });
export const OMENS: Record<Faction, OmenDef[]> = {
  GC: [O('Storm Surge', 12, 90, 1, 'wave', 'Floods an area for 30 seconds, making it water.'), O('The Call', 8, 120, 3, 'Dreams', 'Enemies in the area sleep for 10 seconds, or until hit.'), O("R'lyeh Rises", 14, 240, 5, 'YhaNthlei', 'A piece of the sunken city surfaces with its own corruption.')],
  CC: [O('Lightless Hour', 12, 90, 1, 'Invisibility', 'Enemy buildings in the area stop working for 20 seconds.'), O('Stolen Faces', 8, 120, 3, 'ThousandForms', 'Up to 5 enemies in the area are copied, and the copies fight for you for 30 seconds.'), O('The Black Wind', 10, 240, 5, 'Madness', 'A killing wind tears the area apart for 8 seconds.')],
  BG: [O('Fertile Rain', 12, 90, 1, 'heart', 'Your units in the area heal by half and run faster.'), O('Grasping Wood', 10, 120, 3, 'RedSign', 'Roots hold every enemy walker in the area for 6 seconds.'), O('The Dark Birth', 6, 240, 5, 'ThousandYoung', 'Six Ghouls and a Dark Young burst out of the ground.')],
  YS: [O('Strange Moon', 26, 75, 1, 'moon', 'Reveals a large area and everything hiding in it for 20 seconds.'), O('The Masque', 8, 120, 3, 'Passion', 'Enemies in the area attack each other for 4 seconds.'), O('The Last Act', 12, 240, 5, 'ScreamingDead', 'For 20 seconds, everything that dies in the area rises as your Undead.')],
};
