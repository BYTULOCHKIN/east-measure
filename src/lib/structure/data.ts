import type { Kust, RawStructure, Settlement } from './types';
import newStructureJson from '@/data/newStructure.json';
import oldStructureJson from '@/data/oldStructure.json';
import settlementsJson from '@/data/settlements.json';
import { buildStructureModel } from './structureModel';
import { findMovedKusts } from './structureStats';

export type StructureVariant = 'old' | 'new';

const settlements = settlementsJson as Settlement[];

export const STRUCTURES = {
    old: buildStructureModel(oldStructureJson as RawStructure, settlements),
    new: buildStructureModel(newStructureJson as RawStructure, settlements),
};

export const MOVED_KUSTS = findMovedKusts(STRUCTURES.old, STRUCTURES.new);

export const MOVED_KUST_NUMBERS = new Set(
    MOVED_KUSTS.map((kust) => {
        return kust.number;
    })
);

/** Усі кущі обох структур без повторів — для розрахунку дорожніх маршрутів один раз. */
export const ALL_KUSTS: Kust[] = [
    ...new Map(
        [...STRUCTURES.old.kusts, ...STRUCTURES.new.kusts].map((kust) => {
            return [kust.number, kust];
        })
    ).values(),
];
