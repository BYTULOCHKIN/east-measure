import type { GroupStats, MovedKust, StructureStats } from '@/lib/structure/structureStats';
import type { Manager } from '@/lib/structure/types';
import type { RoadRoutesState } from '../../hooks/useRoadRoutes';
import type { LineMode } from '../../types';
import type { FormattedDelta } from '../../utils/format';
import clsx from 'clsx';
import { diffGroupStats } from '@/lib/structure/structureStats';
import { formatDelta, formatInt, formatKm } from '../../utils/format';
import s from './style.module.css';

interface StatsPanelProps {
    managers: Manager[];
    stats: StructureStats;
    /** Статистика старої структури — для показу різниці на вкладці «Нова». */
    baselineStats: StructureStats | null;
    movedKusts: MovedKust[];
    allManagers: ReadonlyMap<string, Manager>;
    warnings: string[];
    roadRoutes: RoadRoutesState;
    lineMode: LineMode;
    onLineModeChange: (_mode: LineMode) => void;
    selectedManagerId: string | null;
    onSelectManager: (_managerId: string | null) => void;
}

const LINE_MODES: { value: LineMode; label: string }[] = [
    { value: 'road', label: 'Дорогами' },
    { value: 'straight', label: 'По прямій' },
    { value: 'hidden', label: 'Сховати' },
];

const Delta: React.FC<{ delta: FormattedDelta | null }> = ({ delta }) => {
    if (!delta) {
        return null;
    }
    return <span className={clsx(s.delta, s[delta.tone])}>{delta.text}</span>;
};

const StatsCells: React.FC<{ stats: GroupStats; baseline: GroupStats | null }> = ({ stats, baseline }) => {
    const delta = baseline ? diffGroupStats(stats, baseline) : null;
    const approx = stats.isApproximate ? '≈ ' : '';
    return (
        <>
            <td>
                {stats.kustCount}
                <Delta delta={delta && formatDelta(delta.kustCount, 'int')} />
            </td>
            <td>
                {formatInt(stats.abTotal)}
                <Delta delta={delta && formatDelta(delta.abTotal, 'int')} />
            </td>
            <td>
                {approx}
                {formatKm(stats.avgRoadKm)}
                <Delta delta={delta && formatDelta(delta.avgRoadKm, 'km', true)} />
            </td>
            <td>
                {formatKm(stats.avgStraightKm)}
                <Delta delta={delta && formatDelta(delta.avgStraightKm, 'km', true)} />
            </td>
            <td>
                {approx}
                {formatKm(stats.maxRoadKm)}
                <Delta delta={delta && formatDelta(delta.maxRoadKm, 'km', true)} />
            </td>
        </>
    );
};

const ManagerTag: React.FC<{ manager: Manager | undefined }> = ({ manager }) => {
    if (!manager) {
        return <span className={s.muted}>—</span>;
    }
    return (
        <span className={s.managerTag}>
            <span className={s.dot} style={{ backgroundColor: manager.color }} />
            {manager.name}
        </span>
    );
};

