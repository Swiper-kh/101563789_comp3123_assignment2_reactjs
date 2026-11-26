import { Alert, Box, Button, CircularProgress, Paper, Typography } from '@mui/material';

export function LoadingState({ label = 'Loading…' }) {
  return (
    <Box role="status" aria-live="polite" sx={{ py: 8, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
      <CircularProgress />
      <Typography color="text.secondary">{label}</Typography>
    </Box>
  );
}

export function ErrorState({ message, onRetry, action }) {
  return (
    <Alert
      severity="error"
      sx={{ my: 2 }}
      action={
        action ||
        (onRetry && (
          <Button color="inherit" size="small" onClick={onRetry}>
            Retry
          </Button>
        ))
      }
    >
      {message}
    </Alert>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <Paper sx={{ py: 6, px: 3, textAlign: 'center' }}>
      <Typography variant="h6" gutterBottom>
        {title}
      </Typography>
      <Typography color="text.secondary" sx={{ mb: action ? 2 : 0 }}>
        {description}
      </Typography>
      {action}
    </Paper>
  );
}
