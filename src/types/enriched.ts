import type { Bienenvoelker, Honigernten, Rechnungen, Rechnungspositionen } from './app';

export type EnrichedBienenvoelker = Bienenvoelker & {
  standortName: string;
};

export type EnrichedHonigernten = Honigernten & {
  standortName: string;
  voelkerName: string;
};

export type EnrichedRechnungen = Rechnungen & {
  kundeName: string;
};

export type EnrichedRechnungspositionen = Rechnungspositionen & {
  rechnungName: string;
  produktName: string;
  ernteName: string;
};
