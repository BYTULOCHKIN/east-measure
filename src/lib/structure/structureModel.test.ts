import type { RawStructure, Settlement } from './types';
import newStructureJson from '@/data/newStructure.json';
import oldStructureJson from '@/data/oldStructure.json';
import settlementsJson from '@/data/settlements.json';
import { describe, expect, it } from 'vitest';
import {
    buildStructureModel,
    groupSettlementsByKust,
    normalizeKustName,
    parseSubdivisionLabel,
} from './structureModel';

const settlement = (
    kustNumber: number,
    kustName: string,
    lat: number,
    lon: number,
    cityId = lat * 1000
): Settlement => {
    return {
        cityId,
        cityName: `н.п. ${cityId}`,
        kustId: kustNumber * 10,
        kustName,
        kustNumber,
        subdivisionName: 'Тестовий підрозділ',
        obl: 'Полтавська',
        lat,
        lon,
    };
};

const structure = (kusts: { name: string; number: number; ab?: number }[]): RawStructure => {
    return [
        {
            excelId: 1,
            label: 'Полтавський підрозділ, Бережецький Д.Г.',
            ab: null,
            sections: [
                {
                    label: 'Дільниця 1',
                    kusts: kusts.map((kust) => {
                        return { excelId: null, ab: 100, ...kust };
                    }),
                },
            ],
        },
    ];
};

describe('normalizeKustName', () => {
    it('прибирає «Кущ», лапки, пробіли, апострофи, суфікс R і подвоєні літери', () => {
        expect(normalizeKustName('Кущ "Ланна"')).toBe(normalizeKustName('Кущ "Лана"'));
        expect(normalizeKustName('Кущ "Решетилівка "')).toBe(normalizeKustName('Кущ "Решетилівка R"'));
        expect(normalizeKustName('Кущ "Ков’яги"')).toBe('ковяги');
    });
});

describe('parseSubdivisionLabel', () => {
    it('розбирає підпис з комою і без', () => {
        expect(parseSubdivisionLabel('Кременчуцький підрозділ,    Джулинський В.В.')).toEqual({
            subdivisionName: 'Кременчуцький підрозділ',
            managerName: 'Джулинський В.В.',
            managerId: 'Джулинський',
        });
        expect(parseSubdivisionLabel('Харківський підрозділ Павлик С.М.').managerId).toBe('Павлик');
    });
});

describe('groupSettlementsByKust', () => {
    it('приєднує R-кущ до основного з тією ж назвою', () => {
        const groups = groupSettlementsByKust([
            settlement(57, 'Кущ "Лохвиця"', 50.2, 32.9),
            settlement(699, 'Кущ "Лохвиця R"', 50.3, 33.1),
        ]);
        expect([...groups.keys()]).toEqual([57]);
        expect(groups.get(57)!.settlements).toHaveLength(2);
    });

    it('лишає R-кущ самостійним, якщо основного немає', () => {
        const groups = groupSettlementsByKust([settlement(700, 'Кущ "Решетилівка R"', 49.6, 34.1)]);
        expect([...groups.keys()]).toEqual([700]);
    });

    it('групує населені пункти куща з різних областей разом', () => {
        const groups = groupSettlementsByKust([
            settlement(26, 'Кущ "Кременчук"', 49.1, 33.4, 1),
            { ...settlement(26, 'Кущ "Кременчук"', 48.9, 33.3, 2), obl: 'Кіровоградська' },
        ]);
        expect(groups.get(26)!.settlements).toHaveLength(2);
    });
});

describe('buildStructureModel', () => {
    const apiSettlements = [
        settlement(85, 'Кущ "Полтава"', 49.6, 34.5, 1),
        settlement(87, 'Кущ "Ланна"', 49.4, 34.8, 2),
        settlement(87, 'Кущ "Ланна"', 49.6, 35.0, 3),
    ];

    it('зіставляє кущ за номером і рахує центроїд', () => {
        const model = buildStructureModel(structure([{ name: 'Кущ "Ланна"', number: 87 }]), apiSettlements);
        expect(model.kusts).toHaveLength(1);
        expect(model.kusts[0].name).toBe('Ланна');
        expect(model.kusts[0].centroid.lat).toBeCloseTo(49.5, 9);
        expect(model.kusts[0].centroid.lon).toBeCloseTo(34.9, 9);
        expect(model.warnings).toEqual([]);
    });

    it('при конфлікті номера зіставляє за назвою і попереджає', () => {
        const model = buildStructureModel(
            structure([
                { name: 'Кущ "Полтава"', number: 85 },
                { name: 'Кущ "Лана"', number: 85 },
            ]),
            apiSettlements
        );
        expect(
            model.kusts.map((kust) => {
                return kust.number;
            })
        ).toEqual([85, 87]);
        expect(model.warnings).toHaveLength(1);
        expect(model.warnings[0]).toContain('№ 87');
    });

    it('не враховує населені пункти без координат у центроїді', () => {
        const model = buildStructureModel(structure([{ name: 'Кущ "Ланна"', number: 87 }]), [
            ...apiSettlements,
            { ...settlement(87, 'Кущ "Ланна"', 0, 0, 4), lat: null, lon: null },
        ]);
        expect(model.kusts[0].settlements).toHaveLength(2);
        expect(model.kusts[0].missingCoordsCount).toBe(1);
        expect(model.kusts[0].centroid.lat).toBeCloseTo(49.5, 9);
        expect(model.warnings[0]).toContain('не мають координат');
    });

    it('попереджає про кущ, якого немає в API', () => {
        const model = buildStructureModel(structure([{ name: 'Кущ "Невідомий"', number: 999 }]), apiSettlements);
        expect(model.kusts).toEqual([]);
        expect(model.warnings[0]).toContain('не знайдено');
    });

    it('визначає відповідального як керівника підрозділу', () => {
        const model = buildStructureModel(structure([{ name: 'Кущ "Полтава"', number: 85 }]), apiSettlements);
        expect(model.managers).toEqual([
            {
                id: 'Бережецький',
                name: 'Бережецький Д.Г.',
                subdivisionName: 'Полтавський підрозділ',
                color: '#ea580c',
            },
        ]);
        expect(model.kusts[0].managerId).toBe('Бережецький');
    });

    it.each([
        ['стара', oldStructureJson],
        ['нова', newStructureJson],
    ])('на реальних даних (%s структура) зіставляє всі 28 кущів', (_label, json) => {
        const model = buildStructureModel(json as RawStructure, settlementsJson as Settlement[]);
        expect(model.kusts).toHaveLength(28);
        expect(
            model.managers.map((manager) => {
                return manager.id;
            })
        ).toEqual(['Джулинський', 'Бережецький', 'Павлик']);
        const lokhvytsia = model.kusts.find((kust) => {
            return kust.name === 'Лохвиця';
        })!;
        // 21 + 1 (Сумська обл.) + 4 з «Лохвиця R»
        expect(lokhvytsia.settlements.length + lokhvytsia.missingCoordsCount).toBe(26);
    });
});
