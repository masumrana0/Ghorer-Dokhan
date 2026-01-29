import { Customer } from "@/app/generated/prisma/client";
import { formatMoney } from "@/lib/utils";
import Link from "next/link";
import React from "react";

const CustomerCard = ({ customer }: { customer: Customer }) => {
  return (
    <Link
      href={`/dashboard/customers/${customer.id}`}
      key={customer.id}
      className="block rounded-lg border p-4 transition hover:border-primary"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="font-semibold">{customer.name}</div>
          <div className="text-xs text-muted-foreground">
            {customer.phone || customer.whatsappNumber || "No contact"}
          </div>
        </div>
        <div className="text-sm font-medium">
          Remaining Due: {formatMoney(customer.totals?.outstanding || 0)}
        </div>
      </div>
    </Link>
  );
};

export default CustomerCard;
