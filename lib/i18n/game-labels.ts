import type { Locale } from "@/i18n/locales";

/**
 * YGOPRODeck's `?language=fr` only translates `name` and `desc` — never
 * `race`, `attribute`, `type` or `archetype` (verified against the live
 * API). Those first three have a small, fixed vocabulary though, so they're
 * translated once here instead of being duplicated as extra per-card DB
 * columns. `archetype` (649 distinct values, no official French source) is
 * intentionally left untranslated — shown as-is in both locales.
 *
 * `race` is also overloaded by YGOPRODeck: for Spell/Trap cards it holds the
 * subtype ("Normal", "Continuous", "Quick-Play"...), and for Skill Cards it
 * holds a Duel Links character name. Anything not in this dictionary falls
 * back to the raw English value — never throws, never renders blank.
 */

const RACE_FR: Record<string, string> = {
  Aqua: "Aqua",
  Beast: "Bête",
  "Beast-Warrior": "Bête-guerrier",
  "Creator God": "Dieu créateur",
  Cyberse: "Cyberse",
  Dinosaur: "Dinosaure",
  "Divine-Beast": "Bête divine",
  Dragon: "Dragon",
  Fairy: "Fée",
  Fiend: "Démon",
  Fish: "Poisson",
  Illusion: "Illusion",
  Insect: "Insecte",
  Machine: "Machine",
  Plant: "Plante",
  Psychic: "Psychique",
  Pyro: "Pyro",
  Reptile: "Reptile",
  "Sea Serpent": "Serpent de mer",
  Spellcaster: "Magicien",
  Thunder: "Tonnerre",
  Warrior: "Guerrier",
  "Winged Beast": "Bête ailée",
  Wyrm: "Wyrm",
  Zombie: "Zombie",
  // Spell/Trap subtypes (also stored in `race` by YGOPRODeck).
  Normal: "Normal",
  Continuous: "Continu",
  Equip: "Équipement",
  Field: "Terrain",
  "Quick-Play": "Jeu rapide",
  Ritual: "Rituel",
  Counter: "Contre",
};

const ATTRIBUTE_FR: Record<string, string> = {
  DARK: "TÉNÈBRES",
  DIVINE: "DIVIN",
  EARTH: "TERRE",
  FIRE: "FEU",
  LIGHT: "LUMIÈRE",
  WATER: "EAU",
  WIND: "VENT",
};

const TYPE_FR: Record<string, string> = {
  "Effect Monster": "Monstre à effet",
  "Flip Effect Monster": "Monstre à effet Flip",
  "Flip Tuner Effect Monster": "Monstre syntoniseur à effet Flip",
  "Fusion Monster": "Monstre fusion",
  "Gemini Monster": "Monstre Gemini",
  "Link Monster": "Monstre Link",
  "Normal Monster": "Monstre normal",
  "Normal Tuner Monster": "Monstre syntoniseur normal",
  "Pendulum Effect Fusion Monster": "Monstre fusion à effet Pendule",
  "Pendulum Effect Monster": "Monstre à effet Pendule",
  "Pendulum Effect Ritual Monster": "Monstre rituel à effet Pendule",
  "Pendulum Flip Effect Monster": "Monstre à effet Flip Pendule",
  "Pendulum Normal Monster": "Monstre normal Pendule",
  "Pendulum Tuner Effect Monster": "Monstre syntoniseur à effet Pendule",
  "Ritual Effect Monster": "Monstre rituel à effet",
  "Ritual Monster": "Monstre rituel",
  "Skill Card": "Carte de compétence",
  "Spell Card": "Carte Magie",
  "Spirit Monster": "Monstre Spirit",
  "Synchro Monster": "Monstre Synchro",
  "Synchro Pendulum Effect Monster": "Monstre Synchro à effet Pendule",
  "Synchro Tuner Monster": "Monstre syntoniseur Synchro",
  Token: "Jeton",
  "Toon Monster": "Monstre Toon",
  "Trap Card": "Carte Piège",
  "Tuner Monster": "Monstre syntoniseur",
  "Union Effect Monster": "Monstre à effet Union",
  "XYZ Monster": "Monstre XYZ",
  "XYZ Pendulum Effect Monster": "Monstre XYZ à effet Pendule",
};

const DICTIONARIES = {
  race: RACE_FR,
  attribute: ATTRIBUTE_FR,
  type: TYPE_FR,
} as const;

export type GameLabelKind = keyof typeof DICTIONARIES;

/** Translates a race/attribute/type value; unknown values and English locale fall back to the raw string. */
export function translateGameLabel(kind: GameLabelKind, value: string, locale: Locale): string {
  if (locale !== "fr") return value;
  return DICTIONARIES[kind][value] ?? value;
}
