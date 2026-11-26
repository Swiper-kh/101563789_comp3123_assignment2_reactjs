import api from './client';

const BASE = '/emp/employees';

export const listEmployees = () => api.get(BASE).then((r) => r.data.employees);

// Server-side search (owner-scoped, case-insensitive, partial match)
export const searchEmployees = ({ department, position }) => {
  const params = {};
  if (department) params.department = department;
  if (position) params.position = position;
  return api.get(`${BASE}/search`, { params }).then((r) => r.data.employees);
};

export const getEmployee = (id) => api.get(`${BASE}/${id}`).then((r) => r.data.employee);

// formData is a FormData object (multipart/form-data) so a picture can be included.
// Axios sets the multipart Content-Type and boundary automatically.
export const createEmployee = (formData) => api.post(BASE, formData).then((r) => r.data.employee);

export const updateEmployee = (id, formData) => api.put(`${BASE}/${id}`, formData).then((r) => r.data.employee);

export const deleteEmployee = (id) => api.delete(BASE, { params: { eid: id } });
