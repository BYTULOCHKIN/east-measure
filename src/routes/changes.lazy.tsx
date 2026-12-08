import { createLazyFileRoute } from '@tanstack/react-router';
import Changes from '@/modules/Changes';

export const Route = createLazyFileRoute('/changes')({
    component: Changes,
});
