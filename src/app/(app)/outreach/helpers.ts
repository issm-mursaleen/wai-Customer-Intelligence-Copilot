import { AVATAR_PALETTES } from "./constants";

export function nameHash(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + name.charCodeAt(i)) & 0xffff;
  }
  return h;
}

export function avatarPalette(name: string) {
  return AVATAR_PALETTES[nameHash(name) % AVATAR_PALETTES.length];
}

export function initials(name: string) {
  const parts = name.trim().split(" ");
  return (parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "");
}

export function inferRole(segment: string): string {
  const map: Record<string, string> = {
    "High Value Active": "Senior Account Holder",
    "High Value Passive": "Premium Portfolio Client",
    "Loyal": "Long-term Relationship Client",
    "At Risk": "Priority Review Client",
    "New Customer": "New Client",
    "Growth Potential": "Emerging High-Value Client",
    "Low Engagement": "Re-engagement Candidate",
    "Standard": "Standard Account Holder",
  };
  return map[segment] ?? "Account Holder";
}

export function demoActivity(name: string, channel: string) {
  const h = nameHash(name);
  const events = [
    { icon: "login", label: "Logged into mobile app", age: "2 hours ago", color: "text-primary" },
    { icon: "visibility", label: `Viewed ${channel} product page`, age: "Yesterday, 4:15 PM", color: "text-secondary" },
    { icon: "notifications", label: "Email opened (last campaign)", age: "2 days ago", color: "text-on-surface-variant" },
    { icon: "account_balance", label: "Balance enquiry via app", age: "3 days ago", color: "text-tertiary" },
    { icon: "support_agent", label: "Called customer support", age: "1 week ago", color: "text-error" },
    { icon: "shopping_bag", label: "Viewed savings products", age: "2 weeks ago", color: "text-secondary" },
  ];
  const picks = [h % 6, (h + 2) % 6, (h + 4) % 6].sort((a, b) => a - b);
  return picks.map((i) => events[i]);
}
