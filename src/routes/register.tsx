import { createFileRoute, Link, Navigate, useNavigate } from "@tanstack/react-router";
import { UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AuthLayout } from "@/components/app/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pageHead } from "@/lib/head";
import { library, useApp } from "@/lib/library/store";

export const Route = createFileRoute("/register")({
  head: () => pageHead("Register", "Create a free Maktaba member account to borrow and reserve books."),
  component: Register,
});

function Register() {
  const app = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState("");

  const user = app?.db.users.find((u) => u.id === app.userId);
  if (user) return <Navigate to={user.role === "librarian" ? "/admin" : "/dashboard"} />;

  const field = (key: keyof typeof form) => ({
    id: key,
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const out = library.register(form);
    if (!out.ok) {
      setError(out.reason);
      return;
    }
    toast.success("Account created — welcome to Maktaba");
    void navigate({ to: "/dashboard" });
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join as a member and start borrowing today."
      footer={
        <>
          Already a member?{" "}
          <Link to="/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">Full name</Label>
          <Input {...field("name")} required autoComplete="name" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input {...field("email")} type="email" required autoComplete="email" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Phone (optional)</Label>
          <Input {...field("phone")} type="tel" autoComplete="tel" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input {...field("password")} type="password" required autoComplete="new-password" />
          <p className="text-xs text-muted-foreground">At least 8 characters.</p>
        </div>
        {error ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" className="h-10 w-full rounded-xl">
          <UserPlus /> Create account
        </Button>
      </form>
    </AuthLayout>
  );
}
