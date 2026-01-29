import { LayoutDashboard, Settings, Users } from "lucide-react";

export const dashboardNavigation = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "Customers",
    href: "/dashboard/customers",
    icon: Users,
  },
  { name: "Settings", href: "/dashboard/settings", icon: Settings },
];
