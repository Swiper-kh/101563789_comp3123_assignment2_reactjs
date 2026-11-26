import { useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Box, Button, Divider, Grid, Paper, Stack, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import ConfirmDialog from '../components/ConfirmDialog';
import EmployeeAvatar from '../components/EmployeeAvatar';
import { ErrorState, LoadingState } from '../components/StatusViews';
import { deleteEmployee, getEmployee } from '../api/employeeApi';
import { useNotify } from '../context/NotifyContext';
import { getErrorMessage } from '../utils/errors';
import { formatDate, formatSalary, fullName } from '../utils/format';

function Detail({ label, value }) {
  return (
    <Grid size={{ xs: 12, sm: 6 }}>
      <Typography variant="overline" color="text.secondary">
        {label}
      </Typography>
      <Typography sx={{ fontWeight: 500, wordBreak: 'break-word' }}>{value}</Typography>
    </Grid>
  );
}

export default function EmployeeDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const query = useQuery({ queryKey: ['employee', id], queryFn: () => getEmployee(id) });

  const removeMutation = useMutation({
    mutationFn: () => deleteEmployee(id),
    onSuccess: () => {
      notify(`${fullName(query.data)} was deleted.`);
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.removeQueries({ queryKey: ['employee', id] });
      navigate('/employees', { replace: true });
    },
    onError: (err) => {
      setConfirmOpen(false);
      notify(getErrorMessage(err, 'Could not delete the employee.'), 'error');
    },
  });

  const back = (
    <Button component={RouterLink} to="/employees" startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>
      Back to employees
    </Button>
  );

  if (query.isPending) return <LoadingState label="Loading employee…" />;
  if (query.isError) {
    return (
      <Box>
        {back}
        <ErrorState message={getErrorMessage(query.error, 'Could not load this employee.')} />
      </Box>
    );
  }

  const e = query.data;
  return (
    <Box sx={{ maxWidth: 820, mx: 'auto' }}>
      {back}
      <Paper sx={{ p: { xs: 2, md: 4 } }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} sx={{ alignItems: { sm: 'center' }, mb: 3 }}>
          <EmployeeAvatar employee={e} size={120} />
          <Box sx={{ flex: 1 }}>
            <Typography variant="h4" component="h1">
              {fullName(e)}
            </Typography>
            <Typography color="text.secondary" variant="h6" component="p">
              {e.position} · {e.department}
            </Typography>
          </Box>
          <Stack direction="row" spacing={1}>
            <Button variant="contained" startIcon={<EditIcon />} component={RouterLink} to={`/employees/${e._id}/edit`}>
              Update
            </Button>
            <Button variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => setConfirmOpen(true)}>
              Delete
            </Button>
          </Stack>
        </Stack>
        <Divider sx={{ mb: 3 }} />
        <Grid container spacing={3}>
          <Detail label="First name" value={e.first_name} />
          <Detail label="Last name" value={e.last_name} />
          <Detail label="Email" value={e.email} />
          <Detail label="Position" value={e.position} />
          <Detail label="Department" value={e.department} />
          <Detail label="Salary" value={formatSalary(e.salary)} />
          <Detail label="Date of joining" value={formatDate(e.date_of_joining)} />
          <Detail label="Employee ID" value={e._id} />
          <Detail label="Created" value={formatDate(e.created_at)} />
          <Detail label="Last updated" value={formatDate(e.updated_at)} />
        </Grid>
      </Paper>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete employee?"
        message={`This will permanently delete ${fullName(e)} and their profile picture.`}
        loading={removeMutation.isPending}
        onConfirm={() => removeMutation.mutate()}
        onClose={() => setConfirmOpen(false)}
      />
    </Box>
  );
}
