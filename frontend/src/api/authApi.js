import api from './client';

export const signup = (data) => api.post('/user/signup', data).then((r) => r.data);

// identifier can be a username or an email address
export const login = ({ identifier, password }) => {
  const id = identifier.trim();
  const body = id.includes('@') ? { email: id, password } : { username: id, password };
  return api.post('/user/login', body).then((r) => r.data);
};
