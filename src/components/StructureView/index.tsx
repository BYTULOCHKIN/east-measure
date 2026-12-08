import type { Manager } from '@/lib/structure/types';
import type { LineMode, StructureViewProps } from './types';
import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import clsx from 'clsx';
import { OFFICE } from '@/lib/structure/constants';
import {
    CHANGES_FIT_POINTS,
    CHANGES_MODEL,
    MANAGER_OUTLINES,
    MOVED_KUST_NUMBERS,
    MOVED_KUSTS,
    PREVIOUS_MANAGER_BY_KUST,
    STRUCTURES,
} from '@/lib/structure/data';
import { computeStructureStats } from '@/lib/structure/structureStats';
import { formatKm } from './utils/format';
import { usePersistedMapView } from './hooks/usePersistedMapView';
import { useRoadRoutes } from './hooks/useRoadRoutes';
import { useRuler } from './hooks/useRuler';
import ChangesPanel from './components/ChangesPanel';
import StatsPanel from './components/StatsPanel';
import StructureMap from './components/StructureMap';
import s from './style.module.css';

const TABS = [
    { to: '/old', label: 'Стара структура' },
    { to: '/new', label: 'Нова структура' },
    { to: '/changes', label: 'Зміни' },
] as const;

const NO_KUSTS = new Set<number>();

const ALL_MANAGERS = new Map(
    [...STRUCTURES.old.managers, ...STRUCTURES.new.managers].map((manager): [string, Manager] => {
        return [manager.id, manager];
    })
);

const StructureView: React.FC<StructureViewProps> = ({ variant }) => {
    const isChanges = variant === 'changes';
    const model = isChanges ? CHANGES_MODEL : STRUCTURES[variant];
    const roadRoutes = useRoadRoutes();
    const ruler = useRuler();
    const { initialView, saveView } = usePersistedMapView();
    const [lineMode, setLineMode] = useState<LineMode>('road');
    const [selectedManagerId, setSelectedManagerId] = useState<string | null>(null);

    const oldStats = computeStructureStats(STRUCTURES.old, OFFICE, roadRoutes.distances);
    const newStats = computeStructureStats(STRUCTURES.new, OFFICE, roadRoutes.distances);

    return (
        <div className={s.layout}>
            <header className={s.header}>
                <h1 className={s.title}>Східне управління · порівняння структур</h1>
                <nav className={s.tabs}>
                    {TABS.map((tab) => {
                        return (
                            <Link key={tab.to} to={tab.to} className={s.tab} activeProps={{ className: s.tabActive }}>
                                {tab.label}
                            </Link>
                        );
                    })}
                </nav>
                <ul className={s.legend}>
                    {model.managers.map((manager) => {
                        return (
                            <li key={manager.id}>
                                <span className={s.dot} style={{ backgroundColor: manager.color }} />
                                {manager.name}
                            </li>
                        );
                    })}
                    <li>
                        <span className={s.officeDot}>
                            <svg viewBox="0 0 24 24" width="10" height="10" aria-hidden="true">
                                <path
                                    fill="currentColor"
                                    d="M12 2.5l2.82 5.95 6.53.78-4.82 4.48 1.27 6.45L12 16.98l-5.8 3.18 1.27-6.45-4.82-4.48 6.53-.78z"
                                />
                            </svg>
                        </span>
                        {OFFICE.address}
                    </li>
                </ul>
            </header>

            <div className={s.mapArea}>
                <StructureMap
                    model={model}
                    managerOutlines={MANAGER_OUTLINES[variant]}
                    routes={roadRoutes.routes}
                    lineMode={lineMode}
                    selectedManagerId={selectedManagerId}
                    movedKustNumbers={isChanges ? NO_KUSTS : MOVED_KUST_NUMBERS}
                    previousManagerByKust={isChanges ? PREVIOUS_MANAGER_BY_KUST : undefined}
                    ruler={ruler}
                    initialView={initialView}
                    fitToPoints={isChanges ? CHANGES_FIT_POINTS : undefined}
                    onViewChange={saveView}
                />
                <div className={s.rulerControl}>
                    <button
                        type="button"
                        className={clsx(s.rulerButton, ruler.isActive && s.rulerButtonActive)}
                        aria-pressed={ruler.isActive}
                        onClick={ruler.toggle}
                    >
                        📏 {ruler.isActive ? 'Вимкнути лінійку' : 'Лінійка'}
                    </button>
                    {ruler.isActive && (
                        <div className={s.rulerInfo}>
                            {ruler.points.length < 2
                                ? 'Клікайте по карті, щоб додати точки. Клік по кущу чи офісу прилипає до нього.'
                                : `Відстань по прямій: ${formatKm(ruler.totalKm)}`}
                            <span className={s.rulerHint}>Esc — очистити</span>
                        </div>
                    )}
                </div>
            </div>

            {isChanges ? (
                <ChangesPanel
                    changes={CHANGES_MODEL}
                    previousManagerByKust={PREVIOUS_MANAGER_BY_KUST}
                    allManagers={ALL_MANAGERS}
                    oldStats={oldStats}
                    newStats={newStats}
                    roadRoutes={roadRoutes}
                    lineMode={lineMode}
                    onLineModeChange={setLineMode}
                />
            ) : (
                <StatsPanel
                    managers={model.managers}
                    stats={variant === 'new' ? newStats : oldStats}
                    baselineStats={variant === 'new' ? oldStats : null}
                    movedKusts={MOVED_KUSTS}
                    allManagers={ALL_MANAGERS}
                    warnings={model.warnings}
                    roadRoutes={roadRoutes}
                    lineMode={lineMode}
                    onLineModeChange={setLineMode}
                    selectedManagerId={selectedManagerId}
                    onSelectManager={setSelectedManagerId}
                />
            )}
        </div>
    );
};

export default StructureView;
