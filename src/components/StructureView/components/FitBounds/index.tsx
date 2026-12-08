import type { LatLon } from '@/lib/utils/geo';
import { useEffect } from 'react';
import L from 'leaflet';
import { useMap } from 'react-leaflet';

interface FitBoundsProps {
    points: readonly LatLon[];
}

/** Один раз після появи карти наближає її так, щоб усі точки помістилися в кадр. */
const FitBounds: React.FC<FitBoundsProps> = ({ points }) => {
    const map = useMap();

    useEffect(() => {
        if (points.length === 0) {
            return;
        }
        const bounds = L.latLngBounds(
            points.map((point): [number, number] => {
                return [point.lat, point.lon];
            })
        );
        map.fitBounds(bounds, { padding: [60, 60], maxZoom: 11 });
    }, [map, points]);

    return null;
};

export default FitBounds;
