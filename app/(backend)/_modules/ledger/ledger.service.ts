import { prisma } from "@/lib/prisma";
import { ApiErrors } from "@/app/(backend)/_core/errors/api-error";
import { Auth } from "@/app/(backend)/_core/error-handler/auth";
import { LedgerEntryType } from "@/app/generated/prisma/enums";
import { sendWhatsAppMessage } from "@/app/(backend)/_core/helper/send-whatsapp";

const auth = Auth.getInstance();

const getDayLabel = (date: Date) =>
  date.toLocaleDateString("en-US", { weekday: "long" });

const addDue = async (req: Request) => {
  const user = await auth.requireAuth();
  const body = await req.json();

  if (!body?.customerId || !body?.productName || body?.amount === undefined) {
    throw ApiErrors.BadRequest(
      "Customer, product name, and amount are required"
    );
  }

  if (Number(body.amount) <= 0) {
    throw ApiErrors.BadRequest("Amount must be greater than 0");
  }

  const customer = await prisma.customer.findUnique({
    where: { id: body.customerId },
  });

  if (!customer) {
    throw ApiErrors.NotFound("Customer not found");
  }

  const entryDate = new Date();
  const entry = await prisma.ledgerEntry.create({
    data: {
      customerId: customer.id,
      type: LedgerEntryType.DUE,
      productName: body.productName,
      amount: Number(body.amount),
      note: body.note || null,
      entryDay: getDayLabel(entryDate),
      entryDate,
      recordedById: user?.id ?? null,
    },
  });

  const totals = await getCustomerTotals(customer.id);

  const serializedEntry = { ...entry, amount: Number(entry.amount) };

  if (customer.whatsappNumber || customer.phone) {
    await sendWhatsAppMessage({
      to: customer.whatsappNumber || customer.phone,
      message: `New due added: ${body.productName} - ${body.amount}. Total due: ${totals.totalDue}.`,
    });
  }

  return { entry: serializedEntry, totals };
};

const addDeposit = async (req: Request) => {
  const user = await auth.requireAuth();
  const body = await req.json();

  if (!body?.customerId || body?.amount === undefined) {
    throw ApiErrors.BadRequest("Customer and amount are required");
  }

  if (Number(body.amount) <= 0) {
    throw ApiErrors.BadRequest("Amount must be greater than 0");
  }

  const customer = await prisma.customer.findUnique({
    where: { id: body.customerId },
  });

  if (!customer) {
    throw ApiErrors.NotFound("Customer not found");
  }

  const entryDate = new Date();
  const entry = await prisma.ledgerEntry.create({
    data: {
      customerId: customer.id,
      type: LedgerEntryType.DEPOSIT,
      productName: body.productName || "Deposit",
      amount: Number(body.amount),
      note: body.note || null,
      entryDay: getDayLabel(entryDate),
      entryDate,
      recordedById: user?.id ?? null,
    },
  });

  const totals = await getCustomerTotals(customer.id);

  const serializedEntry = { ...entry, amount: Number(entry.amount) };

  if (customer.whatsappNumber || customer.phone) {
    await sendWhatsAppMessage({
      to: customer.whatsappNumber || customer.phone,
      message: `Deposit received: ${body.amount}. Total deposited: ${totals.totalDeposit}. Remaining due: ${totals.outstanding}.`,
    });
  }

  return { entry: serializedEntry, totals };
};

const addAdjustment = async (req: Request) => {
  const user = await auth.requireAuth();
  const body = await req.json();

  if (!body?.customerId || body?.amount === undefined) {
    throw ApiErrors.BadRequest("Customer and amount are required");
  }

  if (Number(body.amount) <= 0) {
    throw ApiErrors.BadRequest("Amount must be greater than 0");
  }

  const customer = await prisma.customer.findUnique({
    where: { id: body.customerId },
  });

  if (!customer) {
    throw ApiErrors.NotFound("Customer not found");
  }

  const entryDate = new Date();
  const entry = await prisma.ledgerEntry.create({
    data: {
      customerId: customer.id,
      type: LedgerEntryType.ADJUSTMENT,
      productName: body.productName || "Adjustment",
      amount: Number(body.amount),
      note: body.note || null,
      entryDay: getDayLabel(entryDate),
      entryDate,
      recordedById: user?.id ?? null,
    },
  });

  const totals = await getCustomerTotals(customer.id);
  const serializedEntry = { ...entry, amount: Number(entry.amount) };

  return { entry: serializedEntry, totals };
};

