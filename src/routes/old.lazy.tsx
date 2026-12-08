import { createLazyFileRoute } from '@tanstack/react-router';
import OldStructure from '@/modules/OldStructure';

export const Route = createLazyFileRoute('/old')({
    component: OldStructure,
});
