export const hasRequiredRole = (user, requiredRole) => {
    if (!user) return false;
  
    if (Array.isArray(requiredRole)) {
      return requiredRole.includes(user.role);
    }
  
    return user.role === requiredRole;
  };