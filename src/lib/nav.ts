import { LayoutDashboard, Users, Workflow, Crown, Building2, Brain, ListChecks, Settings, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/agents", label: "Agents", icon: Users },
  { href: "/features", label: "Features", icon: Workflow },
  { href: "/sirikorn", label: "Sirikorn", icon: Crown },
  { href: "/office", label: "Office", icon: Building2 },
  { href: "/runs", label: "Runs", icon: ListChecks },
  { href: "/thinking", label: "Thinking", icon: Brain },
  { href: "/settings", label: "Settings", icon: Settings },
];
