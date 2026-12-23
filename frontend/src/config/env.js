export const env = {
  apiBaseUrl:
    import.meta.env.VITE_API_BASE_URL ||
    (import.meta.env.PROD ? '/api/v1' : 'http://localhost:5000/api/v1'),
  appName: import.meta.env.VITE_APP_NAME || 'FoodOrder',
};
