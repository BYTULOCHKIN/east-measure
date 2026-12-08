import type { Settlement } from './types';
import { describe, expect, it } from 'vitest';
import { STRUCTURES } from './data';
import { excludeSettlements } from './excludedSettlements';

const settlement = (cityId: number): Settlement => {
    return {
        cityId,
        cityName: `н.п. ${cityId}`,
        kustId: 1,
        kustName: 'Кущ "Тест"',
        kustNumber: 1,
        subdivisionName: '',
        obl: '',
        lat: 50,
        lon: 34,
    };
};

describe('excludeSettlements', () => {
    it('прибирає пункти зі списку і пояснює чому', () => {
        const { settlements, notes } = excludeSettlements(
            [settlement(1), settlement(2), settlement(3)],
            [{ cityId: 2, cityName: 'н.п. 2', reason: 'тест' }]
        );
        expect(
            settlements.map((item) => {
                return item.cityId;
            })
        ).toEqual([1, 3]);
        expect(notes).toEqual(['н.п. 2: тест']);
    });

    it('ігнорує виключення для пунктів, яких немає в даних', () => {
        const { settlements, notes } = excludeSettlements([settlement(1)], [{ cityId: 9, cityName: '', reason: '' }]);
        expect(settlements).toHaveLength(1);
        expect(notes).toEqual([]);
    });

    it('на реальних даних Великої Писарівки та Великого Бурлука немає в жодному кущі', () => {
        for (const structure of [STRUCTURES.old, STRUCTURES.new]) {
            const names = structure.kusts.flatMap((kust) => {
                return kust.settlements.map((item) => {
                    return item.cityName;
                });
            });
            expect(names).not.toContain('селище Велика Писарівка');
            expect(names).not.toContain('селище Великий Бурлук');
            expect(names.length).toBeGreaterThan(400);
        }
    });
});
