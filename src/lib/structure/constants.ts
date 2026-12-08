import type { LatLon } from '@/lib/utils/geo';

export const OFFICE: LatLon & { title: string; address: string } = {
    title: 'Офіс',
    address: 'Полтава, вул. Котляревського, 1/27',
    lat: 49.58882015597849,
    lon: 34.558455201067794,
};

/** Кольори відповідальних (ключ — прізвище керівника підрозділу). */
export const MANAGER_COLORS: Record<string, string> = {
    Джулинський: '#2563eb',
    Бережецький: '#ea580c',
    Павлик: '#16a34a',
};

/** Запасна палітра для керівників, яких немає в MANAGER_COLORS. */
export const FALLBACK_COLORS = ['#9333ea', '#db2777', '#0891b2', '#ca8a04', '#4b5563'];

/** Відступ контуру куща від крайніх населених пунктів, км. */
export const KUST_OUTLINE_PADDING_KM = 2.5;
