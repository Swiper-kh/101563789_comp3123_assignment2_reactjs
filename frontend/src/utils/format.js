const money = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 2 });

export const formatSalary = (value) => (value == null ? '—' : money.format(value));

// Dates are stored as midnight UTC, so format in UTC to avoid an off-by-one day
export const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
    : '—';

// yyyy-mm-dd for <input type="date">
export const toDateInput = (value) => (value ? new Date(value).toISOString().slice(0, 10) : '');

export const fullName = (e) => `${e.first_name} ${e.last_name}`;
