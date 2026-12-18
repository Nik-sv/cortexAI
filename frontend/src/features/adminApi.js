import api from "../../utils/axios";

export const fetchAdminOverview = async () => {
  const { data } = await api.get("/api/admin/overview");
  return data;
};

export const updateAdminUser = async (userId, payload) => {
  const { data } = await api.patch(`/api/admin/users/${userId}`, payload);
  return data;
};
