import type { LineMode } from '../../types';
import clsx from 'clsx';
import s from './style.module.css';

interface LineModeSwitchProps {
    value: LineMode;
    onChange: (_mode: LineMode) => void;
}

const LINE_MODES: { value: LineMode; label: string }[] = [
    { value: 'road', label: 'Дорогами' },
    { value: 'straight', label: 'По прямій' },
    { value: 'hidden', label: 'Сховати' },
];

/** Перемикач вигляду ліній від офісу до кущів. */
const LineModeSwitch: React.FC<LineModeSwitchProps> = ({ value, onChange }) => {
    return (
        <div className={s.segmented} role="radiogroup" aria-label="Лінії від офісу">
            {LINE_MODES.map((mode) => {
                return (
                    <button
                        key={mode.value}
                        type="button"
                        role="radio"
                        aria-checked={value === mode.value}
                        className={clsx(s.segment, value === mode.value && s.segmentActive)}
                        onClick={() => {
                            onChange(mode.value);
                        }}
                    >
                        {mode.label}
                    </button>
                );
            })}
        </div>
    );
};

export default LineModeSwitch;
