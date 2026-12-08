import type { CoordinateOverride } from './coordinateOverrides';
import type { ExcludedSettlement } from './excludedSettlements';
import type { Kust, RawStructure, Settlement, StructureModel } from './types';
import coordinateOverridesJson from '@/data/coordinateOverrides.json';
import excludedSettlementsJson from '@/data/excludedSettlements.json';
import newStructureJson from '@/data/newStructure.json';
import oldStructureJson from '@/data/oldStructure.json';
import settlementsJson from '@/data/settlements.json';
import { OFFICE } from './constants';
import { applyCoordinateOverrides } from './coordinateOverrides';
import { excludeSettlements } from './excludedSettlements';
import { mergeOutlinesByManager } from './managerOutlines';
import { buildStructureModel } from './structureModel';
import { buildChangesModel, findMovedKusts } from './structureStats';

export type StructureVariant = 'old' | 'new';

/** Вкладка застосунку: одна зі структур або «зміни» між ними. */
export type ViewVariant = StructureVariant | 'changes';

const { settlements: includedSettlements, notes: exclusionNotes } = excludeSettlements(
    settlementsJson as Settlement[],
    excludedSettlementsJson as ExcludedSettlement[]
);

const { settlements, notes: overrideNotes } = applyCoordinateOverrides(
    includedSettlements,
    coordinateOverridesJson as CoordinateOverride[]
);

const withOverrideNotes = (model: StructureModel): StructureModel => {
    return { ...model, warnings: [...model.warnings, ...exclusionNotes, ...overrideNotes] };
};

export const STRUCTURES = {
    old: withOverrideNotes(buildStructureModel(oldStructureJson as RawStructure, settlements)),
    new: withOverrideNotes(buildStructureModel(newStructureJson as RawStructure, settlements)),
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

/** Точки, які мають поміститися в кадр на вкладці «Зміни»: населені пункти переміщених кущів і офіс. */
export const CHANGES_FIT_POINTS = [
    OFFICE,
    ...CHANGES_MODEL.kusts.flatMap((kust) => {
        return [kust.centroid, ...kust.settlements];
    }),
];

/** Відповідальний кожного куща в старій структурі (ключ — номер куща). */
export const PREVIOUS_MANAGER_BY_KUST = changes.previousManagerByKust;

/** Зони відповідальних: об'єднані контури їхніх кущів на кожній вкладці. */
export const MANAGER_OUTLINES = {
    old: mergeOutlinesByManager(STRUCTURES.old),
    new: mergeOutlinesByManager(STRUCTURES.new),
    changes: mergeOutlinesByManager(CHANGES_MODEL),
};
