import { useState } from 'react';
import { useMap, useMapEvents } from 'react-leaflet';

/** Поточний масштаб карти; використовувати всередині MapContainer. */
export const useMapZoom = () => {
    const map = useMap();
    const [zoom, setZoom] = useState(() => {
        return map.getZoom();
    });

    useMapEvents({
        zoomend() {
            setZoom(map.getZoom());
        },
    });

    return zoom;
};