const getCustomerLedger = async (req: Request, customerId: string) => {
  await auth.requireAuth();

  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
  });

  if (!customer) {
    throw ApiErrors.NotFound("Customer not found");
  }

  const { searchParams } = new URL(req.url);
  const page = Math.max(Number(searchParams.get("page") || 1), 1);
  const limit = Math.min(Math.max(Number(searchParams.get("limit") || 20), 1), 50);
  const skip = (page - 1) * limit;

  const [entries, total] = await Promise.all([
    prisma.ledgerEntry.findMany({
      where: { customerId },
      orderBy: { entryDate: "desc" },
      skip,
      take: limit,
    }),
    prisma.ledgerEntry.count({ where: { customerId } }),
  ]);

  const serializedEntries = entries.map((entry) => ({
    ...entry,
    amount: Number(entry.amount),
  }));

  const now = new Date();
  const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const lastMonthEntries = serializedEntries.filter(
    (entry) => entry.entryDate >= last30Days && entry.entryDate <= now
  );

  const totals = await getCustomerTotals(customerId);

  return {
    customer,
    entries: serializedEntries,
    lastMonthEntries,
    totals,
    pagination: {
      page,
      limit,
      total,
      hasMore: page * limit < total,
    },
  };
};

const getCustomerTotals = async (customerId: string) => {
  const groups = await prisma.ledgerEntry.groupBy({
    by: ["type"],
    where: { customerId },
    _sum: { amount: true },
  });

  let totalDue = 0;
  let totalDeposit = 0;
  let totalAdjustments = 0;

  for (const group of groups) {
    const amount = Number(group._sum.amount || 0);
    if (group.type === LedgerEntryType.DUE) totalDue += amount;
    if (group.type === LedgerEntryType.DEPOSIT) totalDeposit += amount;
    if (group.type === LedgerEntryType.ADJUSTMENT) totalAdjustments += amount;
  }

  return {
    totalDue,
    totalDeposit,
    totalAdjustments,
    outstanding: Math.max(totalDue - totalDeposit - totalAdjustments, 0),
  };
};

const getDashboardStats = async () => {
  await auth.requireAuth();

  const [ledgerTotals, customers] = await Promise.all([
    prisma.ledgerEntry.groupBy({
      by: ["type"],
      _sum: { amount: true },
    }),
    prisma.customer.findMany({ orderBy: { createdAt: "desc" } }),
  ]);

  let totalSales = 0;
  let totalDeposit = 0;
  let totalAdjustments = 0;

  for (const group of ledgerTotals) {
    const amount = Number(group._sum.amount || 0);
    if (group.type === LedgerEntryType.DUE) totalSales += amount;
    if (group.type === LedgerEntryType.DEPOSIT) totalDeposit += amount;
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
    totalDeposits: totalDeposit,
    totalDues: Math.max(totalSales - totalDeposit - totalAdjustments, 0),
    totalAdjustments,
    topOutstanding,
  };
};

const sendDailyReminders = async (skipAuth = false) => {
  if (!skipAuth) {
    await auth.requireAuth();
  }

  const customers = await prisma.customer.findMany({});
  if (!customers.length) return [];

  const ledgerGroups = await prisma.ledgerEntry.groupBy({
    by: ["customerId", "type"],
    where: { customerId: { in: customers.map((c) => c.id) } },
    _sum: { amount: true },
  });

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

  const notified: string[] = [];

  for (const customer of customers) {
    const totals = totalsByCustomer.get(customer.id);
    if (!totals || totals.outstanding < 500) continue;

    const contact = customer.whatsappNumber || customer.phone;
    if (!contact) continue;

    await sendWhatsAppMessage({
      to: contact,
      message: `Reminder: Your due amount is ${totals.outstanding}. Please clear your dues.`,
    });

    notified.push(customer.id);
  }

  return notified;
};

export const LedgerService = {
  addDue,
  addDeposit,
  addAdjustment,
  getCustomerLedger,
  getCustomerTotals,
  getDashboardStats,
  sendDailyReminders,
};
