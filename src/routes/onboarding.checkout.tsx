import { createFileRoute } from '@tanstack/react-router';
import { CheckoutStep } from '../features/onboarding/components/CheckoutStep';

export const Route = createFileRoute('/onboarding/checkout')({ component: CheckoutStep });
