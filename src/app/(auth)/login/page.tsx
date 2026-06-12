"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (res.ok) {
        router.push("/dashboard");
      } else {
        const data = await res.json();
        setError(data.error ?? "Sign-in failed");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex h-screen w-full flex-col md:flex-row overflow-hidden bg-background text-on-background">
      
      {/* Left: Branding & Visuals */}
      <section className="relative hidden md:flex md:w-1/2 lg:w-3/5 bg-gradient-to-br from-[#06070a] via-[#090b11] to-[#131625] p-xxl flex-col justify-center overflow-hidden border-r border-outline-variant/20">
        
        {/* Animated Radial Gradients (Mesh Glows) */}
        <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-primary-container/15 rounded-full blur-[100px] animate-blob-1 pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-[450px] h-[450px] bg-tertiary-container/10 rounded-full blur-[120px] animate-blob-2 pointer-events-none" />
        <div className="absolute top-1/2 left-1/3 w-[300px] h-[300px] bg-secondary/15 rounded-full blur-[90px] animate-blob-3 pointer-events-none" />
        
        {/* Overlay Grid Effect for high-tech premium feel */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.007)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.007)_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />

        <div className="relative z-10 max-w-xl flex flex-col gap-6">
          {/* Top Header */}
          <div className="flex items-center gap-3">
            <img 
              src="/logo.png" 
              alt="wAI Logo" 
              className="h-24 object-contain invert" 
            />
          </div>

          {/* Hero Message */}
          <div>
            <h1 className="font-title text-[2.75rem] font-bold text-white leading-tight mt-md mb-md">
              Customer Segmentation & <span className="text-[#b4c5ff]">Intelligence Copilot</span>
            </h1>
            <p className="text-body-lg text-[#d7e2ff] opacity-90 leading-relaxed">
              Extract actionable intelligence, predictive analytics, value tiers, and orchestrate outreach in a high-fidelity workspace.
            </p>
          </div>
        </div>
      </section>

      {/* Right: Form Container */}
      <section className="flex flex-col flex-1 bg-background justify-center items-center px-md sm:px-lg py-xxl relative">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary-container/5 rounded-full blur-[100px] pointer-events-none" />

        <div className="w-full max-w-md glass-card rounded-2xl p-lg md:p-xl border border-outline-variant shadow-lg relative z-10">
          
          {/* Branding Header */}
          <div className="flex items-center justify-center md:justify-start mb-xl">
            <img 
              src="/logo.png" 
              alt="wAI Logo" 
              className="h-8 object-contain" 
            />
          </div>

          <div className="mb-xl text-center md:text-left">
            <h2 className="font-title text-headline-md font-bold text-on-surface mb-xs">Welcome back</h2>
            <p className="text-body-md text-on-surface-variant">
              Please enter your credentials to access your copilot.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-lg">
            {error && (
              <div className="flex items-center gap-2 p-md bg-error-container text-on-error-container border border-error/35 rounded-xl text-body-md">
                <span className="material-symbols-outlined text-[18px]">error</span>
                {error}
              </div>
            )}

            <div className="space-y-sm">
              <label className="text-label-md text-on-surface-variant block font-medium" htmlFor="email">
                Email Address
              </label>
              <div className="relative group">
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full px-4 py-3 bg-white border border-outline-variant rounded-xl text-on-surface placeholder-on-surface-variant/50 focus:outline-none focus:ring-1 focus:ring-primary/40 focus:border-primary transition-all duration-200"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant/50 text-[18px] group-focus-within:text-primary transition-colors">
                  mail
                </span>
              </div>
            </div>

            <div className="space-y-sm">
              <div className="flex justify-between items-center">
                <label className="text-label-md text-on-surface-variant block font-medium" htmlFor="password">
                  Password
                </label>
              </div>
              <div className="relative group">
                <input
                  id="password"
                  type={showPass ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 bg-white border border-outline-variant rounded-xl text-on-surface placeholder-on-surface-variant/50 focus:outline-none focus:ring-1 focus:ring-primary/40 focus:border-primary transition-all duration-200"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant/50 text-[18px] hover:text-on-surface transition-colors"
                >
                  {showPass ? "visibility" : "visibility_off"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 bg-primary-container text-white font-title text-title-md font-bold rounded-xl shadow-lg hover:bg-primary transition-all duration-200 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <span className="material-symbols-outlined text-[20px] animate-spin">sync</span>
                  Signing in…
                </>
              ) : (
                "Sign in"
              )}
            </button>
          </form>

          <footer className="mt-xl pt-lg border-t border-outline-variant/15 text-center">
            <div className="flex items-center justify-center gap-2 mb-3">
              <span className="material-symbols-outlined text-on-surface-variant/65 text-[15px]">verified_user</span>
              <span className="text-[10px] text-on-surface-variant/65 uppercase tracking-wider font-bold">
                Protected single-tenant environment
              </span>
            </div>
            <div className="bg-surface-container-low/70 border border-outline-variant/30 rounded-xl p-3 text-left">
              <p className="text-[11px] text-on-surface-variant text-center">
                Demo Credentials: <span className="font-semibold text-primary">demo@issm.ai</span> / <span className="font-semibold text-primary">123</span>
              </p>
            </div>
          </footer>
        </div>
      </section>
    </main>
  );
}
