import type { RulerState } from '../../hooks/useRuler';
import { useEffect } from 'react';
import L from 'leaflet';
import { CircleMarker, Marker, Polyline, useMap, useMapEvents } from 'react-leaflet';
import { haversineKm } from '@/lib/utils/geo';
import { formatKm } from '../../utils/format';
import s from './style.module.css';

interface RulerLayerProps {
    ruler: RulerState;
}

const labelIcon = (text: string, isTotal: boolean) => {
    return L.divIcon({
        className: isTotal ? s.totalLabel : s.segmentLabel,
        html: `<span>${text}</span>`,
        iconSize: undefined,
        iconAnchor: isTotal ? [-8, 28] : [0, 0],
    });
};

const RulerLayer: React.FC<RulerLayerProps> = ({ ruler }) => {
    const map = useMap();
    const { isActive, points, totalKm, addPoint } = ruler;

    useMapEvents({
        click(event) {
            if (isActive) {
                addPoint({ lat: event.latlng.lat, lon: event.latlng.lng });
            }
        },
    });

    useEffect(() => {
        const container = map.getContainer();
        container.classList.toggle(s.measuring, isActive);
        if (isActive) {
            map.doubleClickZoom.disable();
        } else {
            map.doubleClickZoom.enable();
        }
    }, [map, isActive]);

    if (points.length === 0) {
        return null;
    }

    const positions = points.map((point): [number, number] => {
        return [point.lat, point.lon];
    });
    const lastPoint = points[points.length - 1];

    return (
        <>
            <Polyline
                positions={positions}
                interactive={false}
                pathOptions={{ color: '#111827', weight: 3, dashArray: '8 6' }}
            />
            {points.map((point, index) => {
                return (
                    <CircleMarker
                        key={`vertex-${index}`}
                        center={[point.lat, point.lon]}
                        radius={4}
                        interactive={false}
                        pathOptions={{ color: '#111827', weight: 2, fillColor: '#ffffff', fillOpacity: 1 }}
                    />
                );
            })}
            {points.length > 2 &&
                points.slice(1).map((point, index) => {
                    const previous = points[index];
                    return (
                        <Marker
                            key={`segment-${index}`}
                            position={[(previous.lat + point.lat) / 2, (previous.lon + point.lon) / 2]}
                            interactive={false}
                            icon={labelIcon(formatKm(haversineKm(previous, point)), false)}
                        />
                    );
                })}
            {points.length > 1 && (
                <Marker
                    position={[lastPoint.lat, lastPoint.lon]}
                    interactive={false}
                    icon={labelIcon(`Разом: ${formatKm(totalKm)}`, true)}
                />
            )}
        </>
    );
};

export default RulerLayer;
