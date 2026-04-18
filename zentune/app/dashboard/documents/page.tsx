import { ContractBuilder } from '../../../components/documents/ContractBuilder';

export default function DocumentsDashboardPage() {
  return (
    <div className="flex flex-col h-full bg-[#0a0a0a]">
      {/* Header handled by the Builder itself or we can add a wrapper if needed */}
      <ContractBuilder />
    </div>
  );
}
