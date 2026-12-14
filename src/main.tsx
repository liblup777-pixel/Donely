import { startCurrency } from "@/lib/currency";
import { PlanProvider } from "@/lib/plan";
import { countActivity } from "./lib/activity";
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { AuthProvider } from "@/lib/auth";
import { LanguageProvider } from "@/lib/i18n";
import { installErrorMonitoring } from "@/lib/monitoring";
import "./index.css";

startCurrency();
installErrorMonitoring();
const developer = location.pathname.replace(/\/$/, "") === "/developer";
const DeveloperScreen = React.lazy(() => import("./components/developer-screen"));
if (!developer) countActivity("visit");

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <LanguageProvider>
      <AuthProvider>
        {developer ?
          <React.Suspense fallback={<p>Загрузка…</p>}><DeveloperScreen /></React.Suspense>
          : <PlanProvider><App /></PlanProvider>}
      </AuthProvider>
    </LanguageProvider>
  </React.StrictMode>
);
