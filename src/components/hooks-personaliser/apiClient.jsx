import axios from "axios";

let apiClient = null;
let currentLogout = () => {
  console.warn("Using temporary logout - UserContext not ready yet");
  window.location.href = "/";
};

async function loadBaseUrl() {
  try {
    const res = await fetch("/config/backend-url");
    
    // Handle failed request
    if (!res.ok) {
      console.warn("Backend URL endpoint failed, using .env fallback");
      return null;
    }
    
    const data = await res.json();
    
    // Check for empty response or missing baseUrl
    if (!data || !data.baseUrl || data.baseUrl.trim() === "") {
      console.warn("Empty or invalid backend URL response, using .env fallback");
      return null;
    }
    
    return data.baseUrl;
  } catch (error) {
    console.error("Error fetching backend URL:", error);
    return null;
  }
}

export const initializeApiClient = async () => {
  try {
    // Try backend first, then fallback to .env
    const backendUrl = await loadBaseUrl();
    const baseURL = backendUrl || process.env.REACT_APP_API_URL;
    
    if (!baseURL) {
      throw new Error(
        "No API base URL configured. " +
        "Please set REACT_APP_API_URL in .env or ensure backend returns valid URL"
      );
    }

    apiClient = axios.create({
      baseURL,
      withCredentials: true,
      headers: { 
        Accept: "application/json",
        "Content-Type": "application/json"
      },
    });

    // Response interceptor
    apiClient.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          console.warn("Unauthorized - triggering logout");
          currentLogout();
        } else if (error.response?.status === 403) {
          console.warn("Forbidden access detected");
          alert("You don't have permission for this action");
          window.location.href = "/";
        } else if (error.response?.status >= 500) {
          console.error("Server error:", error.response.status);
          alert("Server error. Please try again later.");
        }
        return Promise.reject(error);
      }
    );

    console.log(`API Client initialized with base URL: ${baseURL}`);
    return apiClient;
  } catch (error) {
    console.error("API Client initialization failed:", error);
    throw error;
  }
};

export const updateApiClientLogout = (logout) => {
  if (typeof logout !== 'function') {
    console.error("Invalid logout function provided");
    return;
  }
  currentLogout = logout;
  console.log("API Client logout handler updated");
};

// Proxy for direct API usage
const apiClientProxy = new Proxy({}, {
  get(target, prop) {
    if (!apiClient) {
      throw new Error(
        "API client not initialized. " +
        "Call initializeApiClient() before making requests."
      );
    }
    return apiClient[prop];
  }
});

export default apiClientProxy;