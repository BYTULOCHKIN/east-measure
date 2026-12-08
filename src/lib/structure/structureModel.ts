import type { Kust, LocatedSettlement, Manager, RawKust, RawStructure, Settlement, StructureModel } from './types';
import { centroid, outlineAround } from '@/lib/utils/geo';
import { FALLBACK_COLORS, KUST_OUTLINE_PADDING_KM, MANAGER_COLORS } from './constants';

interface ApiKustGroup {
    number: number;
    rawName: string;
    normalizedName: string;
    settlements: Settlement[];
}

const QUOTES_RE = /["'“”«»’`ʼ]/g;
const RESERVE_SUFFIX_RE = /\sR["”»]?\s*$/u;

/**
 * Нормалізує назву куща для зіставлення:
 * без «Кущ», лапок, апострофів, пробілів, суфікса « R» і з подвоєними літерами, згорнутими в одну
 * («Кущ "Ланна"» і «Кущ "Лана"» → «лана»).
 */
export const normalizeKustName = (name: string) => {
    return name
        .replace(RESERVE_SUFFIX_RE, '')
        .toLowerCase()
        .replace(QUOTES_RE, '')
        .replace(/^\s*кущ\s+/u, '')
        .replace(/\s+/g, '')
        .replace(/(.)\1+/gu, '$1');
};

/** «Кущ "Решетилівка "» → «Решетилівка». */
export const displayKustName = (name: string) => {
    return name
        .replace(QUOTES_RE, '')
        .replace(/^\s*кущ\s+/iu, '')
        .replace(/\s+/g, ' ')
        .trim();
};

/** «Кременчуцький підрозділ, Джулинський В.В.» → { subdivisionName, managerName, managerId }. */
export const parseSubdivisionLabel = (label: string) => {
    const match = /^(.*?підрозділ)[\s,]*(.*)$/iu.exec(label.trim());
    const subdivisionName = (match ? match[1] : label).trim();
    const managerName = (match ? match[2] : '').trim() || subdivisionName;
    const managerId = managerName.split(/\s+/)[0];
    return { subdivisionName, managerName, managerId };
};

/**
 * Групує населені пункти API за кущами. Резервні «R»-кущі («Лохвиця R») приєднуються до основного куща з тією ж
 * назвою, якщо він існує («Решетилівка R» без основного куща лишається самостійною).
 */
export const groupSettlementsByKust = (settlements: readonly Settlement[]) => {
    const groups = new Map<number, ApiKustGroup>();
    for (const settlement of settlements) {
        const group = groups.get(settlement.kustNumber);
        if (group) {
            group.settlements.push(settlement);
        } else {
            groups.set(settlement.kustNumber, {
                number: settlement.kustNumber,
                rawName: settlement.kustName,
                normalizedName: normalizeKustName(settlement.kustName),
                settlements: [settlement],
            });
        }
    }

    for (const group of [...groups.values()]) {
        if (!RESERVE_SUFFIX_RE.test(group.rawName)) {
            continue;
        }
        const main = [...groups.values()].find((candidate) => {
            return (
                candidate !== group &&
                !RESERVE_SUFFIX_RE.test(candidate.rawName) &&
                candidate.normalizedName === group.normalizedName
            );
        });
        if (main) {
            main.settlements.push(...group.settlements);
            groups.delete(group.number);
        }
    }

    return groups;
};

const isLocated = (settlement: Settlement): settlement is LocatedSettlement => {
    return settlement.lat !== null && settlement.lon !== null;
};

const findApiGroup = (kust: RawKust, groups: ReadonlyMap<number, ApiKustGroup>, warnings: string[]) => {
    const normalizedName = normalizeKustName(kust.name);
    const byNumber = groups.get(kust.number);
    if (byNumber && byNumber.normalizedName === normalizedName) {
        return byNumber;
    }

    const byName = [...groups.values()].find((group) => {
        return group.normalizedName === normalizedName;
    });
    if (byName) {
        warnings.push(
            `Кущ «${displayKustName(kust.name)}»: № ${kust.number} у таблиці не збігається з API, зіставлено за назвою з № ${byName.number}`
        );
        return byName;
    }

    if (byNumber) {
        warnings.push(
            `Кущ «${displayKustName(kust.name)}»: назва відрізняється від API («${displayKustName(byNumber.rawName)}»), зіставлено за № ${kust.number}`
        );
        return byNumber;
    }

    warnings.push(`Кущ «${displayKustName(kust.name)}» (№ ${kust.number}) не знайдено в API — не показано на карті`);
    return null;
};

/** Будує модель структури: кущі з координатами, центроїдами і відповідальними. */
export const buildStructureModel = (structure: RawStructure, settlements: readonly Settlement[]): StructureModel => {
    const groups = groupSettlementsByKust(settlements);
    const managers: Manager[] = [];
    const kusts: Kust[] = [];
    const warnings: string[] = [];
    const usedGroups = new Map<number, string>();

    for (const subdivision of structure) {
        const { subdivisionName, managerName, managerId } = parseSubdivisionLabel(subdivision.label);
        if (
            !managers.some((manager) => {
                return manager.id === managerId;
            })
        ) {
            managers.push({
                id: managerId,
                name: managerName,
                subdivisionName,
                color: MANAGER_COLORS[managerId] ?? FALLBACK_COLORS[managers.length % FALLBACK_COLORS.length],
            });
        }

        for (const section of subdivision.sections) {
            for (const rawKust of section.kusts) {
                const group = findApiGroup(rawKust, groups, warnings);
                if (!group) {
                    continue;
                }
                const name = displayKustName(rawKust.name);
                const located = group.settlements.filter(isLocated);
                const kustCentroid = centroid(located);
                if (!kustCentroid) {
                    warnings.push(`Кущ «${name}»: жоден населений пункт в API не має координат — не показано на карті`);
                    continue;
                }

                const previousOwner = usedGroups.get(group.number);
                if (previousOwner !== undefined) {
                    warnings.push(`Кущ № ${group.number} зіставлено двічі: «${previousOwner}» і «${name}»`);
                    continue;
                }
                usedGroups.set(group.number, name);

                kusts.push({
                    number: group.number,
                    name,
                    managerId,
                    sectionLabel: section.label,
                    ab: rawKust.ab,
                    settlements: located,
                    missingCoordsCount: group.settlements.length - located.length,
                    centroid: kustCentroid,
                    outline: outlineAround(located, KUST_OUTLINE_PADDING_KM),
                });
            }
        }
    }

    const missingTotal = kusts.reduce((sum, kust) => {
        return sum + kust.missingCoordsCount;
    }, 0);
    if (missingTotal > 0) {
        warnings.push(
            `${missingTotal} населених пунктів в API не мають координат — вони не враховані в центроїдах кущів`
        );
    }

    return { managers, kusts, warnings };
};
