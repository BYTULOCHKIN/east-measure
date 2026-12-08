import { useState } from 'react';

export interface MapView {
    center: [number, number];
    zoom: number;
}

const STORAGE_KEY = 'structure-map:view';
export const DEFAULT_MAP_VIEW: MapView = { center: [49.75, 34.6], zoom: 8 };

const readView = (): MapView => {
    try {
        const raw = sessionStorage.getItem(STORAGE_KEY);
        return raw ? (JSON.parse(raw) as MapView) : DEFAULT_MAP_VIEW;
    } catch {
        return DEFAULT_MAP_VIEW;
    }
};

/** Центр і масштаб карти, що зберігаються при перемиканні вкладок. */
export const usePersistedMapView = () => {
    const [initialView] = useState(readView);

    const saveView = (view: MapView) => {
        try {
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify(view));
        } catch {
            // sessionStorage недоступний — просто не зберігаємо
        }
    };

    return { initialView, saveView };
};
