const kmFormatter = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const intFormatter = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 0 });

export const formatKm = (value: number) => {
    return `${kmFormatter.format(value)} км`;
};

export const formatInt = (value: number) => {
    return intFormatter.format(value);
};

export type DeltaTone = 'better' | 'worse' | 'neutral';

export interface FormattedDelta {
    text: string;
    tone: DeltaTone;
}

/**
 * Форматує різницю «нова − стара». Для відстаней (`higherIsWorse`) зростання — гірше.
 * Повертає null, якщо різниці немає.
 */
export const formatDelta = (value: number, kind: 'km' | 'int', higherIsWorse = false): FormattedDelta | null => {
    const rounded = kind === 'km' ? Math.round(value * 10) / 10 : Math.round(value);
    if (rounded === 0) {
        return null;
    }
    const sign = rounded > 0 ? '+' : '−';
    const arrow = rounded > 0 ? '▲' : '▼';
    const abs = Math.abs(rounded);
    const body = kind === 'km' ? formatKm(abs) : formatInt(abs);
    let tone: DeltaTone = 'neutral';
    if (higherIsWorse) {
        tone = rounded > 0 ? 'worse' : 'better';
    }
    return { text: `${sign}${body} ${arrow}`, tone };
};
