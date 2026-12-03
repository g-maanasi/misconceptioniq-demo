import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { ArrowUpRight, Sparkles, ArrowRight, Menu } from "lucide-react";
export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="MisconceptionIQ home">
      <span className="logo-mark">
        <Sparkles size={23} />
      </span>
      <span>
        Misconception<span className="text-sage">IQ</span>
      </span>
    </Link>
  );
}
export function PublicShell({ children }: { children: ReactNode }) {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    void supabase.auth.getUser().then((r) => setSignedIn(!!r.data.user));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(!!session));
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <>
      <header className="public-header">
        <div className="page-width flex items-center justify-between gap-4">
          <Logo />
          <nav aria-label="Main navigation" className="hidden md:flex gap-8 text-sm">
            <Link to="/how-it-works" activeProps={{ className: "text-primary" }}>
              How it works
            </Link>
            <Link to="/for-teachers">For teachers</Link>
            <Link to="/for-students">For students</Link>
          </nav>
          <div className="flex items-center gap-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden"
                  aria-label="Open navigation"
                >
                  <Menu />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                  <Link to="/how-it-works">How it works</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/for-teachers">For teachers</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/for-students">For students</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to={signedIn ? "/teacher" : "/login"}>
                    {signedIn ? "Workspace" : "Log in"}
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="ghost" asChild className="hidden sm:inline-flex">
              <Link to={signedIn ? "/teacher" : "/login"}>{signedIn ? "Workspace" : "Log in"}</Link>
            </Button>
            <Button asChild>
              <Link to={signedIn ? "/teacher" : "/signup"}>
                {signedIn ? "My workspace" : "Get started"} <ArrowUpRight />
              </Link>
            </Button>
          </div>
        </div>
      </header>
      {children}
      <footer className="page-width footer">
        <Logo />
        <span>Small mistakes. Meaningful insights.</span>
        <div className="flex gap-6">
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
        </div>
      </footer>
    </>
  );
}
export function Tag({ children, tone = "sage" }: { children: ReactNode; tone?: string }) {
  return <span className={`tag tag-${tone}`}>{children}</span>;
}
export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="text-muted-foreground mt-2 max-w-2xl">{description}</p>}
      </div>
      {action}
    </div>
  );
}
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty-state">
      <Sparkles className="text-sage mx-auto mb-4" />
      <h2>{title}</h2>
      {children}
    </div>
  );
}
export function DemoLinks() {
  return (
    <div className="flex flex-wrap gap-3">
      <Button variant="outline" asChild>
        <Link to="/demo/$subject" params={{ subject: "math" }}>
          Grade 7 Math demo <ArrowRight />
        </Link>
      </Button>
      <Button variant="outline" asChild>
        <Link to="/demo/$subject" params={{ subject: "ela" }}>
          Grade 10 ELA demo <ArrowRight />
        </Link>
      </Button>
    </div>
  );
}
