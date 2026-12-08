import type { StructureStats } from '@/lib/structure/structureStats';
import type { Manager, StructureModel } from '@/lib/structure/types';
import type { RoadRoutesState } from '../../hooks/useRoadRoutes';
import type { LineMode } from '../../types';
import { OFFICE } from '@/lib/structure/constants';
import { diffGroupStats, getKustDistance } from '@/lib/structure/structureStats';
import { formatDelta, formatInt, formatKm } from '../../utils/format';
import LineModeSwitch from '../LineModeSwitch';
import { Delta, ManagerTag } from '../StatsPanel';
import s from '../StatsPanel/style.module.css';

interface ChangesPanelProps {
    changes: StructureModel;
    previousManagerByKust: ReadonlyMap<number, string>;
    allManagers: ReadonlyMap<string, Manager>;
    oldStats: StructureStats;
    newStats: StructureStats;
    roadRoutes: RoadRoutesState;
    lineMode: LineMode;
    onLineModeChange: (_mode: LineMode) => void;
}

const ChangesPanel: React.FC<ChangesPanelProps> = ({
    changes,
    previousManagerByKust,
    allManagers,
    oldStats,
    newStats,
    roadRoutes,
    lineMode,
    onLineModeChange,
}) => {
    return (
        <aside className={s.panel}>
            <section className={s.section}>
                <h2 className={s.heading}>Кущі, що змінюють відповідального ({changes.kusts.length})</h2>
                {changes.kusts.length === 0 ? (
                    <p className={s.muted}>Змін немає.</p>
                ) : (
                    <table className={s.table}>
                        <thead>
                            <tr>
                                <th>Кущ</th>
                                <th>Було → Стало</th>
                                <th>АБ</th>
                                <th>Дорогами</th>
                                <th>По прямій</th>
                            </tr>
                        </thead>
                        <tbody>
                            {changes.kusts.map((kust) => {
                                const previousId = previousManagerByKust.get(kust.number);
                                const { straightKm, roadKm } = getKustDistance(kust, OFFICE, roadRoutes.distances);
                                return (
                                    <tr key={kust.number}>
                                        <td>
                                            <span className={s.movedName}>{kust.name}</span>
                                            <span className={s.subdivision}>№ {kust.number}</span>
                                        </td>
                                        <td>
                                            <span className={s.movedPath}>
                                                <ManagerTag
                                                    manager={previousId ? allManagers.get(previousId) : undefined}
                                                />
                                                →
                                                <ManagerTag manager={allManagers.get(kust.managerId)} />
                                            </span>
                                        </td>
                                        <td>{formatInt(kust.ab)}</td>
                                        <td>{roadKm === null ? '—' : formatKm(roadKm)}</td>
                                        <td>{formatKm(straightKm)}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
                <p className={s.hint}>
                    На карті заливка — колір нового відповідального, товста пунктирна межа — колір попереднього.
                </p>
            </section>

            <section className={s.section}>
                <h2 className={s.heading}>Вплив на відповідальних</h2>
                <table className={s.table}>
                    <thead>
                        <tr>
                            <th>Відповідальний</th>
                            <th>Кущів</th>
                            <th>АБ</th>
                            <th>Сер. дорогами</th>
                            <th>Сер. по прямій</th>
                        </tr>
                    </thead>
                    <tbody>
                        {newStats.managers.map((next) => {
                            const previous = oldStats.managers.find((item) => {
                                return item.managerId === next.managerId;
                            });
                            if (!previous) {
                                return null;
                            }
                            const delta = diffGroupStats(next, previous);
                            return (
                                <tr key={next.managerId}>
                                    <td>
                                        <ManagerTag manager={allManagers.get(next.managerId)} />
                                    </td>
                                    <td>
                                        {previous.kustCount} → {next.kustCount}
                                        <Delta delta={formatDelta(delta.kustCount, 'int')} />
                                    </td>
                                    <td>
                                        {formatInt(next.abTotal)}
                                        <Delta delta={formatDelta(delta.abTotal, 'int')} />
                                    </td>
                                    <td>
                                        {formatKm(next.avgRoadKm)}
                                        <Delta delta={formatDelta(delta.avgRoadKm, 'km', true)} />
                                    </td>
                                    <td>
                                        {formatKm(next.avgStraightKm)}
                                        <Delta delta={formatDelta(delta.avgStraightKm, 'km', true)} />
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                <p className={s.hint}>
                    Значення нової структури; ▲/▼ — зміна відносно старої.
                    {roadRoutes.isLoading &&
                        ` Завантаження дорожніх маршрутів: ${roadRoutes.loadedCount} / ${roadRoutes.total}…`}
                </p>
            </section>

            <section className={s.section}>
                <h2 className={s.heading}>Лінії від офісу</h2>
                <LineModeSwitch value={lineMode} onChange={onLineModeChange} />
            </section>
        </aside>
    );
};

export default ChangesPanel;
