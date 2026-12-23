const RAW_API_BASE = (import.meta.env.VITE_API_URL || '/api').trim();
const API_BASE = RAW_API_BASE.replace(/([^:]\/)\/+/g, '$1').replace(/\/+$/, '');

const TOKEN_KEY = 'soulscript_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  let data = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await res.json();
  }

  if (!res.ok) {
    const err = new Error(data?.error || 'Request failed. Please try again.');
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  // Auth
  signup: (body) => request('/auth/signup', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  googleAuth: (body) => request('/auth/google', { method: 'POST', body: JSON.stringify(body || {}) }),
  forgotPassword: (email) => request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (body) => request('/auth/reset-password', { method: 'POST', body: JSON.stringify(body) }),
  me: () => request('/auth/me'),
  logout: () => request('/auth/logout', { method: 'POST' }),

  // Categories
  categories: () => request('/categories'),

  // Stories
  feed: () => request('/stories/feed'),
  stories: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        qs.set(k, String(v));
      }
    });
    const query = qs.toString();
    return request(`/stories${query ? `?${query}` : ''}`);
  },
  myStories: () => request('/stories/mine'),
  story: (idOrSlug) => request(`/stories/${encodeURIComponent(idOrSlug)}`),
  createStory: (body) => request('/stories', { method: 'POST', body: JSON.stringify(body) }),
  updateStory: (id, body) => request(`/stories/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteStory: (id) => request(`/stories/${id}`, { method: 'DELETE' }),
  toggleLike: (id) => request(`/stories/${id}/like`, { method: 'POST' }),
  toggleBookmark: (id) => request(`/stories/${id}/bookmark`, { method: 'POST' }),

  // Comments
  comments: (storyId) => request(`/comments/story/${storyId}`),
  postComment: (storyId, body) => request(`/comments/story/${storyId}`, { method: 'POST', body: JSON.stringify(body) }),
  deleteComment: (id) => request(`/comments/${id}`, { method: 'DELETE' }),

  // Users
  writers: (q = '') => request(`/users/writers${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  myBookmarks: () => request('/users/me/bookmarks'),
  myNotifications: () => request('/users/me/notifications'),
  followers: (username) => request(`/users/${encodeURIComponent(username)}/followers`),
  following: (username) => request(`/users/${encodeURIComponent(username)}/following`),
  profile: (username) => request(`/users/${encodeURIComponent(username)}`),
  updateProfile: (body) => request('/users/me', { method: 'PUT', body: JSON.stringify(body) }),
  uploadAvatar: (dataUrl) => request('/users/me/avatar', { method: 'POST', body: JSON.stringify({ dataUrl }) }),
  removeAvatar: () => request('/users/me/avatar', { method: 'DELETE' }),
  toggleFollow: (username) => request(`/users/${encodeURIComponent(username)}/follow`, { method: 'POST' }),
};
