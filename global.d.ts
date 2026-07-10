import type fr from "./messages/fr.json";

declare global {
  // Used by next-intl to type-check translation keys against messages/fr.json.
  type IntlMessages = typeof fr;
}
