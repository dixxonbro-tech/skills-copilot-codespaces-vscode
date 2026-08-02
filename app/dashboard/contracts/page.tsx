// app/dashboard/contracts/page.tsx — redirects to unified Documents hub
import { redirect } from 'next/navigation';

export default function ContractsRedirect() {
  redirect('/dashboard/documents');
}
