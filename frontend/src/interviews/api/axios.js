
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

console.log("ENV BACKEND URL:", API_URL);

if (!API_URL) {
  throw new Error("VITE_API_URL is missing!");
}

const api = axios.create({
  baseURL: `${API_URL.replace(/\/+$/, "")}/api/v1`,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

console.log("FINAL API URL:", api.defaults.baseURL);

export default api;
