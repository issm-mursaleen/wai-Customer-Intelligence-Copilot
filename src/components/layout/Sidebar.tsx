"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/dashboard", icon: "dashboard", label: "Overview" },
  { href: "/upload", icon: "upload_file", label: "Upload Data" },
  { href: "/customers", icon: "psychology", label: "Customer Intelligence" },
  { href: "/action-center", icon: "bolt", label: "Action Center" },
  { href: "/analytics", icon: "leaderboard", label: "Analytics" },
  { href: "/outreach", icon: "campaign", label: "Outreach" },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  isPinned: boolean;
  onPinToggle: () => void;
  isHovered: boolean;
  setIsHovered: (hovered: boolean) => void;
}

export default function Sidebar({ 
  isOpen, 
  onClose, 
  isPinned, 
  onPinToggle,
  isHovered,
  setIsHovered
}: SidebarProps) {
  const path = usePathname();
  const router = useRouter();
  const isExpanded = isPinned || isHovered;

  return (
    <aside 
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={cn(
        "h-screen fixed left-0 top-0 bg-white border-r border-outline-variant/60 flex flex-col z-50 transition-all duration-300 ease-in-out lg:translate-x-0",
        isExpanded ? "w-64 p-md" : "w-[76px] p-sm px-3",
        isOpen ? "translate-x-0" : "-translate-x-full"
      )}
    >
      {/* Brand logo and title */}
      <div className={cn(
        "mb-xl flex items-center justify-between",
        isExpanded ? "pl-4 pr-2" : "justify-center"
      )}>
        <Link href="/dashboard" className="flex items-center gap-2" onClick={onClose}>
          {isExpanded ? (
            <img 
              src="/logo.png" 
              alt="wAI Logo" 
              className="h-8 object-contain animate-in fade-in duration-200 ml-1" 
            />
          ) : (
            <div className="w-[28px] h-8 overflow-hidden relative shrink-0">
              <img 
                src="/logo.png" 
                alt="wAI Logo" 
                className="h-8 max-w-none absolute left-0" 
              />
            </div>
          )}
        </Link>
        
        {/* Pin/Toggle Button for Desktop */}
        {isExpanded && (
          <button 
            onClick={onPinToggle}
            className="hidden lg:flex w-8 h-8 rounded-lg items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
            title={isPinned ? "Collapse Sidebar" : "Pin Sidebar"}
          >
            <span className="material-symbols-outlined text-[20px]">
              {isPinned ? "first_page" : "last_page"}
            </span>
          </button>
        )}

        {/* Mobile close button */}
        <button 
          onClick={onClose}
          className="lg:hidden w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </div>

      {/* Main navigation */}
      <nav className="flex-1 space-y-1.5 px-1">
        {nav.map(({ href, icon, label }) => {
          const active = path === href || (href !== "/dashboard" && path.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              onClick={(e) => {
                onClose();
                if (href === "/analytics") {
                  e.preventDefault();
                  router.push(`/analytics?t=${Date.now()}`);
                }
              }}
              className={cn(
                "flex items-center rounded-xl transition-all duration-200 group border",
                isExpanded ? "gap-3 px-4 py-3" : "justify-center p-3 w-11 h-11 mx-auto",
                active
                  ? "text-primary bg-surface-container border-surface-variant font-semibold shadow-sm"
                  : "text-on-surface-variant hover:text-primary hover:bg-surface-container-low border-transparent"
              )}
              title={!isExpanded ? label : undefined}
            >
              <span className={cn(
                "material-symbols-outlined text-[20px] transition-transform duration-200 group-hover:scale-105 shrink-0", 
                active ? "text-primary" : "text-on-surface-variant group-hover:text-primary"
              )}>
                {icon}
              </span>
              {isExpanded && (
                <span className="text-label-md truncate animate-in fade-in duration-200">{label}</span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer / Settings & Logout */}
      <div className="mt-auto space-y-1.5 pt-4 border-t border-outline-variant/60 px-1">
        <Link
          href="/settings"
          onClick={onClose}
          className={cn(
            "flex items-center rounded-xl transition-all duration-200 group border",
            isExpanded ? "gap-3 px-4 py-3" : "justify-center p-3 w-11 h-11 mx-auto",
            path === "/settings" 
              ? "text-primary bg-surface-container border-surface-variant font-semibold"
              : "text-on-surface-variant hover:text-primary hover:bg-surface-container-low border-transparent"
          )}
          title={!isExpanded ? "Settings" : undefined}
        >
          <span className="material-symbols-outlined text-[20px] group-hover:text-primary shrink-0">settings</span>
          {isExpanded && <span className="text-label-md animate-in fade-in duration-200">Settings</span>}
        </Link>
        <form action="/api/auth/signout" method="POST">
          <button
            type="submit"
            className={cn(
              "w-full flex items-center rounded-xl transition-all duration-200 group border border-transparent",
              isExpanded ? "gap-3 px-4 py-3" : "justify-center p-3 w-11 h-11 mx-auto"
            )}
            title={!isExpanded ? "Logout" : undefined}
          >
            <span className="material-symbols-outlined text-[20px] text-error group-hover:text-error shrink-0">logout</span>
            {isExpanded && <span className="text-label-md animate-in fade-in duration-200">Logout</span>}
          </button>
        </form>
      </div>
    </aside>
  );
}
