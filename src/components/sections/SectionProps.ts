import { InvitationData } from "@/lib/types/invitation-data";

export interface SectionProps {
  data: InvitationData;
  variant?: string;
  guestName?: string;
  guestAddress?: string;
  guestToken?: string;
  guestQuota?: number;
  showQr?: boolean;
  embedded?: boolean;
  onOpenInvitation?: () => void;
}
