"use client";
import { useState } from "react";
import Sidebar from "./Sidebar";
import TopNav from "./TopNav";
import { cn } from "@/lib/utils";

export default function AppLayoutClient({
  children,
  userName,
  userRole,
}: {
  children: React.ReactNode;
  userName: string;
  userRole: string;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isPinned, setIsPinned] = useState(true);
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col">
      {/* Sidebar with mobile overlay */}
      <Sidebar 
        isOpen={sidebarOpen} 
        onClose={() => setSidebarOpen(false)} 
        isPinned={isPinned}
        onPinToggle={() => setIsPinned(!isPinned)}
        isHovered={isHovered}
        setIsHovered={setIsHovered}
      />
      
      {/* Backdrop overlay for mobile */}
      {sidebarOpen && (
        <div 
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300"
        />
      )}
      
      {/* Top Navigation */}
      <TopNav 
        userName={userName} 
        userRole={userRole} 
        onMenuClick={() => setSidebarOpen(!sidebarOpen)} 
        isPinned={isPinned}
      />
      
      <main className={cn(
        "pt-16 min-h-screen flex-1 flex flex-col transition-all duration-300",
        isPinned ? "lg:pl-64" : "lg:pl-[76px]"
      )}>
        <div className="flex-1 p-md md:p-lg w-full space-y-lg">
          {children}
        </div>
      </main>
    </div>
  );
}
