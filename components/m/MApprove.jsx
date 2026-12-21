'use client';

import P2hApproval from '@/components/P2hApproval';

// Approval lifting di HP: memakai komponen approval P2H yang sama.
export default function MApprove({ id, what, backTo }) {
  return <P2hApproval id={id} mobile endpoint="/api/admin/lifting-approve" what={what} backTo={backTo} />;
}
