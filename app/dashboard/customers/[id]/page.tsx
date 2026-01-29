"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGetCustomerProfileQuery } from "@/redux/query/customer-query";
import {
  useAddDepositMutation,
  useAddAdjustmentMutation,
  useAddDueMutation,
  useGetCustomerLedgerQuery,
} from "@/redux/query/ledger-query";
import { toast } from "sonner";

const formatMoney = (value: number) =>
  new Intl.NumberFormat("en-SA", {
    style: "currency",
    currency: "SAR",
    maximumFractionDigits: 2,
  }).format(value);

export default function CustomerProfilePage() {
  const params = useParams();
  const customerId = String(params?.id || "");

  const { data: profile, isLoading } = useGetCustomerProfileQuery(customerId, {
    skip: !customerId,
  });
  const [page, setPage] = useState(1);
  const limit = 20;
  const { data: ledger, isFetching: isLedgerFetching } =
    useGetCustomerLedgerQuery(
      { id: customerId, page, limit },
      {
        skip: !customerId,
      },
    );
  const [addDue, { isLoading: isAddingDue }] = useAddDueMutation();
  const [addDeposit, { isLoading: isAddingDeposit }] = useAddDepositMutation();
  const [addAdjustment, { isLoading: isAdjusting }] =
    useAddAdjustmentMutation();

  const [dueForm, setDueForm] = useState({
    productName: "",
    amount: "",
    note: "",
  });
  const [depositForm, setDepositForm] = useState({ amount: "", note: "" });
  const [adjustForm, setAdjustForm] = useState({ amount: "", note: "" });
  const [isDueModalOpen, setIsDueModalOpen] = useState(false);
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);

  const totals = useMemo(() => {
    return (
      profile?.totals ||
      ledger?.totals || {
        totalDue: 0,
        totalDeposit: 0,
        outstanding: 0,
      }
    );
  }, [profile, ledger]);


  const [allEntries, setAllEntries] = useState<typeof ledger.entries>([]);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!ledger?.entries) return;
    setAllEntries((prev) => {
      if (page === 1) return ledger.entries;
      const ids = new Set(prev.map((entry) => entry.id));
      const merged = [...prev];
      for (const entry of ledger.entries) {
        if (!ids.has(entry.id)) merged.push(entry);
      }
      return merged;
    });
  }, [ledger?.entries, page]);

  useEffect(() => {
    setPage(1);
    setAllEntries([]);
  }, [customerId]);

  useEffect(() => {
    const node = loadMoreRef.current;
    if (!node || !ledger?.pagination?.hasMore || isLedgerFetching) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setPage((prev) => prev + 1);
        }
      },
      { rootMargin: "120px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [ledger?.pagination?.hasMore, isLedgerFetching]);

  const handleAddDue = async () => {
    if (!dueForm.productName || !dueForm.amount) {
      toast.error("Product name and amount are required");
      return;
    }

    try {
      await addDue({
        customerId,
        productName: dueForm.productName,
        amount: Number(dueForm.amount),
        note: dueForm.note || undefined,
      }).unwrap();
      toast.success("Due added");
      setDueForm({ productName: "", amount: "", note: "" });
      setIsDueModalOpen(false);
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to add due");
    }
  };

  const handleAddDeposit = async () => {
    if (!depositForm.amount) {
      toast.error("Amount is required");
      return;
    }

    try {
      await addDeposit({
        customerId,
        amount: Number(depositForm.amount),
        note: depositForm.note || undefined,
      }).unwrap();
      toast.success("Deposit recorded");
      setDepositForm({ amount: "", note: "" });
      setIsDepositModalOpen(false);
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to add deposit");
    }
  };

  const handleAdjustDue = async () => {
    if (!adjustForm.amount) {
      toast.error("Amount is required");
      return;
    }

    try {
      await addAdjustment({
        customerId,
        amount: Number(adjustForm.amount),
        note: adjustForm.note || undefined,
      }).unwrap();
      toast.success("Due adjusted");
      setAdjustForm({ amount: "", note: "" });
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to adjust due");
    }
  };

  if (isLoading || !profile) {
    return <div className="text-sm">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border bg-gradient-to-r from-primary/10 via-background to-background p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold sm:text-3xl">
              {profile.customer.name}
            </h1>
            <p className="text-sm text-muted-foreground">
              {profile.customer.phone || profile.customer.whatsappNumber || "No contact"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            <span className="rounded-full border px-3 py-1">
              Last 30 days summary
            </span>
            <span className="rounded-full border px-3 py-1">
              Customer profile
            </span>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Advance Payment</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-semibold text-emerald-600 sm:text-2xl">
            {formatMoney(Math.max((totals.totalDeposit || 0) - (totals.totalDue || 0), 0))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Total Deposit</CardTitle>
            <Button size="sm" onClick={() => setIsDepositModalOpen(true)}>
              Add
            </Button>
          </CardHeader>
          <CardContent className="text-xl font-semibold sm:text-2xl">
            {formatMoney(totals.totalDeposit)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Remaining Due</CardTitle>
            <Button size="sm" onClick={() => setIsDueModalOpen(true)}>
              Add
            </Button>
          </CardHeader>
          <CardContent className="text-xl font-semibold sm:text-2xl">
            {formatMoney(totals.outstanding)}
          </CardContent>
        </Card>
      </div>

      {isDueModalOpen && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl border bg-background p-5 shadow-xl sm:max-w-lg">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold">Add Due</h3>
                <p className="text-sm text-muted-foreground">
                  Record product name, amount, and note.
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsDueModalOpen(false)}
              >
                Close
              </Button>
            </div>
            <div className="mt-5 grid gap-4">
              <div className="space-y-2">
                <Label>Product Name</Label>
                <Input
                  value={dueForm.productName}
                  onChange={(event) =>
                    setDueForm({ ...dueForm, productName: event.target.value })
                  }
                  placeholder="Product name"
                />
              </div>
              <div className="space-y-2">
                <Label>Amount</Label>
                <Input
                  type="number"
                  value={dueForm.amount}
                  onChange={(event) =>
                    setDueForm({ ...dueForm, amount: event.target.value })
                  }
                  placeholder="Amount"
                />
              </div>
              <div className="space-y-2">
                <Label>Note</Label>
                <Input
                  value={dueForm.note}
                  onChange={(event) =>
                    setDueForm({ ...dueForm, note: event.target.value })
                  }
                  placeholder="Optional note"
                />
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  variant="outline"
                  className="w-full sm:flex-1"
                  onClick={() => setIsDueModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleAddDue}
                  disabled={isAddingDue}
                  className="w-full sm:flex-1"
                >
                  {isAddingDue ? "Saving..." : "Add Due"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isDepositModalOpen && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl border bg-background p-5 shadow-xl sm:max-w-lg">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold">Add Deposit</h3>
                <p className="text-sm text-muted-foreground">
                  Record deposit amount and note.
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsDepositModalOpen(false)}
              >
                Close
              </Button>
            </div>
            <div className="mt-5 grid gap-4">
              <div className="space-y-2">
                <Label>Amount</Label>
                <Input
                  type="number"
                  value={depositForm.amount}
                  onChange={(event) =>
                    setDepositForm({
                      ...depositForm,
                      amount: event.target.value,
                    })
                  }
                  placeholder="Amount"
                />
              </div>
              <div className="space-y-2">
                <Label>Note</Label>
                <Input
                  value={depositForm.note}
                  onChange={(event) =>
                    setDepositForm({ ...depositForm, note: event.target.value })
                  }
                  placeholder="Optional note"
                />
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  variant="outline"
                  className="w-full sm:flex-1"
                  onClick={() => setIsDepositModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleAddDeposit}
                  disabled={isAddingDeposit}
                  className="w-full sm:flex-1"
                >
                  {isAddingDeposit ? "Saving..." : "Add Deposit"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Last Month Due & Deposit History</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {(profile.lastMonthEntries || []).length === 0 && (
            <p className="text-sm text-muted-foreground">
              No transactions last month.
            </p>
          )}
          {(profile.lastMonthEntries || []).map((entry) => (
            <div
              key={entry.id}
              className="flex flex-col gap-2 rounded-lg border p-3 text-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="font-medium">{entry.productName}</div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                      entry.type === "DUE"
                        ? "bg-red-500/10 text-red-600"
                        : entry.type === "ADJUSTMENT"
                        ? "bg-emerald-500/10 text-emerald-600"
                        : "bg-emerald-500/10 text-emerald-600"
                    }`}
                  >
                    {entry.type}
                  </span>
                  <span>
                    {entry.entryDay} •{" "}
                    {new Date(entry.entryDate).toLocaleDateString()}
                  </span>
                </div>
              </div>
              <div className="font-semibold">
                {formatMoney(Number(entry.amount))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>All Transactions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 max-h-105 overflow-y-auto pr-1">
          {allEntries.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No transactions yet.
            </p>
          )}
          {allEntries.map((entry) => (
            <div
              key={entry.id}
              className="flex flex-col gap-2 rounded-lg border p-3 text-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="font-medium">{entry.productName}</div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                      entry.type === "DUE"
                        ? "bg-red-500/10 text-red-600"
                        : entry.type === "ADJUSTMENT"
                        ? "bg-emerald-500/10 text-emerald-600"
                        : "bg-emerald-500/10 text-emerald-600"
                    }`}
                  >
                    {entry.type}
                  </span>
                  <span>
                    {entry.entryDay} •{" "}
                    {new Date(entry.entryDate).toLocaleDateString()}
                  </span>
                </div>
              </div>
              <div className="font-semibold">
                {formatMoney(Number(entry.amount))}
              </div>
            </div>
          ))}
          <div ref={loadMoreRef} />
          {ledger?.pagination?.hasMore && (
            <div className="text-xs text-muted-foreground">
              {isLedgerFetching ? "Loading more..." : "Scroll to load more"}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
