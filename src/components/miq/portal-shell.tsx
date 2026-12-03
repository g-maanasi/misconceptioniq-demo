import type { ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Users,
  FileText,
  Lightbulb,
  MessageSquare,
  BookOpen,
  LogOut,
  ArrowLeft,
  GraduationCap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo, Tag } from "./primitives";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
export function PortalShell({
  children,
  demo = false,
  student = false,
  name = "Teacher",
}: {
  children: ReactNode;
  demo?: boolean;
  student?: boolean;
  name?: string;
}) {
  const nav = useNavigate(),
    qc = useQueryClient();
  return (
    <div className="portal">
      <aside className="sidebar">
        <Logo />
        <div>
          <p className="eyebrow mb-4 px-3">
            {demo ? "Fictional teacher demo" : student ? "Student workspace" : "Teacher workspace"}
          </p>
          <nav aria-label="Workspace navigation">
            {demo ? (
              <>
                <Link
                  to="/demo/$subject"
                  params={{ subject: "math" }}
                  activeProps={{ className: "active" }}
                >
                  <FileText size={18} />
                  Grade 7 Math
                </Link>
                <Link
                  to="/demo/$subject"
                  params={{ subject: "ela" }}
                  activeProps={{ className: "active" }}
                >
                  <BookOpen size={18} />
                  Grade 10 ELA
                </Link>
                <Link to="/">
                  <ArrowLeft size={18} />
                  Back to website
                </Link>
              </>
            ) : student ? (
              <>
                <Link
                  to="/student"
                  activeOptions={{ exact: true }}
                  activeProps={{ className: "active" }}
                >
                  <LayoutDashboard size={18} />
                  My assignments
                </Link>
                <Link to="/student/feedback" activeProps={{ className: "active" }}>
                  <MessageSquare size={18} />
                  My feedback
                </Link>
                <Link to="/student/learning-gaps" activeProps={{ className: "active" }}>
                  <Lightbulb size={18} />
                  Learning goals
                </Link>
                <Link to="/student/progress" activeProps={{ className: "active" }}>
                  <GraduationCap size={18} />
                  My progress
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/teacher"
                  activeOptions={{ exact: true }}
                  activeProps={{ className: "active" }}
                >
                  <LayoutDashboard size={18} />
                  Overview
                </Link>
                <Link to="/teacher/classrooms" activeProps={{ className: "active" }}>
                  <Users size={18} />
                  Classrooms
                </Link>
                <Link to="/teacher/assessments/new" activeProps={{ className: "active" }}>
                  <FileText size={18} />
                  New assignment
                </Link>
                <Link to="/teacher/misconceptions" activeProps={{ className: "active" }}>
                  <Lightbulb size={18} />
                  Class insights
                </Link>
                <Link to="/teacher/feedback" activeProps={{ className: "active" }}>
                  <MessageSquare size={18} />
                  Feedback
                </Link>
                <Link to="/teacher/lessons" activeProps={{ className: "active" }}>
                  <BookOpen size={18} />
                  Mini-lessons
                </Link>
              </>
            )}
          </nav>
        </div>
        <div className="mt-auto sidebar-bottom">
          <div className="text-xs leading-6 text-muted-foreground border-t border-border pt-5">
            {demo ? "Fictional names and responses." : "Every response has a story."}
            <br />
            Teacher judgment comes first.
          </div>
          {!demo && (
            <Button
              className="mt-4"
              variant="ghost"
              onClick={async () => {
                await qc.cancelQueries();
                qc.clear();
                await supabase.auth.signOut();
                void nav({ to: "/login", replace: true });
              }}
            >
              <LogOut size={15} />
              Log out
            </Button>
          )}
        </div>
      </aside>
      <div className="portal-main">
        {demo && (
          <div className="demo-banner">
            Fictional demo · Changes reset when you leave · No real student data
          </div>
        )}
        <header className="portal-topbar">
          <span className="flex gap-2 items-center">
            <GraduationCap size={16} />
            {student ? "Student" : "Teacher"} workspace
          </span>
          <div className="flex gap-3 items-center">
            <Tag>{demo ? "Demo class" : "2026–27"}</Tag>
            <span>{demo ? "Taylor Brooks" : name}</span>
          </div>
        </header>
        <main className="portal-content">{children}</main>
      </div>
    </div>
  );
}
