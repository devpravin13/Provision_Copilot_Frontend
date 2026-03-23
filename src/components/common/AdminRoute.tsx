import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import PageWrapper from "../layout/PageWrapper";

export default function AdminRoute() {
  const { token, role, isLoading } = useAuth();

  if (isLoading) return null;
  if (!token) return <Navigate to="/login" replace />;
  if (role !== "Admin") return <Navigate to="/dashboard" replace />;

  return (
    <PageWrapper>
      <Outlet />
    </PageWrapper>
  );
}