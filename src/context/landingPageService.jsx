// fetchLandingPageData.js
import apiClient from '../components/hooks-personaliser/apiClient';
import JsonData from '../data/data.json';


export const fetchLandingPageData = async () => {
  try {
    const response = await apiClient.get('/api/landing-page');
    
    // If response is successful (status 200-299)
    if (response.status >= 200 && response.status < 300) {
      return response.data;
    }
    
    // If response status is not OK, fall back to static data
    console.warn('Backend response not OK, falling back to static data');
    return JsonData;
  } catch (error) {
    console.error('Error fetching landing page data, using static data instead:', error);
    return JsonData;
  }
};

export const updateLandingPageData = async (section, keyName, value) => {
  try {
    const response = await apiClient.post(
      `${API_BASE_URL}/${section}/${keyName}`,
      value,
      {
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
    return response.data;
  } catch (error) {
    console.error('Error updating landing page data:', error);
    throw error;
  }
};