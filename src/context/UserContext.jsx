import { createContext, useState, useEffect, useMemo, useCallback, useContext } from "react";
import apiClient, { updateApiClientLogout } from "../components/hooks-personaliser/apiClient";

export const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [allUsers, setAllUsers] = useState([]);

  // Memoized logout function
  const logout = useCallback(async () => {
    setLoading(true);
    try {
      console.log("Logging out...");
      await apiClient.post("/api/auth/logout", {});

      setUser(null);
      setIsAuthenticated(false);
      setAllUsers([]);

      // Clear local storage and cookies
      localStorage.clear();
      sessionStorage.clear();

      window.location.href = "/?logout=" + Date.now();
    } catch (error) {
      console.error("Logout failed:", error);
      setUser(null);
      setIsAuthenticated(false);
      window.location.href = "/";
    } finally {
      setLoading(false);
    }
  }, []);

  // Update API client logout when our logout changes
  useEffect(() => {
    updateApiClientLogout(logout);
  }, [logout]);

  // Fetch user details from /api/auth/me
  const fetchUserDetails = useCallback(async () => {
    let isMounted = true;
    setLoading(true);
    try {
      const response = await apiClient.get("/api/auth/me", {
        validateStatus: (status) => status === 200 || status === 401
      });

      console.log("User details response:", response.data.data);

      if (isMounted) {
        if (response.status === 200 && response.data?.data) {
          if (!response.data.data.role) {
            throw new Error("User role missing in response");
          }
          setUser(response.data.data);
          setIsAuthenticated(true);
          return response.data.data;
        } else if (response.status === 401) {
          setIsAuthenticated(false);
          setUser(null);
          throw new Error("Unauthorized");
        }
        throw new Error("Invalid user data");
      }
    } catch (error) {
      if (isMounted) {
        setIsAuthenticated(false);
        setUser(null);
      }
      throw error;
    } finally {
      if (isMounted) {
        setLoading(false);
      }
    }
  }, []);

  // Initialize authentication state
  useEffect(() => {
    const initializeAuthState = async () => {
      try {
        const isHomePage = window.location.pathname === "/";

        if (!user && !(isHomePage && !isAuthenticated)) {
          await fetchUserDetails();
        }
      } catch (error) {
        console.error("Error during initialization:", error);
      }
    };

    initializeAuthState();
  }, [fetchUserDetails, user, isAuthenticated]);

  const fetchActiveUsers = useCallback(async () => {
    let isMounted = true;
    setLoading(true);
    try {
      console.log("Fetching all users...");
      const response = await apiClient.get("/api/users/active-users");

      if (isMounted && response.status === 200) {
        const data = Array.isArray(response.data.data) ? response.data.data : [];
        console.log("Active users fetched successfully:", data);
        setAllUsers(data);
        return data;
      } else {
        console.error("Failed to fetch users. Status:", response.status);
        return null;
      }
    } catch (error) {
      if (isMounted) {
        console.error("Error fetching users:", error);
        if (error.response?.status === 403) {
          console.warn("Access denied.");
          alert("You do not have permission to view active users.");
          window.location.href = "/";
        }
      }
      return null;
    } finally {
      if (isMounted) {
        setLoading(false);
      }
    }
  }, []);

  // Context value
  const contextValue = useMemo(
    () => ({
      user,
      isAuthenticated,
      loading,
      setUser,
      setIsAuthenticated,
      logout,
      fetchUserDetails,
      fetchActiveUsers,
      allUsers,
    }),
    [user, isAuthenticated, loading, allUsers, fetchUserDetails, logout, fetchActiveUsers]
  );

  return <UserContext.Provider value={contextValue}>{children}</UserContext.Provider>;
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
};