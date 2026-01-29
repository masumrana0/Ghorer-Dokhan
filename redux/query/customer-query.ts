import { Customer, CustomerLedgerResponse } from "@/interface";
import { baseQuery } from "./base-query";

const customerQuery = baseQuery.injectEndpoints({
  endpoints: (build) => ({
    getAllCustomers: build.query<Customer[], void>({
      query: () => ({
        url: "/customer",
        method: "GET",
      }),
      transformResponse: (response: { data?: Customer[] }) =>
        response?.data ?? [],
      providesTags: ["customer"],
    }),
    createCustomer: build.mutation<Customer, Partial<Customer>>({
      query: (data) => ({
        url: "/customer",
        method: "POST",
        body: data,
      }),
      transformResponse: (response: { data?: Customer }) => response?.data as Customer,
      invalidatesTags: ["customer"],
    }),
    updateCustomer: build.mutation<Customer, { id: string; data: Partial<Customer> }>({
      query: ({ id, data }) => ({
        url: `/customer/${id}`,
        method: "PATCH",
        body: data,
      }),
      transformResponse: (response: { data?: Customer }) => response?.data as Customer,
      invalidatesTags: ["customer"],
    }),
    deleteCustomer: build.mutation<void, string>({
      query: (id) => ({
        url: `/customer/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["customer"],
    }),
    getCustomerProfile: build.query<CustomerLedgerResponse, string>({
      query: (id) => ({
        url: `/customer/${id}`,
        method: "GET",
      }),
      transformResponse: (response: { data?: CustomerLedgerResponse }) =>
        response?.data as CustomerLedgerResponse,
      providesTags: ["customer", "ledger"],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetAllCustomersQuery,
  useCreateCustomerMutation,
  useUpdateCustomerMutation,
  useDeleteCustomerMutation,
  useGetCustomerProfileQuery,
} = customerQuery;
