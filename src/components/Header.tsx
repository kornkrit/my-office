import { BotIcon } from "lucide-react";
import { NavLink } from "./NavLink";
import { NAV_ITEMS } from "@/lib/nav";

interface HeaderProps {
  /** Optional breadcrumb shown after the brand, e.g. "Thinking Review". */
  breadcrumb?: string;
  /** Optional page-specific content rendered on the right, after the nav (stat pills, refresh buttons, live badges). */
  actions?: React.ReactNode;
}

export function Header({ breadcrumb, actions }: HeaderProps) {
  return (
    <header className="border-b border-gray-800 bg-gray-950/80 backdrop-blur-sm sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center">
            <BotIcon size={18} className="text-white" />
          </div>
          <span className="font-semibold text-white text-lg">AI Agent Office</span>
          {breadcrumb && <span className="text-gray-600 text-sm ml-1">/ {breadcrumb}</span>}
        </div>
        <div className="flex items-center gap-2 text-sm">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.href} {...item} />
          ))}
          {actions && <div className="flex items-center gap-4 ml-2">{actions}</div>}
        </div>
      </div>
    </header>
  );
}
