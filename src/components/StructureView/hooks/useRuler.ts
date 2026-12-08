import type { LatLon } from '@/lib/utils/geo';
import { useEffect, useState } from 'react';
import { polylineLengthKm } from '@/lib/utils/geo';

export interface RulerState {
    isActive: boolean;
    points: LatLon[];
    totalKm: number;
    toggle: () => void;
    addPoint: (_point: LatLon) => void;
    clear: () => void;
}

export const useRuler = (): RulerState => {
    const [isActive, setIsActive] = useState(false);
    const [points, setPoints] = useState<LatLon[]>([]);

    const clear = () => {
        setPoints([]);
        setIsActive(false);
    };

    useEffect(() => {
        if (!isActive) {
            return;
        }
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setPoints([]);
                setIsActive(false);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => {
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [isActive]);

    return {
        isActive,
        points,
        totalKm: polylineLengthKm(points),
        toggle() {
            if (isActive) {
                clear();
            } else {
                setIsActive(true);
            }
        },
        addPoint(point) {
            setPoints((current) => {
                return [...current, point];
            });
        },
        clear,
    };
};
