import { useQuery } from "@tanstack/react-query";

interface AuthUser {
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
  role: 'super_admin' | 'tenant_admin';
  tenantId?: string;
}

export function useAuth() {
  const { data: user, isLoading } = useQuery({
    queryKey: ["/api/auth/user"],
    retry: false,
  });

  const authUser = user as AuthUser | undefined;

  return {
    user: authUser,
    isLoading,
    isAuthenticated: !!authUser,
    isSuperAdmin: authUser?.role === 'super_admin',
    isTenantAdmin: authUser?.role === 'tenant_admin',
    tenantId: authUser?.tenantId,
  };
}