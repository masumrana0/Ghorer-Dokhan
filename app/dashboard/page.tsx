import { prisma } from "@/lib/prisma";
import { LedgerEntryType } from "@/app/generated/prisma/enums";
import { DashboardStats } from "@/interface";
import DashboardPage from "@/components/dashboard/dashboard-page";

export const dynamic = "force-dynamic";

const getDashboardStats = async (): Promise<DashboardStats> => {
  const [ledgerTotals, customers] = await Promise.all([
    prisma.ledgerEntry.groupBy({
      by: ["type"],
      _sum: { amount: true },
    }),
    prisma.customer.findMany({ orderBy: { createdAt: "desc" } }),
  ]);

  let totalSales = 0;
  let totalDeposits = 0;
  let totalAdjustments = 0;

  for (const group of ledgerTotals) {
    const amount = Number(group._sum.amount || 0);
    if (group.type === LedgerEntryType.DUE) totalSales += amount;
    if (group.type === LedgerEntryType.DEPOSIT) totalDeposits += amount;
    if (group.type === LedgerEntryType.ADJUSTMENT) totalAdjustments += amount;
  }

  const customerIds = customers.map((c) => c.id);
  const ledgerGroups = customerIds.length
    ? await prisma.ledgerEntry.groupBy({
        by: ["customerId", "type"],
        where: { customerId: { in: customerIds } },
        _sum: { amount: true },
      })
    : [];

  const totalsByCustomer = new Map<
    string,
    { totalDue: number; totalDeposit: number; totalAdjustments: number; outstanding: number }
  >();

  for (const group of ledgerGroups) {
    const current = totalsByCustomer.get(group.customerId) || {
      totalDue: 0,
      totalDeposit: 0,
      totalAdjustments: 0,
      outstanding: 0,
    };
    const amount = Number(group._sum.amount || 0);
    if (group.type === LedgerEntryType.DUE) current.totalDue += amount;
    if (group.type === LedgerEntryType.DEPOSIT) current.totalDeposit += amount;
    if (group.type === LedgerEntryType.ADJUSTMENT)
      current.totalAdjustments += amount;
    current.outstanding = Math.max(
      current.totalDue - current.totalDeposit - current.totalAdjustments,
      0,
    );
    totalsByCustomer.set(group.customerId, current);
  }

  const topOutstanding = customers
    .map((customer) => ({
      id: customer.id,
      name: customer.name,
      outstanding: totalsByCustomer.get(customer.id)?.outstanding || 0,
    }))
    .filter((item) => item.outstanding > 0)
    .sort((a, b) => b.outstanding - a.outstanding)
    .slice(0, 10);

  return {
    totalSales,
    totalDeposits,
    totalDues: Math.max(totalSales - totalDeposits - totalAdjustments, 0),
    totalAdjustments,
    topOutstanding,
  };
};

export default async function DashboardPageServer() {
  const stats = await getDashboardStats();
  return <DashboardPage stats={stats} />;
}
