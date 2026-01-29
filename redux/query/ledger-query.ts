import { CustomerLedgerResponse, DashboardStats } from "@/interface";
import { baseQuery } from "./base-query";

const ledgerQuery = baseQuery.injectEndpoints({
  endpoints: (build) => ({
    addDue: build.mutation<
      { entry: unknown; totals: CustomerLedgerResponse["totals"] },
      { customerId: string; productName: string; amount: number; note?: string }
    >({
      query: (data) => ({
        url: "/ledger/due",
        method: "POST",
        body: data,
      }),
      transformResponse: (response: { data?: { entry: unknown; totals: CustomerLedgerResponse["totals"] } }) =>
        response?.data as { entry: unknown; totals: CustomerLedgerResponse["totals"] },
      invalidatesTags: ["ledger", "customer", "dashboard"],
    }),
    addDeposit: build.mutation<
      { entry: unknown; totals: CustomerLedgerResponse["totals"] },
      { customerId: string; amount: number; note?: string; productName?: string }
    >({
      query: (data) => ({
        url: "/ledger/deposit",
        method: "POST",
        body: data,
      }),
      transformResponse: (response: { data?: { entry: unknown; totals: CustomerLedgerResponse["totals"] } }) =>
        response?.data as { entry: unknown; totals: CustomerLedgerResponse["totals"] },
      invalidatesTags: ["ledger", "customer", "dashboard"],
    }),
    addAdjustment: build.mutation<
      { entry: unknown; totals: CustomerLedgerResponse["totals"] },
      { customerId: string; amount: number; note?: string; productName?: string }
    >({
      query: (data) => ({
        url: "/ledger/adjust",
        method: "POST",
        body: data,
      }),
      transformResponse: (response: { data?: { entry: unknown; totals: CustomerLedgerResponse["totals"] } }) =>
        response?.data as { entry: unknown; totals: CustomerLedgerResponse["totals"] },
      invalidatesTags: ["ledger", "customer", "dashboard"],
    }),
    getCustomerLedger: build.query<
      CustomerLedgerResponse,
      { id: string; page?: number; limit?: number }
    >({
      query: ({ id, page = 1, limit = 20 }) => ({
        url: `/ledger/customer/${id}?page=${page}&limit=${limit}`,
        method: "GET",
      }),
      transformResponse: (response: { data?: CustomerLedgerResponse }) =>
        response?.data as CustomerLedgerResponse,
      providesTags: ["ledger", "customer"],
    }),
    getDashboardStats: build.query<DashboardStats, void>({
      query: () => ({
        url: "/ledger/dashboard",
        method: "GET",
      }),
      transformResponse: (response: { data?: DashboardStats }) =>
        response?.data as DashboardStats,
      providesTags: ["dashboard"],
    }),
    sendDailyReminders: build.mutation<string[], void>({
      query: () => ({
        url: "/ledger/daily-reminder",
        method: "POST",
      }),
      transformResponse: (response: { data?: string[] }) => response?.data ?? [],
    }),
  }),
  overrideExisting: false,
});

export const {
  useAddDueMutation,
  useAddDepositMutation,
  useAddAdjustmentMutation,
  useGetCustomerLedgerQuery,
  useGetDashboardStatsQuery,
  useSendDailyRemindersMutation,
} = ledgerQuery;
