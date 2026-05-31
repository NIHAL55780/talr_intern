import { createBrowserRouter, Navigate } from "react-router";
import { Layout } from "./components/Layout";
import { Dashboard } from "./pages/Dashboard";
import { Content } from "./pages/Content";
import { Radar } from "./pages/Radar";
import { Experiments } from "./pages/Experiments";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, Component: Dashboard },
      { path: "content", Component: Content },
      { path: "discover", element: <Navigate to="/content" replace /> },
      { path: "create", element: <Navigate to="/content" replace /> },
      { path: "hooks", element: <Navigate to="/content" replace /> },
      { path: "remix", element: <Navigate to="/content" replace /> },
      { path: "radar", Component: Radar },
      { path: "experiments", Component: Experiments },
    ],
  },
]);
