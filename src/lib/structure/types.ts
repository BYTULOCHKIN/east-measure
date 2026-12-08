import type { LatLon } from '@/lib/utils/geo';

/** Населений пункт зі знімка API structure. Частина пунктів в API не має координат. */
export interface Settlement {
    lat: number | null;
    lon: number | null;
    cityId: number;
    cityName: string;
    kustId: number;
    kustName: string;
    kustNumber: number;
    subdivisionName: string;
    obl: string;
}

export type LocatedSettlement = Settlement & LatLon;

/** Кущ у вигляді, як він записаний в Excel-таблиці структури. */
export interface RawKust {
    excelId: number | null;
    name: string;
    number: number;
    ab: number;
}

export interface RawSection {
    label: string | null;
    kusts: RawKust[];
}

export interface RawSubdivision {
    excelId: number | null;
    label: string;
    ab: number | null;
    sections: RawSection[];
}

export type RawStructure = RawSubdivision[];

/** Відповідальний — керівник підрозділу. */
export interface Manager {
    id: string;
    name: string;
    subdivisionName: string;
    color: string;
}

export interface Kust {
    /** Номер куща за API (канонічний). */
    number: number;
    /** Коротка назва без «Кущ» і лапок. */
    name: string;
    managerId: string;
    sectionLabel: string | null;
    ab: number;
    /** Населені пункти з координатами. */
    settlements: LocatedSettlement[];
    /** Скільки населених пунктів куща в API без координат (не враховані в центроїді). */
    missingCoordsCount: number;
    centroid: LatLon;
    /** Контур куща навколо його населених пунктів (для зафарбовування на карті). */
    outline: LatLon[];
}

export interface StructureModel {
    managers: Manager[];
    kusts: Kust[];
    /** Попередження зіставлення Excel ↔ API. */
    warnings: string[];
}
