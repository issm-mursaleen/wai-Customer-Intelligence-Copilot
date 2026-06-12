export default function SettingsPage() {
  return (
    <div className="max-w-2xl space-y-xl">
      {/* Title */}
      <div>
        <h2 className="text-headline-lg font-bold text-on-surface tracking-tight">Settings</h2>
        <p className="text-body-md text-on-surface-variant mt-1 font-medium">Configure workspace parameters and engine definitions.</p>
      </div>

      {/* Settings Panel */}
      <div className="glass-card border border-outline-variant rounded-xl p-lg shadow-sm space-y-lg bg-white">
        {/* Banner Notice */}
        <div className="flex items-start gap-3 p-md bg-primary/10 border border-primary/20 text-primary rounded-xl">
          <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5">info</span>
          <p className="text-body-md text-on-surface font-semibold leading-relaxed">
            This is a single-tenant sandboxed workspace. Enterprise configuration integrations will be unlocked in upcoming system releases.
          </p>
        </div>

        {/* Settings properties list */}
        <div className="grid gap-xs">
          {[
            ["Authorized User", "demo@issm.ai"],
            ["Assigned Role", "Senior relationship manager"],
            ["Database System", "SQLite Engine (local connection)"],
            ["Security Protocol", "HMAC-SHA256 JWT Authentication"],
          ].map(([label, val]) => (
            <div key={label} className="flex justify-between items-center py-4 border-b border-outline-variant last:border-none">
              <span className="text-body-md text-on-surface-variant font-medium">{label}</span>
              <span className="text-body-md font-bold text-on-surface font-title">{val}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
