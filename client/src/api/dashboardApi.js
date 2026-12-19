import api from "./axios";

export const getSummary = () => api.get("/dashboard/summary");
export const getTrends = (days = 7) => api.get("/dashboard/trends", { params: { days } });
