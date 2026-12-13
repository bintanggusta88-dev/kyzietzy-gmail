import { installMediaSkeletonRuntime } from "./components/common/MediaSkeletonRuntime";
import "./index.css";
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { routes } from './routes';
import { withRouteScroll } from "./components/common/RouteScrollManager";

installMediaSkeletonRuntime();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HelmetProvider>
      <RouterProvider router={createBrowserRouter(withRouteScroll(routes))} />
    </HelmetProvider>
  </StrictMode>,
);
