import api from "../../interviews/api/axios";
export const login = async (email, password) => {
  const res = await api.post("/auth/login", {
    email,
    password,
  });
  return res.data;
};

export const register = async ({ name, email, password }) => {
  const res = await api.post("/auth/register", {
    name,
    email,
    password,
  });
  return res.data;
};

export const loginWithGoogle = async (credential) => {
  const res = await api.post("/auth/google-login", { credential });
  return res.data;
};

export const logout = async () => {
  const res = await api.post("/auth/logout", {});
  return res.data;
};
