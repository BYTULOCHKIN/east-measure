import type { Kust, Manager, StructureModel } from '@/lib/structure/types';
import type { RoadRoute } from '@/services/osrm/types';
import type { MapView } from '../../hooks/usePersistedMapView';
import type { RulerState } from '../../hooks/useRuler';
import type { LineMode } from '../../types';
import L from 'leaflet';
import {
    CircleMarker,
    MapContainer,
    Marker,
    Pane,
    Polygon,
    Polyline,
    TileLayer,
    Tooltip,
    useMapEvents,
} from 'react-leaflet';
import { OFFICE } from '@/lib/structure/constants';
import { haversineKm } from '@/lib/utils/geo';
import { formatInt, formatKm } from '../../utils/format';
import RulerLayer from '../RulerLayer';
import s from './style.module.css';

import 'leaflet/dist/leaflet.css';

interface StructureMapProps {
    model: StructureModel;
    routes: ReadonlyMap<number, RoadRoute>;
    lineMode: LineMode;
    selectedManagerId: string | null;
    movedKustNumbers: ReadonlySet<number>;
    ruler: RulerState;
    initialView: MapView;
    onViewChange: (_view: MapView) => void;
}

/** Порядок шарів (overlayPane Leaflet = 400): контури < лінії < населені пункти < маркери кущів. */
const PANES = {
    kustAreas: { name: 'kustAreas', zIndex: 350 },
    officeLines: { name: 'officeLines', zIndex: 370 },
    settlements: { name: 'settlements', zIndex: 390 },
} as const;

const officeIcon = L.divIcon({
    className: s.officeIcon,
    html: '<span>★</span>',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
});

const kustLabelIcon = (kust: Kust) => {
    return L.divIcon({
        className: s.kustLabel,
        html: `<span>${kust.number} · ${kust.name}</span>`,
        iconSize: undefined,
        iconAnchor: [-11, 9],
    });
};

const ViewSync: React.FC<{ onViewChange: (_view: MapView) => void }> = ({ onViewChange }) => {
    const map = useMapEvents({
        moveend() {
            const center = map.getCenter();
            onViewChange({ center: [center.lat, center.lng], zoom: map.getZoom() });
        },
    });
    return null;
};

