import type { StructureVariant } from '@/lib/structure/data';

export type LineMode = 'road' | 'straight' | 'hidden';

export interface StructureViewProps {
    variant: StructureVariant;
}
