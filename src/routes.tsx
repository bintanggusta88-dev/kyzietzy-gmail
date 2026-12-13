import { lazy } from "react";
import { Navigate, RouteObject } from "react-router-dom";
import { Layout } from "./layout";
import Splash from "./pages/Splash";
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const Recovery = lazy(() => import("./pages/Recovery"));
const AdminLogin = lazy(() => import("./pages/AdminLogin"));
const AdminForbidden = lazy(() => import("./pages/AdminForbidden"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Gmail = lazy(() => import("./pages/Gmail"));
const History = lazy(() => import("./pages/History"));
const ActivityDetail = lazy(() => import("./pages/ActivityDetail"));
const Profile = lazy(() => import("./pages/Profile"));
const Saldo = lazy(() => import("./pages/Saldo"));
const Settings = lazy(() => import("./pages/Settings"));
const AdminOverview = lazy(() => import("./pages/admin/AdminOverview"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers"));
const AdminWithdrawals = lazy(() => import("./pages/admin/AdminWithdrawals"));
const AdminDeposits = lazy(() => import("./pages/admin/AdminDeposits"));
const AdminActivities = lazy(() => import("./pages/admin/AdminActivities"));
const AdminAnnouncements = lazy(() => import("./pages/admin/AdminAnnouncements"));
const GeneratedEmail = lazy(() => import("./pages/admin/GeneratedEmail"));
const NotFound = lazy(() => import("./pages/NotFound"));
import AppLayoutRoute from "./pages/wrappers/AppLayoutRoute";
import AdminLayoutRoute from "./pages/wrappers/AdminLayoutRoute";

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { index: true, element: <Splash /> },
      { path: "login", element: <Login /> },
      { path: "registrasi", element: <Register /> },
      { path: "pemulihan", element: <Recovery /> },
      { path: "admin/login", element: <AdminLogin /> },
      { path: "admin/forbidden", element: <AdminForbidden /> },
      {
        element: <AppLayoutRoute />,
        children: [
          { path: "dashboard", element: <Dashboard /> },
          { path: "gmail", element: <Gmail /> },
          { path: "riwayat", element: <History /> },
          { path: "riwayat/:id", element: <ActivityDetail /> },
          { path: "profil", element: <Profile /> },
          { path: "saldo", element: <Saldo /> },
          { path: "pengaturan", element: <Settings /> },
        ],
      },
      {
        element: <AdminLayoutRoute />,
        children: [
          { path: "admin", element: <Navigate to="/admin/setoran" replace /> },
          { path: "admin/ringkasan", element: <AdminOverview /> },
          { path: "admin/pengguna", element: <AdminUsers /> },
          { path: "admin/penarikan", element: <AdminWithdrawals /> },
          { path: "admin/setoran", element: <AdminDeposits /> },
          { path: "admin/generate", element: <GeneratedEmail /> },
          { path: "admin/aktivitas", element: <AdminActivities /> },
          { path: "admin/pengumuman", element: <AdminAnnouncements /> },
        ],
      },
      { path: "*", element: <NotFound /> },
    ],
  },
];
