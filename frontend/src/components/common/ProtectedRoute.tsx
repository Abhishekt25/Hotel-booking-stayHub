import { Navigate, Outlet, useLocation } from "react-router-dom";
import useAuthStore from "../../store/authStore";
import { UserRole } from "../../types";

interface ProtectedRouteProps {
  roles?: UserRole[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ roles }) => {
  const { user } = useAuthStore();
  const location = useLocation();

  if (!user) {
    // Redirect to the correct login page based on which area they tried to access
    const path = location.pathname;
    let loginPath = "/login"; // default: customer login
    if (path.startsWith("/admin")) loginPath = "/admin/login";
    else if (path.startsWith("/owner")) loginPath = "/owner/login";
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    // Wrong role — send them to their correct dashboard
    const redirectMap: Record<UserRole, string> = {
      admin: "/admin",
      owner: "/owner",
      customer: "/",
    };
    return <Navigate to={redirectMap[user.role] ?? "/"} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
