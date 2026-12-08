import type { Kust } from '@/lib/structure/types';
import { useState } from 'react';
import { CircleMarker, useMap, useMapEvents } from 'react-leaflet';

/** З якого масштабу показувати точки окремих населених пунктів. */
export const SETTLEMENTS_MIN_ZOOM = 10;

interface SettlementsLayerProps {
    kusts: Kust[];
    pane: string;
    colorOf: (_kust: Kust) => string | undefined;
    isDimmed: (_kust: Kust) => boolean;
}

/** Точки населених пунктів — лише при наближенні, щоб не перевантажувати загальний вигляд. */
const SettlementsLayer: React.FC<SettlementsLayerProps> = ({ kusts, pane, colorOf, isDimmed }) => {
    const map = useMap();
    const [zoom, setZoom] = useState(() => {
        return map.getZoom();
    });

    useMapEvents({
        zoomend() {
            setZoom(map.getZoom());
        },
    });

    if (zoom < SETTLEMENTS_MIN_ZOOM) {
        return null;
    }

    return kusts.flatMap((kust) => {
        const color = colorOf(kust);
        const dimmed = isDimmed(kust);
        return kust.settlements.map((settlement) => {
            return (
                <CircleMarker
                    key={`settlement-${settlement.cityId}`}
                    center={[settlement.lat, settlement.lon]}
                    pane={pane}
                    radius={4}
                    interactive={false}
                    pathOptions={{
                        color: '#ffffff',
                        weight: 1,
                        opacity: dimmed ? 0.2 : 0.9,
                        fillColor: color,
                        fillOpacity: dimmed ? 0.15 : 0.95,
                    }}
                />
            );
        });
    });
};

export default SettlementsLayer;
