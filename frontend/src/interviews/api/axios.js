import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL
    ? `${import.meta.env.VITE_API_URL}/api/v1/`
    : "/api/v1/",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
  a,
});

export default api;
