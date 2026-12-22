import { createFileRoute } from '@tanstack/react-router';
import { PackageStep } from '../features/onboarding/components/PackageStep';

export const Route = createFileRoute('/onboarding/package')({ component: PackageStep });