const StructureMap: React.FC<StructureMapProps> = ({
    model,
    routes,
    lineMode,
    selectedManagerId,
    movedKustNumbers,
    ruler,
    initialView,
    onViewChange,
}) => {
    const managersById = new Map(
        model.managers.map((manager): [string, Manager] => {
            return [manager.id, manager];
        })
    );

    const isDimmed = (kust: Kust) => {
        return selectedManagerId !== null && kust.managerId !== selectedManagerId;
    };

    const snapToPoint = (lat: number, lon: number) => {
        if (ruler.isActive) {
            ruler.addPoint({ lat, lon });
        }
    };

    return (
        <MapContainer center={initialView.center} zoom={initialView.zoom} preferCanvas className={s.map}>
            <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <ViewSync onViewChange={onViewChange} />

            <Pane name={PANES.kustAreas.name} style={{ zIndex: PANES.kustAreas.zIndex }} />
            <Pane name={PANES.officeLines.name} style={{ zIndex: PANES.officeLines.zIndex }} />
            <Pane name={PANES.settlements.name} style={{ zIndex: PANES.settlements.zIndex }} />

            {model.kusts.map((kust) => {
                if (kust.outline.length < 3) {
                    return null;
                }
                const color = managersById.get(kust.managerId)?.color;
                const dimmed = isDimmed(kust);
                return (
                    <Polygon
                        key={`area-${kust.number}`}
                        pane={PANES.kustAreas.name}
                        positions={kust.outline.map((point): [number, number] => {
                            return [point.lat, point.lon];
                        })}
                        interactive={false}
                        pathOptions={{
                            color,
                            weight: 2,
                            opacity: dimmed ? 0.12 : 0.9,
                            fillColor: color,
                            fillOpacity: dimmed ? 0.03 : 0.2,
                            lineJoin: 'round',
                        }}
                    />
                );
            })}

            {lineMode !== 'hidden' &&
                model.kusts.map((kust) => {
                    const route = lineMode === 'road' ? routes.get(kust.number) : undefined;
                    const positions: [number, number][] = route
                        ? route.path
                        : [
                              [OFFICE.lat, OFFICE.lon],
                              [kust.centroid.lat, kust.centroid.lon],
                          ];
                    return (
                        <Polyline
                            key={`line-${kust.number}-${lineMode}-${route ? 'road' : 'straight'}`}
                            positions={positions}
                            pane={PANES.officeLines.name}
                            interactive={false}
                            pathOptions={{
                                color: managersById.get(kust.managerId)?.color,
                                weight: 2.5,
                                opacity: isDimmed(kust) ? 0.08 : 0.65,
                                dashArray: lineMode === 'road' && !route ? '6 6' : undefined,
                            }}
                        />
                    );
                })}

            {model.kusts.flatMap((kust) => {
                const color = managersById.get(kust.managerId)?.color;
                const dimmed = isDimmed(kust);
                return kust.settlements.map((settlement) => {
                    return (
                        <CircleMarker
                            key={`settlement-${settlement.cityId}`}
                            center={[settlement.lat, settlement.lon]}
                            pane={PANES.settlements.name}
                            radius={3.5}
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
            })}

            {model.kusts.map((kust) => {
                if (!movedKustNumbers.has(kust.number)) {
                    return null;
                }
                return (
                    <CircleMarker
                        key={`moved-${kust.number}`}
                        center={[kust.centroid.lat, kust.centroid.lon]}
                        radius={14}
                        interactive={false}
                        pathOptions={{
                            color: '#111827',
                            weight: 2,
                            dashArray: '4 3',
                            fill: false,
                            opacity: isDimmed(kust) ? 0.2 : 1,
                        }}
                    />
                );
            })}

            {model.kusts.map((kust) => {
                const manager = managersById.get(kust.managerId);
                const dimmed = isDimmed(kust);
                const straightKm = haversineKm(OFFICE, kust.centroid);
                const route = routes.get(kust.number);
                return (
                    <CircleMarker
                        key={`kust-${kust.number}`}
                        center={[kust.centroid.lat, kust.centroid.lon]}
                        radius={8}
                        bubblingMouseEvents={false}
                        pathOptions={{
                            color: '#ffffff',
                            weight: 2,
                            fillColor: manager?.color,
                            fillOpacity: dimmed ? 0.2 : 1,
                            opacity: dimmed ? 0.3 : 1,
                        }}
                        eventHandlers={{
                            click() {
                                snapToPoint(kust.centroid.lat, kust.centroid.lon);
                            },
                        }}
                    >
                        <Tooltip direction="top" offset={[0, -8]}>
                            <div className={s.tooltip}>
                                <strong>
                                    Кущ «{kust.name}» · № {kust.number}
                                </strong>
                                <span>
                                    {manager?.name} · {manager?.subdivisionName}
                                </span>
                                {kust.sectionLabel && <span>{kust.sectionLabel}</span>}
                                <span>АБ: {formatInt(kust.ab)}</span>
                                <span>
                                    Населених пунктів: {kust.settlements.length + kust.missingCoordsCount}
                                    {kust.missingCoordsCount > 0 && ` (${kust.missingCoordsCount} без координат)`}
                                </span>
                                <span>
                                    До офісу: {route ? formatKm(route.distanceKm) : '—'} дорогами ·{' '}
                                    {formatKm(straightKm)} по прямій
                                </span>
                                {movedKustNumbers.has(kust.number) && <em>Змінює відповідального в новій структурі</em>}
                            </div>
                        </Tooltip>
                    </CircleMarker>
                );
            })}

            {model.kusts.map((kust) => {
                return (
                    <Marker
                        key={`label-${kust.number}`}
                        position={[kust.centroid.lat, kust.centroid.lon]}
                        icon={kustLabelIcon(kust)}
                        interactive={false}
                        opacity={isDimmed(kust) ? 0.35 : 1}
                    />
                );
            })}

            <Marker
                position={[OFFICE.lat, OFFICE.lon]}
                icon={officeIcon}
                zIndexOffset={1000}
                eventHandlers={{
                    click() {
                        snapToPoint(OFFICE.lat, OFFICE.lon);
                    },
                }}
            >
                <Tooltip direction="top" offset={[0, -14]}>
                    <div className={s.tooltip}>
                        <strong>{OFFICE.title}</strong>
                        <span>{OFFICE.address}</span>
                    </div>
                </Tooltip>
            </Marker>

            <RulerLayer ruler={ruler} />
        </MapContainer>
    );
};

export default StructureMap;
