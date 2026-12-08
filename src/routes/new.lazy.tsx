import { createLazyFileRoute } from '@tanstack/react-router';
import NewStructure from '@/modules/NewStructure';

export const Route = createLazyFileRoute('/new')({
    component: NewStructure,
});
