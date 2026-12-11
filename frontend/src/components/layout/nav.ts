import { Atom, BarChart3, BookOpenText, History, LayoutDashboard, Stethoscope, type LucideIcon } from "lucide-react";

export type NavItem = { to: string; label: string; icon: LucideIcon; description: string; group: string };

export const NAV: NavItem[] = [
  { to: "/app", label: "Dashboard", icon: LayoutDashboard, description: "Overview, dataset and model status", group: "Overview" },
  { to: "/app/predict", label: "Live prediction", icon: Stethoscope, description: "Enter clinical data and run the QCNN in real time", group: "Model" },
  { to: "/app/history", label: "My predictions", icon: History, description: "Label, search and delete your saved predictions", group: "Model" },
  { to: "/app/architecture", label: "Quantum architecture", icon: Atom, description: "Qubits, encoding, convolution and pooling", group: "Insights" },
  { to: "/app/performance", label: "Model performance", icon: BarChart3, description: "Cross-validated metrics and comparison", group: "Insights" },
  { to: "/app/research", label: "Research", icon: BookOpenText, description: "Problem, methodology and references", group: "Learn" },
];

export const NAV_GROUPS = [...new Set(NAV.map((n) => n.group))];
