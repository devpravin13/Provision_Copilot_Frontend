import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import PageWrapper from "../layout/PageWrapper";

export default function ProtectedRoute() {
  const { token, isLoading } = useAuth();

  if (isLoading) return null;
  if (!token) return <Navigate to="/login" replace />;

  return (
    <PageWrapper>
      <Outlet />
    </PageWrapper>
  );
}