import { createFileRoute, Link, Navigate, useNavigate } from "@tanstack/react-router";
import { BookUser, LogIn, UserRound } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AuthLayout } from "@/components/app/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pageHead } from "@/lib/head";
import { DEMO_LIBRARIAN_EMAIL, DEMO_MEMBER_EMAIL, DEMO_PASSWORD } from "@/lib/library/seed";
import { library, useApp } from "@/lib/library/store";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { q?: string } => {
    const q = search["q"];
    return typeof q === "string" && q ? { q } : {};
  },
  head: () => pageHead("Sign in", "Sign in to Maktaba as a member or a librarian."),
  component: Login,
});

function Login() {
  const app = useApp();
  const navigate = useNavigate();
  const { q } = Route.useSearch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const user = app?.db.users.find((u) => u.id === app.userId);
  if (user) {
    if (user.role === "librarian") return <Navigate to="/admin" />;
    return q ? <Navigate to="/catalog" search={{ q }} /> : <Navigate to="/dashboard" />;
  }

  const fill = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword(DEMO_PASSWORD);
    setError("");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const out = library.login(email, password);
    if (!out.ok) {
      setError(out.reason);
      return;
    }
    toast.success(`Welcome back, ${out.user.name.split(" ")[0] ?? ""}`);
    if (out.user.role === "librarian") void navigate({ to: "/admin" });
    else if (q) void navigate({ to: "/catalog", search: { q } });
    else void navigate({ to: "/dashboard" });
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your Maktaba account."
      footer={
        <>
          No account yet?{" "}
          <Link to="/register" className="font-medium text-primary hover:underline">
            Register
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" className="h-10 w-full rounded-xl">
          <LogIn /> Sign in
        </Button>
      </form>

      <div className="mt-6 rounded-xl border bg-muted/40 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Demo accounts
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Button type="button" variant="outline" onClick={() => fill(DEMO_MEMBER_EMAIL)}>
            <UserRound /> Fill member
          </Button>
          <Button type="button" variant="outline" onClick={() => fill(DEMO_LIBRARIAN_EMAIL)}>
            <BookUser /> Fill librarian
          </Button>
        </div>
      </div>
    </AuthLayout>
  );
}
