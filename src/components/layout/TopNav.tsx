"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

interface TopNavProps {
  userName?: string;
  userRole?: string;
  onMenuClick?: () => void;
  isPinned?: boolean;
}

export default function TopNav({ 
  userName = "Alex Rivera", 
  userRole = "Data Architect", 
  onMenuClick,
  isPinned = true
}: TopNavProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([
    {
      id: 1,
      title: "Model training completed",
      message: "Customer churn prediction model has finished training.",
      time: "10m ago",
      read: false,
      icon: "psychology",
      color: "text-primary bg-primary-container/20"
    },
    {
      id: 2,
      title: "New file processed",
      message: "sample_customers.xlsx parsed and 1,248 customers synced.",
      time: "2h ago",
      read: false,
      icon: "description",
      color: "text-green-600 bg-green-100"
    },
    {
      id: 3,
      title: "Anomalous Tier Shift",
      message: "12 VIP customers downgraded due to 30-day inactivity.",
      time: "1d ago",
      read: true,
      icon: "warning",
      color: "text-amber-600 bg-amber-100"
    }
  ]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) router.push(`/customers?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <header className={cn(
      "h-16 fixed top-0 right-0 left-0 bg-surface/80 backdrop-blur-xl border-b border-outline-variant/20 flex items-center justify-between px-md md:px-lg z-40 transition-all duration-300",
      isPinned ? "lg:left-64" : "lg:left-[76px]"
    )}>
      
      {/* Mobile Toggle & Search */}
      <div className="flex items-center gap-3 flex-1 max-w-xl">
        <button 
          onClick={onMenuClick}
          className="lg:hidden w-10 h-10 flex items-center justify-center rounded-xl text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
        >
          <span className="material-symbols-outlined">menu</span>
        </button>

        <form onSubmit={handleSearch} className="w-full">
          <div className="relative w-full">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">
              search
            </span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-surface-container-low border border-outline-variant/60 rounded-xl py-2 pl-10 pr-4 text-body-md text-on-surface placeholder-on-surface-variant/70 focus:ring-1 focus:ring-primary/40 focus:border-primary outline-none transition-all duration-200"
              placeholder="Search customers, segments, or predictions…"
              type="text"
            />
          </div>
        </form>
      </div>

      {/* User Actions */}
      <div className="flex items-center gap-md">
        <div className="relative">
          <button 
            onClick={() => setShowNotifications(!showNotifications)}
            className={`w-10 h-10 flex items-center justify-center rounded-xl transition-all duration-200 relative ${
              showNotifications 
                ? "bg-surface-container text-on-surface" 
                : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
            }`}
          >
            <span className="material-symbols-outlined">notifications</span>
            {unreadCount > 0 && (
              <>
                <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-primary rounded-full animate-ping" />
                <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-primary rounded-full" />
              </>
            )}
          </button>

          {showNotifications && (
            <>
              {/* Click outside backdrop overlay */}
              <div 
                className="fixed inset-0 z-40 bg-transparent" 
                onClick={() => setShowNotifications(false)}
              />
              
              {/* Dropdown Card */}
              <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-white border border-outline-variant rounded-2xl shadow-xl z-50 overflow-hidden transition-all duration-200">
                <div className="p-4 border-b border-outline-variant/60 flex items-center justify-between">
                  <h3 className="font-title text-title-md font-bold text-on-surface">Notifications</h3>
                  {unreadCount > 0 && (
                    <button 
                      onClick={() => setNotifications(notifications.map(n => ({ ...n, read: true })))}
                      className="text-label-sm text-primary hover:underline font-semibold"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                
                <div className="max-h-80 overflow-y-auto divide-y divide-outline-variant/40">
                  {notifications.length === 0 ? (
                    <div className="p-8 text-center text-on-surface-variant">
                      <span className="material-symbols-outlined text-[32px] opacity-40 mb-2">notifications_off</span>
                      <p className="text-body-md">No notifications yet</p>
                    </div>
                  ) : (
                    notifications.map(n => (
                      <div 
                        key={n.id}
                        onClick={() => {
                          setNotifications(notifications.map(item => item.id === n.id ? { ...item, read: true } : item));
                        }}
                        className={`p-4 hover:bg-surface-container-low transition-colors cursor-pointer flex gap-3 text-left ${
                          !n.read ? "bg-primary/5" : ""
                        }`}
                      >
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${n.color}`}>
                          <span className="material-symbols-outlined text-[18px]">{n.icon}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className={`text-label-md truncate ${!n.read ? "font-bold text-on-surface" : "text-on-surface-variant"}`}>
                              {n.title}
                            </p>
                            <span className="text-[10px] text-on-surface-variant/75 shrink-0 mt-0.5">{n.time}</span>
                          </div>
                          <p className="text-body-sm text-on-surface-variant/90 mt-1 leading-normal">
                            {n.message}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>
        
        <div className="h-6 w-[1px] bg-outline-variant/35 hidden sm:block mx-1" />
        
        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <p className="text-label-md font-bold text-on-surface leading-tight">{userName}</p>
            <p className="text-[10px] text-on-surface-variant tracking-wide mt-0.5">{userRole}</p>
          </div>
          <img 
            src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80"
            alt={userName}
            className="w-9 h-9 rounded-xl object-cover border border-outline-variant shadow-sm"
          />
        </div>
      </div>
    </header>
  );
}
