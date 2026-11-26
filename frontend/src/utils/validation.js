// Client-side checks that mirror the backend rules. They only improve usability;
// the backend is still the source of truth.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[a-zA-Z0-9_.]+$/;
const NAME_RE = /^[\p{L}][\p{L}\s'.-]*$/u;

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_MB = 2;

export function validateSignup({ username, email, password, confirmPassword }) {
  const e = {};
  const u = username.trim();
  if (!u) e.username = 'Username is required';
  else if (u.length < 3 || u.length > 30) e.username = 'Username must be 3-30 characters';
  else if (!USERNAME_RE.test(u)) e.username = 'Use only letters, numbers, underscores and dots';

  if (!email.trim()) e.email = 'Email is required';
  else if (!EMAIL_RE.test(email.trim())) e.email = 'Enter a valid email address';

  if (!password) e.password = 'Password is required';
  else if (password.length < 8 || password.length > 64) e.password = 'Password must be 8-64 characters';
  else if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    e.password = 'Password needs an uppercase letter, a lowercase letter and a number';
  }

  if (confirmPassword !== password) e.confirmPassword = 'Passwords do not match';
  return e;
}

export function validateLogin({ identifier, password }) {
  const e = {};
  const id = identifier.trim();
  if (!id) e.identifier = 'Username or email is required';
  else if (id.includes('@') && !EMAIL_RE.test(id)) e.identifier = 'Enter a valid email address';
  if (!password) e.password = 'Password is required';
  return e;
}

export function validateEmployee(v) {
  const e = {};
  const name = (key, label) => {
    const s = v[key].trim();
    if (!s) e[key] = `${label} is required`;
    else if (s.length > 50) e[key] = `${label} must be at most 50 characters`;
    else if (!NAME_RE.test(s)) e[key] = `${label} contains invalid characters`;
  };
  name('first_name', 'First name');
  name('last_name', 'Last name');

  if (!v.email.trim()) e.email = 'Email is required';
  else if (!EMAIL_RE.test(v.email.trim())) e.email = 'Enter a valid email address';

  ['position', 'department'].forEach((key) => {
    const s = v[key].trim();
    if (!s) e[key] = `${key[0].toUpperCase()}${key.slice(1)} is required`;
    else if (s.length > 100) e[key] = 'Must be at most 100 characters';
  });

  const salary = Number(v.salary);
  if (v.salary === '' || v.salary == null) e.salary = 'Salary is required';
  else if (!Number.isFinite(salary) || salary <= 0) e.salary = 'Salary must be a positive number';
  else if (salary > 10000000) e.salary = 'Salary cannot exceed 10,000,000';

  if (!v.date_of_joining) e.date_of_joining = 'Date of joining is required';
  else {
    const d = new Date(v.date_of_joining);
    const limit = new Date();
    limit.setFullYear(limit.getFullYear() + 1);
    if (Number.isNaN(d.getTime())) e.date_of_joining = 'Enter a valid date';
    else if (d.getUTCFullYear() < 1950) e.date_of_joining = 'Date must be after 1950';
    else if (d > limit) e.date_of_joining = 'Date cannot be more than one year in the future';
  }
  return e;
}

// Returns an error message, or null when the file is acceptable
export function validateImage(file) {
  if (!file) return null;
  if (!IMAGE_TYPES.includes(file.type)) return 'Only JPEG, PNG or WebP images are allowed';
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) return `Image must be ${MAX_IMAGE_MB} MB or smaller`;
  return null;
}