const StatsPanel: React.FC<StatsPanelProps> = ({
    managers,
    stats,
    baselineStats,
    movedKusts,
    allManagers,
    warnings,
    roadRoutes,
    lineMode,
    onLineModeChange,
    selectedManagerId,
    onSelectManager,
}) => {
    const baselineFor = (managerId: string) => {
        return (
            baselineStats?.managers.find((item) => {
                return item.managerId === managerId;
            }) ?? null
        );
    };

    const toggleManager = (managerId: string) => {
        onSelectManager(selectedManagerId === managerId ? null : managerId);
    };

    return (
        <aside className={s.panel}>
            <section className={s.section}>
                <h2 className={s.heading}>Відстань від офісу до кущів</h2>
                <table className={s.table}>
                    <thead>
                        <tr>
                            <th>Відповідальний</th>
                            <th>Кущів</th>
                            <th>АБ</th>
                            <th>Сер. дорогами</th>
                            <th>Сер. по прямій</th>
                            <th>Макс. дорогами</th>
                        </tr>
                    </thead>
                    <tbody>
                        {stats.managers.map((managerStats) => {
                            const manager = managers.find((item) => {
                                return item.id === managerStats.managerId;
                            });
                            const isSelected = selectedManagerId === managerStats.managerId;
                            return (
                                <tr
                                    key={managerStats.managerId}
                                    className={clsx(
                                        s.row,
                                        isSelected && s.selected,
                                        selectedManagerId && !isSelected && s.dimmed
                                    )}
                                    tabIndex={0}
                                    aria-pressed={isSelected}
                                    onClick={() => {
                                        toggleManager(managerStats.managerId);
                                    }}
                                    onKeyDown={(event) => {
                                        if (event.key === 'Enter' || event.key === ' ') {
                                            event.preventDefault();
                                            toggleManager(managerStats.managerId);
                                        }
                                    }}
                                >
                                    <td>
                                        <ManagerTag manager={manager} />
                                        <span className={s.subdivision}>{manager?.subdivisionName}</span>
                                    </td>
                                    <StatsCells stats={managerStats} baseline={baselineFor(managerStats.managerId)} />
                                </tr>
                            );
                        })}
                    </tbody>
                    <tfoot>
                        <tr>
                            <td>Разом по управлінню</td>
                            <StatsCells stats={stats.total} baseline={baselineStats?.total ?? null} />
                        </tr>
                    </tfoot>
                </table>
                <p className={s.hint}>
                    Клік по рядку підсвічує кущі відповідального на карті.
                    {baselineStats && ' ▲/▼ — зміна відносно старої структури.'}
                </p>
                <p className={s.hint}>
                    {roadRoutes.isLoading &&
                        `Завантаження дорожніх маршрутів: ${roadRoutes.loadedCount} / ${roadRoutes.total}… `}
                    {roadRoutes.failedCount > 0 &&
                        `Для ${roadRoutes.failedCount} кущ(ів) маршрут OSRM недоступний — використано відстань по прямій. `}
                    {stats.total.isApproximate && '«≈» — значення частково по прямій.'}
                </p>
            </section>

            <section className={s.section}>
                <h2 className={s.heading}>Лінії від офісу</h2>
                <div className={s.segmented} role="radiogroup" aria-label="Лінії від офісу">
                    {LINE_MODES.map((mode) => {
                        return (
                            <button
                                key={mode.value}
                                type="button"
                                role="radio"
                                aria-checked={lineMode === mode.value}
                                className={clsx(s.segment, lineMode === mode.value && s.segmentActive)}
                                onClick={() => {
                                    onLineModeChange(mode.value);
                                }}
                            >
                                {mode.label}
                            </button>
                        );
                    })}
                </div>
            </section>

            <section className={s.section}>
                <h2 className={s.heading}>Кущі, що змінюють відповідального ({movedKusts.length})</h2>
                {movedKusts.length === 0 ? (
                    <p className={s.muted}>Змін немає.</p>
                ) : (
                    <ul className={s.movedList}>
                        {movedKusts.map((kust) => {
                            return (
                                <li key={kust.number}>
                                    <span className={s.movedName}>
                                        № {kust.number} {kust.name}
                                    </span>
                                    <span className={s.movedPath}>
                                        <ManagerTag
                                            manager={
                                                kust.fromManagerId ? allManagers.get(kust.fromManagerId) : undefined
                                            }
                                        />
                                        →
                                        <ManagerTag
                                            manager={kust.toManagerId ? allManagers.get(kust.toManagerId) : undefined}
                                        />
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                )}
                <p className={s.hint}>На карті такі кущі обведені пунктиром.</p>
            </section>

            {warnings.length > 0 && (
                <section className={s.section}>
                    <details>
                        <summary className={s.heading}>Зіставлення таблиці з API ({warnings.length})</summary>
                        <ul className={s.warnings}>
                            {warnings.map((warning) => {
                                return <li key={warning}>{warning}</li>;
                            })}
                        </ul>
                    </details>
                </section>
            )}
        </aside>
    );
};

export default StatsPanel;
