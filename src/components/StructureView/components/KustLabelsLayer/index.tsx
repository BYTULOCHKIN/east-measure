import type { Kust } from '@/lib/structure/types';
import L from 'leaflet';
import { Marker } from 'react-leaflet';
import { useMapZoom } from '../../hooks/useMapZoom';

/** З якого масштабу показувати підписи кущів (при віддаленні вони ховаються, щоб не захаращувати карту). */
export const KUST_LABELS_MIN_ZOOM = 8;

interface KustLabelsLayerProps {
    kusts: Kust[];
    className: string;
    isDimmed: (_kust: Kust) => boolean;
}

const labelIcon = (kust: Kust, className: string) => {
    return L.divIcon({
        className,
        html: `<span>${kust.number} · ${kust.name}</span>`,
        iconSize: undefined,
        iconAnchor: [-11, 9],
    });
};

/** Підписи «номер · назва» біля маркерів кущів — лише з масштабу KUST_LABELS_MIN_ZOOM. */
const KustLabelsLayer: React.FC<KustLabelsLayerProps> = ({ kusts, className, isDimmed }) => {
    const zoom = useMapZoom();

    if (zoom < KUST_LABELS_MIN_ZOOM) {
        return null;
    }

    return kusts.map((kust) => {
        return (
            <Marker
                key={`label-${kust.number}`}
                position={[kust.centroid.lat, kust.centroid.lon]}
                icon={labelIcon(kust, className)}
                interactive={false}
                opacity={isDimmed(kust) ? 0.35 : 1}
            />
        );
    });
};

export default KustLabelsLayer;
