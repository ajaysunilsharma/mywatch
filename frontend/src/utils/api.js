import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
});

export const getWatches = (params = {}) => {
  const clean = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      clean[k] = v;
    }
  });
  return api.get('/watches', { params: clean });
};

export const getFacets = () => api.get('/watches/facets');

export const getGeo = () => api.get('/meta/geo');

export const getMyVotes = () => api.get('/watches/my-votes');

export const checkDuplicateWatch = (brand, model) =>
  api.get('/watches/check-duplicate', { params: { brand, model } });

export const autofillWatch = (brand, model) =>
  api.get('/watches/autofill', { params: { brand, model } });

export const verifyWatch = (id) => api.post(`/watches/${id}/verify`);

export const uploadWatchPhoto = (id, formData) =>
  api.post(`/watches/${id}/photo`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });

export const searchWatches = (query) => {
  return api.get('/watches/search', { params: { query } });
};

export const getWatch = (id) => api.get(`/watches/${id}`);

export const createWatch = (formData) => {
  return api.post('/watches', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const getReviews = (watchId, page = 0, size = 10) => {
  return api.get(`/watches/${watchId}/reviews`, { params: { page, size } });
};

export const createReview = (watchId, formData) => {
  return api.post(`/watches/${watchId}/reviews`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const voteWatch = (watchId, vote) => {
  return api.post(`/watches/${watchId}/vote`, { vote });
};

export const deleteWatch = (id) => api.delete(`/watches/${id}`);

export const updateWatch = (id, formData) => {
  return api.put(`/watches/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export default api;
