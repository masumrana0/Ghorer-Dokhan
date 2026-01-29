"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Filter, Plus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateCustomerMutation } from "@/redux/query/customer-query";
import { Customer } from "@/interface";
import { toast } from "sonner";

const formatMoney = (value: number) =>
  new Intl.NumberFormat("en-SA", {
    style: "currency",
    currency: "SAR",
    maximumFractionDigits: 2,
  }).format(value);

type CustomersPageProps = {
  initialCustomers: Customer[];
};

export default function CustomersPage({
  initialCustomers,
}: CustomersPageProps) {
  const [createCustomer, { isLoading: isCreating }] =
    useCreateCustomerMutation();

  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>(initialCustomers);
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("highest");
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [showFab, setShowFab] = useState(false);
  const [form, setForm] = useState({
    name: "",
    country: "",
    whatsappNumber: "",
  });

  const countryOptions = [
    { label: "Bangladesh", value: "BANGLADESH" },
    { label: "Pakistan", value: "PAKISTAN" },
    { label: "Misor", value: "MISOR" },
  ];
  const saudiWhatsAppRegex = /^(\+9665\d{8}|05\d{8})$/;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedFilter = window.localStorage.getItem("customersFilter");
    const savedSort = window.localStorage.getItem("customersSort");
    if (savedFilter) setFilter(savedFilter);
    if (savedSort) setSort(savedSort);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleScroll = () => {
      setShowFab(window.scrollY > 120);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("customersFilter", filter);
    window.localStorage.setItem("customersSort", sort);
  }, [filter, sort]);

  const filteredCustomers = useMemo(() => {
    let result = customers;

    if (filter === "dueToday") {
      result = result.filter((customer) => customer.meta?.hasDueToday);
    }

    if (filter === "advance") {
      result = result.filter((customer) => customer.meta?.hasAdvancePayment);
    }

    if (search) {
      result = result.filter((customer) =>
        customer.name.toLowerCase().includes(search.toLowerCase()),
      );
    }

    const getOutstanding = (customer: Customer) =>
      customer.totals?.outstanding || 0;

    const getLastEntryDate = (customer: Customer) =>
      new Date(
        customer.meta?.lastEntryDate || customer.createdAt || 0,
      ).getTime();

    switch (sort) {
      case "recent":
        result = [...result].sort(
          (a, b) => getLastEntryDate(b) - getLastEntryDate(a),
        );
        break;
      case "oldest":
        result = [...result].sort(
          (a, b) => getLastEntryDate(a) - getLastEntryDate(b),
        );
        break;
      case "name":
        result = [...result].sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "least":
        result = [...result].sort(
          (a, b) => getOutstanding(a) - getOutstanding(b),
        );
        break;
      case "highest":
      default:
        result = [...result].sort(
          (a, b) => getOutstanding(b) - getOutstanding(a),
        );
        break;
    }

    return result;
  }, [customers, search, filter, sort]);

  const handleCreate = async () => {
    if (!form.name.trim()) {
      toast.error("Customer name is required");
      return;
    }

    if (!form.country.trim()) {
      toast.error("Country is required");
      return;
    }

    if (!form.whatsappNumber.trim()) {
      toast.error("WhatsApp number is required");
      return;
    }

    if (!saudiWhatsAppRegex.test(form.whatsappNumber.trim())) {
      toast.error(
        "WhatsApp must be a Saudi number: +9665XXXXXXXX or 05XXXXXXXX",
      );
      return;
    }

    try {
      const created = await createCustomer({
        name: form.name,
        whatsappNumber: form.whatsappNumber,
        country: form.country,
      }).unwrap();

      const normalized: Customer = {
        ...created,
        totals: {
          totalDue: 0,
          totalDeposit: 0,
          totalAdjustments: 0,
          outstanding: 0,
        },
        meta: {
          hasDueToday: false,
          hasAdvancePayment: false,
          lastEntryDate: created?.createdAt || null,
        },
      };

      setCustomers((prev) => [normalized, ...prev]);
      toast.success("Customer created");
      setForm({ name: "", country: "", whatsappNumber: "" });
      setIsModalOpen(false);
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to create customer");
    }
  };

  return (
    <div className="space-y-6 pb-16 sm:pb-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold">Customer Directory</h2>
        </div>
        <Button
          className="w-full sm:w-auto"
          onClick={() => setIsModalOpen(true)}
        >
          Add Customer
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Customer List</CardTitle>
            <div className="text-xs text-muted-foreground">
              Filter and sort customers quickly.
            </div>
          </div>
          {/* section  filter and sort  */}
          <div className="grid gap-3 lg:grid-cols-[1fr_180px_180px] lg:items-end">
            <div className="flex flex-col gap-1">
              <Label className="text-xs text-muted-foreground">Search</Label>
              <div className="flex items-center gap-2 rounded-xl border bg-muted/40 p-2">
                <Input
                  className="h-10 border-0 bg-transparent px-2 text-sm focus-visible:ring-0"
                  placeholder="Search customers"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                <Button
                  variant="outline"
                  size="icon"
                  className="h-9 w-9"
                  onClick={() => setIsFilterModalOpen(true)}
                  aria-label="Open filters"
                >
                  <Filter className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="hidden flex-col gap-1 sm:flex">
              <Label className="text-xs text-muted-foreground">Filter</Label>
              <select
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="all">All</option>
                <option value="dueToday">Due Today</option>
                <option value="advance">Advance Payment</option>
              </select>
            </div>
            <div className="hidden flex-col gap-1 sm:flex">
              <Label className="text-xs text-muted-foreground">Sort</Label>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="recent">Most recent</option>
                <option value="highest">Highest amount</option>
                <option value="name">Name (A-Z)</option>
                <option value="oldest">Oldest</option>
                <option value="least">Least amount</option>
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {filteredCustomers.length === 0 && (
              <div className="text-sm text-muted-foreground">
                No customers found.
              </div>
            )}
            {/* customers card  */}
            {filteredCustomers.map((customer) => (
              <Link
                href={`/dashboard/customers/${customer.id}`}
                key={customer.id}
                className="block rounded-lg border p-4 transition hover:border-primary"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="font-semibold">{customer.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {customer.phone ||
                        customer.whatsappNumber ||
                        "No contact"}
                    </div>
                  </div>
                  <div className="text-sm font-medium">
                    Remaining Due:{" "}
                    {formatMoney(customer.totals?.outstanding || 0)}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>

      {isFilterModalOpen && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:hidden">
          <div className="w-full max-w-md rounded-2xl border bg-background p-5 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold">Filter & Sort</h3>
                <p className="text-sm text-muted-foreground">
                  Choose how you want to view customers.
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsFilterModalOpen(false)}
              >
                Close
              </Button>
            </div>

            <div className="mt-5 grid gap-4">
              <div className="space-y-2">
                <Label>Filter</Label>
                <select
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                  className="h-12 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="all">All</option>
                  <option value="dueToday">Due Today</option>
                  <option value="advance">Advance Payment</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label>Sort</Label>
                <select
                  value={sort}
                  onChange={(event) => setSort(event.target.value)}
                  className="h-12 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="recent">Most recent</option>
                  <option value="highest">Highest amount</option>
                  <option value="name">Name (A-Z)</option>
                  <option value="oldest">Oldest</option>
                  <option value="least">Least amount</option>
                </select>
              </div>
              <Button
                className="w-full"
                onClick={() => setIsFilterModalOpen(false)}
              >
                Apply
              </Button>
            </div>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl border bg-background p-5 shadow-xl sm:max-w-lg">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold">Add Customer</h3>
                <p className="text-sm text-muted-foreground">
                  Country, name, and WhatsApp number are required.
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsModalOpen(false)}
              >
                Close
              </Button>
            </div>

            <div className="mt-5 grid max-h-[75vh] gap-4 overflow-y-auto pr-1">
              <div className="space-y-2">
                <Label>Country</Label>
                <select
                  value={form.country}
                  onChange={(event) =>
                    setForm({ ...form, country: event.target.value })
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="" disabled>
                    Select country
                  </option>
                  {countryOptions.map((country) => (
                    <option key={country.value} value={country.value}>
                      {country.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label>Name</Label>
                <Input
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  placeholder="Customer name"
                />
              </div>
              <div className="space-y-2">
                <Label>WhatsApp</Label>
                <Input
                  value={form.whatsappNumber}
                  onChange={(event) =>
                    setForm({ ...form, whatsappNumber: event.target.value })
                  }
                  placeholder="WhatsApp number"
                />
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  variant="outline"
                  className="w-full sm:flex-1"
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleCreate}
                  disabled={isCreating}
                  className="w-full sm:flex-1"
                >
                  {isCreating ? "Creating..." : "Create Customer"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div
        className={`fixed bottom-20 right-4 z-30 transition-all duration-300 sm:hidden ${
          showFab
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-4 opacity-0"
        }`}
      >
        <Button
          className="h-12 w-12 rounded-full shadow-lg"
          onClick={() => setIsModalOpen(true)}
          aria-label="Add customer"
        >
          <Plus className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
