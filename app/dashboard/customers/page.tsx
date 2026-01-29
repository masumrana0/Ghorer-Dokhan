import { prisma } from "@/lib/prisma";
import { LedgerEntryType } from "@/app/generated/prisma/enums";
import { Customer } from "@/interface";
import CustomersPage from "@/components/customers/customers-page";

export const dynamic = "force-dynamic";

const getCustomersWithTotals = async (): Promise<Customer[]> => {
  const customers = await prisma.customer.findMany({
    orderBy: { createdAt: "desc" },
  });

  if (!customers.length) return [];

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

  const [ledgerGroups, dueTodayGroups, lastEntryGroups] = await Promise.all([
    prisma.ledgerEntry.groupBy({
      by: ["customerId", "type"],
      where: {
        customerId: { in: customers.map((c) => c.id) },
      },
      _sum: { amount: true },
    }),
    prisma.ledgerEntry.groupBy({
      by: ["customerId"],
      where: {
        customerId: { in: customers.map((c) => c.id) },
        type: LedgerEntryType.DUE,
        entryDate: {
          gte: todayStart,
          lte: todayEnd,
        },
      },
      _count: { _all: true },
    }),
    prisma.ledgerEntry.groupBy({
      by: ["customerId"],
      where: {
        customerId: { in: customers.map((c) => c.id) },
        type: {
          in: [LedgerEntryType.DUE, LedgerEntryType.DEPOSIT],
        },
      },
      _max: { entryDate: true },
    }),
  ]);

  const totalsByCustomer = new Map<
    string,
    {
      totalDue: number;
      totalDeposit: number;
      totalAdjustments: number;
      outstanding: number;
    }
  >();

  const dueTodaySet = new Set(dueTodayGroups.map((item) => item.customerId));
  const lastEntryMap = new Map(
    lastEntryGroups.map((item) => [item.customerId, item._max.entryDate || null]),
  );

  for (const group of ledgerGroups) {
    const current = totalsByCustomer.get(group.customerId) || {
      totalDue: 0,
      totalDeposit: 0,
      totalAdjustments: 0,
      outstanding: 0,
    };

    const amount = Number(group._sum.amount || 0);

    if (group.type === LedgerEntryType.DUE) {
      current.totalDue += amount;
    }

    if (group.type === LedgerEntryType.DEPOSIT) {
      current.totalDeposit += amount;
    }

    if (group.type === LedgerEntryType.ADJUSTMENT) {
      current.totalAdjustments += amount;
    }

    current.outstanding = Math.max(
      current.totalDue - current.totalDeposit - current.totalAdjustments,
      0,
    );
    totalsByCustomer.set(group.customerId, current);
  }

  return customers
    .map((customer) => {
      const totals =
        totalsByCustomer.get(customer.id) ||
        ({
          totalDue: 0,
          totalDeposit: 0,
          totalAdjustments: 0,
          outstanding: 0,
        } as const);

      return {
        ...customer,
        totals,
        meta: {
          hasDueToday: dueTodaySet.has(customer.id),
          hasAdvancePayment:
            totals.totalDeposit + totals.totalAdjustments > totals.totalDue,
          lastEntryDate: lastEntryMap.get(customer.id) || null,
        },
      };
    })
    .sort((a, b) => (b.totals?.outstanding || 0) - (a.totals?.outstanding || 0));
};

export default async function CustomersPageServer() {
  const customers = await getCustomersWithTotals();
  return <CustomersPage initialCustomers={customers} />;
}
