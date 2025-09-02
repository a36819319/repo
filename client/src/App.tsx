import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/hooks/use-theme";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Courses from "@/pages/courses";
import Assignments from "@/pages/assignments";
import Grades from "@/pages/grades";
import Calendar from "@/pages/calendar";
import Sidebar from "@/components/layout/sidebar";
import MobileHeader from "@/components/layout/mobile-header";
import NotificationBanner from "@/components/notifications/notification-banner";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/courses" component={Courses} />
      <Route path="/assignments" component={Assignments} />
      <Route path="/grades" component={Grades} />
      <Route path="/calendar" component={Calendar} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="academic-tracker-theme">
        <TooltipProvider>
          <div className="flex flex-col min-h-screen lg:flex-row">
            <MobileHeader />
            <Sidebar />
            <main className="flex-1 min-h-screen pt-16 lg:pt-0">
              <Router />
            </main>
          </div>
          <NotificationBanner />
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
