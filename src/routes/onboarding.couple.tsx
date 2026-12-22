import { createFileRoute } from '@tanstack/react-router';
import { CoupleStep } from '../features/onboarding/components/CoupleStep';

export const Route = createFileRoute('/onboarding/couple')({ component: CoupleStep });
