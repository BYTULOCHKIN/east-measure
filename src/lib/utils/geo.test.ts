import { describe, expect, it } from 'vitest';
import { centroid, convexHull, haversineKm, outlineAround, polylineLengthKm } from './geo';

const POLTAVA = { lat: 49.5883, lon: 34.5514 };
const KHARKIV = { lat: 49.9935, lon: 36.2304 };
const KREMENCHUK = { lat: 49.067, lon: 33.4204 };

describe('haversineKm', () => {
    it('рахує відстань Полтава–Харків по прямій (~130 км)', () => {
        expect(haversineKm(POLTAVA, KHARKIV)).toBeGreaterThan(125);
        expect(haversineKm(POLTAVA, KHARKIV)).toBeLessThan(135);
    });

    it('симетрична і дорівнює 0 для однієї точки', () => {
        expect(haversineKm(POLTAVA, KHARKIV)).toBeCloseTo(haversineKm(KHARKIV, POLTAVA), 9);
        expect(haversineKm(POLTAVA, POLTAVA)).toBe(0);
    });
});

describe('centroid', () => {
    it('повертає середнє координат', () => {
        expect(
            centroid([
                { lat: 49, lon: 34 },
                { lat: 50, lon: 36 },
            ])
        ).toEqual({ lat: 49.5, lon: 35 });
    });

    it('повертає null для порожнього набору', () => {
        expect(centroid([])).toBeNull();
    });
});

describe('polylineLengthKm', () => {
    it('дорівнює 0 для 0 і 1 точки', () => {
        expect(polylineLengthKm([])).toBe(0);
        expect(polylineLengthKm([POLTAVA])).toBe(0);
    });

    it('сумує довжини відрізків', () => {
        expect(polylineLengthKm([KREMENCHUK, POLTAVA, KHARKIV])).toBeCloseTo(
            haversineKm(KREMENCHUK, POLTAVA) + haversineKm(POLTAVA, KHARKIV),
            9
        );
    });
});

describe('convexHull', () => {
    it('відкидає внутрішні точки і дублікати', () => {
        const hull = convexHull([
            { lat: 0, lon: 0 },
            { lat: 0, lon: 2 },
            { lat: 2, lon: 2 },
            { lat: 2, lon: 0 },
            { lat: 1, lon: 1 },
            { lat: 0, lon: 0 },
        ]);
        expect(hull).toHaveLength(4);
        expect(hull).not.toContainEqual({ lat: 1, lon: 1 });
    });

    it('повертає 0–2 точки як є', () => {
        expect(convexHull([])).toEqual([]);
        expect(convexHull([POLTAVA, KHARKIV])).toHaveLength(2);
    });
});

describe('outlineAround', () => {
    it('охоплює всі точки з відступом', () => {
        const points = [POLTAVA, KHARKIV, KREMENCHUK];
        const outline = outlineAround(points, 3);
        expect(outline.length).toBeGreaterThan(3);
        for (const point of points) {
            const nearest = Math.min(
                ...outline.map((vertex) => {
                    return haversineKm(point, vertex);
                })
            );
            expect(nearest).toBeGreaterThan(2.9);
        }
    });

    it('для однієї точки дає коло радіуса відступу', () => {
        const outline = outlineAround([POLTAVA], 3);
        expect(outline.length).toBeGreaterThan(8);
        for (const vertex of outline) {
            expect(haversineKm(POLTAVA, vertex)).toBeCloseTo(3, 1);
        }
    });

    it('для порожнього набору повертає []', () => {
        expect(outlineAround([], 3)).toEqual([]);
    });
});
