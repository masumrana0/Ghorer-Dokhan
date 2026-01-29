import { prisma } from "@/lib/prisma";
import { ApiErrors } from "@/app/(backend)/_core/errors/api-error";
import { requireAuth } from "@/app/(backend)/_core/error-handler/auth";
import { LedgerEntryType, countryEnum } from "@/app/generated/prisma/enums";

const createCustomer = async (req: Request) => {
  await requireAuth();
  const body = await req.json();

  if (!prisma.customer) {
    throw ApiErrors.InternalServerError(
      "Customer model is unavailable. Run npm run db:generate and restart the server.",
    );
  }

  if (!body?.name) {
    throw ApiErrors.BadRequest("Customer name is required");
  }

  if (!body?.country) {
    throw ApiErrors.BadRequest("Country is required");
  }

  const mappedCountry = countryEnum[body.country as keyof typeof countryEnum];
  if (!mappedCountry) {
    throw ApiErrors.BadRequest("Invalid country selection");
  }

  const customer = await prisma.customer.create({
    data: {
      name: body.name,
      phone: body.phone || null,
      whatsappNumber: body.whatsappNumber || null,
      country: mappedCountry,
      address: body.address || null,
    },
  });

  return customer;
};

const getAllCustomers = async () => {
  await requireAuth();

  const customers = await prisma.customer.findMany({
    orderBy: { createdAt: "desc" },
  });

  if (!customers.length) return [];

  const ledgerGroups = await prisma.ledgerEntry.groupBy({
    by: ["customerId", "type"],
    where: {
      customerId: { in: customers.map((c) => c.id) },
    },
    _sum: { amount: true },
  });

  const totalsByCustomer = new Map<
    string,
    {
      totalDue: number;
      totalDeposit: number;
      totalAdjustments: number;
      outstanding: number;
    }
  >();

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

  return customers.map((customer) => ({
    ...customer,
    totals: totalsByCustomer.get(customer.id) || {
      totalDue: 0,
      totalDeposit: 0,
      totalAdjustments: 0,
      outstanding: 0,
    },
  }));
};

const getCustomerProfile = async (customerId: string) => {
  await requireAuth();

  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
  });

  if (!customer) {
    throw ApiErrors.NotFound("Customer not found");
  }

  const entries = await prisma.ledgerEntry.findMany({
    where: { customerId },
    orderBy: { entryDate: "desc" },
  });

  const serializedEntries = entries.map((entry) => ({
    ...entry,
    amount: Number(entry.amount),
  }));

  const now = new Date();
  const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const lastMonthEntries = serializedEntries.filter(
    (entry) => entry.entryDate >= last30Days && entry.entryDate <= now,
  );

  const totalDue = serializedEntries
    .filter((entry) => entry.type === LedgerEntryType.DUE)
    .reduce((sum, entry) => sum + Number(entry.amount), 0);

  const totalDeposit = serializedEntries
    .filter((entry) => entry.type === LedgerEntryType.DEPOSIT)
    .reduce((sum, entry) => sum + Number(entry.amount), 0);

  const totalAdjustments = serializedEntries
    .filter((entry) => entry.type === LedgerEntryType.ADJUSTMENT)
    .reduce((sum, entry) => sum + Number(entry.amount), 0);

  return {
    customer,
    totals: {
      totalDue,
      totalDeposit,
      totalAdjustments,
      outstanding: Math.max(totalDue - totalDeposit - totalAdjustments, 0),
    },
    entries: serializedEntries,
    lastMonthEntries,
  };
};

const updateCustomer = async (req: Request, customerId: string) => {
  await requireAuth();
  const body = await req.json();

  const isExist = await prisma.customer.findUnique({
    where: { id: customerId },
  });

  if (!isExist) {
    throw ApiErrors.NotFound("Customer not found");
  }

  const updated = await prisma.customer.update({
    where: { id: customerId },
    data: {
      name: body.name ?? isExist.name,
      phone: body.phone ?? isExist.phone,
      whatsappNumber: body.whatsappNumber ?? isExist.whatsappNumber,
      email: body.email ?? isExist.email,
      address: body.address ?? isExist.address,
    },
  });

  return updated;
};

const deleteCustomer = async (customerId: string) => {
  await requireAuth();

  const isExist = await prisma.customer.findUnique({
    where: { id: customerId },
  });

  if (!isExist) {
    throw ApiErrors.NotFound("Customer not found");
  }

  await prisma.customer.delete({ where: { id: customerId } });
  return null;
};

export const CustomerService = {
  createCustomer,
  getAllCustomers,
  getCustomerProfile,
  updateCustomer,
  deleteCustomer,
};
