import api from "./axios";

export const getIncidents = (params) => api.get("/incidents", { params });
export const getIncident = (id) => api.get(`/incidents/${id}`);
export const createIncident = (data) => api.post("/incidents", data);
export const updateIncident = (id, data) => api.patch(`/incidents/${id}`, data);
export const deleteIncident = (id) => api.delete(`/incidents/${id}`);
