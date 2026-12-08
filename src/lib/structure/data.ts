import type { Kust, RawStructure, Settlement } from './types';
import newStructureJson from '@/data/newStructure.json';
import oldStructureJson from '@/data/oldStructure.json';
import settlementsJson from '@/data/settlements.json';
import { mergeOutlinesByManager } from './managerOutlines';
import { buildStructureModel } from './structureModel';
import { buildChangesModel, findMovedKusts } from './structureStats';

export type StructureVariant = 'old' | 'new';

/** Вкладка застосунку: одна зі структур або «зміни» між ними. */
export type ViewVariant = StructureVariant | 'changes';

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

const changes = buildChangesModel(STRUCTURES.old, STRUCTURES.new);

/** Лише кущі, що змінюють відповідального (з новим відповідальним). */
export const CHANGES_MODEL = changes.model;

/** Відповідальний кожного куща в старій структурі (ключ — номер куща). */
export const PREVIOUS_MANAGER_BY_KUST = changes.previousManagerByKust;

/** Зони відповідальних: об'єднані контури їхніх кущів на кожній вкладці. */
export const MANAGER_OUTLINES = {
    old: mergeOutlinesByManager(STRUCTURES.old),
    new: mergeOutlinesByManager(STRUCTURES.new),
    changes: mergeOutlinesByManager(CHANGES_MODEL),
};
