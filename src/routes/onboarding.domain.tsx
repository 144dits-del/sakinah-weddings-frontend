import { createFileRoute } from '@tanstack/react-router';
import { DomainStep } from '../features/onboarding/components/DomainStep';

export const Route = createFileRoute('/onboarding/domain')({ component: DomainStep });
