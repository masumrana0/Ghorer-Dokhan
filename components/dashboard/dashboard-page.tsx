"use client";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  Receipt,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DashboardStats } from "@/interface";
import { formatMoney } from "@/lib/utils";

type DashboardPageProps = {
  stats: DashboardStats;
};

export default function DashboardPage({ stats }: DashboardPageProps) {
  const depositCoverage = stats.totalSales
    ? Math.min((stats.totalDeposits / stats.totalSales) * 100, 100)
    : 0;
  const remainingCoverage = 100 - depositCoverage;

  const statCards = [
    {
      title: "Total Sales",
      value: formatMoney(stats.totalSales || 0),
      icon: TrendingUp,
      tone: "bg-emerald-500/10 text-emerald-600",
    },
    {
      title: "Total Deposits",
      value: formatMoney(stats.totalDeposits || 0),
      icon: Wallet,
      tone: "bg-sky-500/10 text-sky-600",
    },
    {
      title: "Total Dues",
      value: formatMoney(stats.totalDues || 0),
      icon: AlertTriangle,
      tone: "bg-amber-500/10 text-amber-600",
    },
    {
      title: "Deposits Coverage",
      value: `${depositCoverage.toFixed(1)}%`,
      icon: BarChart3,
      tone: "bg-violet-500/10 text-violet-600",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border bg-linear-to-r from-primary/5 via-transparent to-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h1 className="text-2xl font-semibold sm:text-3xl">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Track sales, dues, and deposits in one place.
          </p>
        </div>
        <Link href="/dashboard/customers" className="w-full sm:w-auto">
          <Button className="w-full sm:w-auto">Manage Customers</Button>
        </Link>
      </div>

      {/*  stats card  */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => (
          <Card key={card.title} className="border-muted/60">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {card.title}
              </CardTitle>
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-full ${card.tone}`}
              >
                <card.icon className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent className="text-xl font-semibold sm:text-2xl">
              {card.value}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <Card>
          {/* customer Header */}
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Highest Remaining Dues</CardTitle>
            <div className="flex w-full flex-wrap items-center gap-2 text-xs sm:w-auto sm:justify-end">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Receipt className="h-4 w-4" />
                Top customers
              </div>
              <Link
                href="/dashboard/customers"
                className="ml-auto inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary transition hover:bg-primary hover:text-primary-foreground"
              >
                See more
                <span className="text-[10px]">→</span>
              </Link>
            </div>
          </CardHeader>

          <CardContent>
            <div className="space-y-3">
              {stats.topOutstanding.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No remaining dues yet.
                </p>
              )}
              {/* customers card  */}
              {stats.topOutstanding.map((item, index) => (
                <div
                  key={item.id}
                  className="grid grid-cols-[1fr_auto] items-center gap-3 rounded-xl border bg-linear-to-br from-background via-background to-muted/40 px-3 py-3 shadow-sm transition hover:border-primary/40"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                      {index + 1}
                    </div>
                    <div className="min-w-0">
                      <div className="font-medium truncate sm:max-w-55">
                        {item.name}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Remaining due
                      </p>
                    </div>
                  </div>
                  <div className="text-right text-sm font-semibold sm:text-base">
                    {formatMoney(item.outstanding)}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Dues vs Deposits</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Deposits</span>
                <span className="font-medium">
                  {depositCoverage.toFixed(1)}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-muted">
                <div
                  className="h-2 rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${depositCoverage}%` }}
                />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Remaining dues</span>
                <span className="font-medium">
                  {remainingCoverage.toFixed(1)}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-muted">
                <div
                  className="h-2 rounded-full bg-amber-500 transition-all"
                  style={{ width: `${remainingCoverage}%` }}
                />
              </div>
            </div>
            <div className="rounded-lg border border-dashed border-muted-foreground/30 bg-muted/40 p-3 text-xs text-muted-foreground">
              Use this section to keep your collection ratio healthy. A higher
              deposit coverage means better cashflow.
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
