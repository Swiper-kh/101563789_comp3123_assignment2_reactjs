import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { Alert, Button, CircularProgress, Link, Stack, TextField, Typography } from '@mui/material';
import AuthCard from './AuthCard';
import { signup } from '../api/authApi';
import { useNotify } from '../context/NotifyContext';
import { getErrorMessage, getFieldErrors } from '../utils/errors';
import { validateSignup } from '../utils/validation';

const FIELDS = [
  { name: 'username', label: 'Username', autoComplete: 'username', help: '3-30 characters: letters, numbers, _ or .' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', help: '8+ characters with uppercase, lowercase and a number' },
  { name: 'confirmPassword', label: 'Confirm password', type: 'password', autoComplete: 'new-password' },
];

export default function SignupPage() {
  const navigate = useNavigate();
  const notify = useNotify();
  const [values, setValues] = useState({ username: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});

  const mutation = useMutation({
    mutationFn: ({ username, email, password }) => signup({ username: username.trim(), email: email.trim(), password }),
    onSuccess: (_data, vars) => {
      notify('Account created. You can log in now.');
      navigate('/login', {
        replace: true,
        state: { identifier: vars.username.trim(), notice: { severity: 'success', text: 'Account created. Please log in.' } },
      });
    },
    onError: (err) => setErrors((prev) => ({ ...prev, ...getFieldErrors(err) })),
  });

  const handleChange = (e) => {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
    if (errors[e.target.name]) setErrors((er) => ({ ...er, [e.target.name]: undefined }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = validateSignup(values);
    setErrors(found);
    if (Object.keys(found).length === 0) mutation.mutate(values);
  };

  const status = mutation.error?.response?.status;

  return (
    <AuthCard title="Create an account" subtitle="Sign up to start managing your employees.">
      {mutation.isError && (
        <Alert severity={status === 429 ? 'warning' : 'error'} sx={{ mb: 2 }} role="alert">
          {getErrorMessage(mutation.error)}
        </Alert>
      )}
      <Stack component="form" noValidate onSubmit={handleSubmit} spacing={2}>
        {FIELDS.map((f, i) => (
          <TextField
            key={f.name}
            id={f.name}
            name={f.name}
            label={f.label}
            type={f.type || 'text'}
            value={values[f.name]}
            onChange={handleChange}
            error={Boolean(errors[f.name])}
            helperText={errors[f.name] || f.help}
            autoComplete={f.autoComplete}
            autoFocus={i === 0}
            required
            disabled={mutation.isPending}
          />
        ))}
        <Button
          type="submit"
          variant="contained"
          size="large"
          disabled={mutation.isPending}
          startIcon={mutation.isPending ? <CircularProgress size={18} color="inherit" /> : null}
        >
          {mutation.isPending ? 'Creating account…' : 'Sign up'}
        </Button>
        <Typography variant="body2" sx={{ textAlign: 'center' }}>
          Already have an account?{' '}
          <Link component={RouterLink} to="/login">
            Log in
          </Link>
        </Typography>
      </Stack>
    </AuthCard>
  );
}
