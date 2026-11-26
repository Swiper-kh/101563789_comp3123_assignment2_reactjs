import { useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { Alert, Button, CircularProgress, IconButton, InputAdornment, Link, Stack, TextField, Typography } from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import AuthCard from './AuthCard';
import { login as loginRequest } from '../api/authApi';
import { useAuth } from '../context/AuthContext';
import { useNotify } from '../context/NotifyContext';
import { getErrorMessage } from '../utils/errors';
import { validateLogin } from '../utils/validation';

export default function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const notify = useNotify();
  const notice = location.state?.notice;

  const [values, setValues] = useState({ identifier: location.state?.identifier || '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  const mutation = useMutation({
    mutationFn: loginRequest,
    onSuccess: (data) => {
      login(data.token, data.user);
      notify(`Welcome back, ${data.user.username}!`);
      navigate('/employees', { replace: true });
    },
  });

  const handleChange = (e) => {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
    if (errors[e.target.name]) setErrors((er) => ({ ...er, [e.target.name]: undefined }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = validateLogin(values);
    setErrors(found);
    if (Object.keys(found).length === 0) mutation.mutate(values);
  };

  const status = mutation.error?.response?.status;
  const serverMessage = mutation.isError
    ? status === 401
      ? 'Invalid username/email or password.'
      : getErrorMessage(mutation.error)
    : null;

  return (
    <AuthCard title="Log in" subtitle="Manage your employees securely.">
      {notice && !mutation.isError && (
        <Alert severity={notice.severity || 'info'} sx={{ mb: 2 }}>
          {notice.text}
        </Alert>
      )}
      {serverMessage && (
        <Alert severity={status === 429 ? 'warning' : 'error'} sx={{ mb: 2 }} role="alert">
          {serverMessage}
        </Alert>
      )}

      <Stack component="form" noValidate onSubmit={handleSubmit} spacing={2}>
        <TextField
          id="identifier"
          name="identifier"
          label="Username or email"
          value={values.identifier}
          onChange={handleChange}
          error={Boolean(errors.identifier)}
          helperText={errors.identifier}
          autoComplete="username"
          required
          autoFocus
          disabled={mutation.isPending}
        />
        <TextField
          id="password"
          name="password"
          label="Password"
          type={showPassword ? 'text' : 'password'}
          value={values.password}
          onChange={handleChange}
          error={Boolean(errors.password)}
          helperText={errors.password}
          autoComplete="current-password"
          required
          disabled={mutation.isPending}
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((s) => !s)}
                    edge="end"
                  >
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />
        <Button
          type="submit"
          variant="contained"
          size="large"
          disabled={mutation.isPending}
          startIcon={mutation.isPending ? <CircularProgress size={18} color="inherit" /> : null}
        >
          {mutation.isPending ? 'Logging in…' : 'Log in'}
        </Button>
        <Typography variant="body2" sx={{ textAlign: 'center' }}>
          No account?{' '}
          <Link component={RouterLink} to="/signup">
            Sign up
          </Link>
        </Typography>
      </Stack>
    </AuthCard>
  );
}
