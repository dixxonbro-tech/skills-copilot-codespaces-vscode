/**
 * /dashboard/client-portal/layout.tsx
 *
 * Client-portal pages get their own minimal layout — no sidebar, no top nav.
 * The page itself renders a full-screen standalone experience.
 */
export default function ClientPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
