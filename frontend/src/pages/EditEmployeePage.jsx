import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Box, Button, Typography } from '@mui/material';
import EmployeeForm from '../components/EmployeeForm';
import { ErrorState, LoadingState } from '../components/StatusViews';
import { getEmployee, updateEmployee } from '../api/employeeApi';
import { useNotify } from '../context/NotifyContext';
import { getErrorMessage, getFieldErrors } from '../utils/errors';
import { fullName, toDateInput } from '../utils/format';

export default function EditEmployeePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const notify = useNotify();
  const queryClient = useQueryClient();

  const query = useQuery({ queryKey: ['employee', id], queryFn: () => getEmployee(id) });

  const mutation = useMutation({
    mutationFn: (data) => updateEmployee(id, data),
    onSuccess: (employee) => {
      queryClient.setQueryData(['employee', id], employee);
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      notify(`${fullName(employee)} was updated.`);
      navigate(`/employees/${id}`);
    },
  });

  if (query.isPending) return <LoadingState label="Loading employee…" />;
  if (query.isError) {
    return (
      <ErrorState
        message={getErrorMessage(query.error, 'Could not load this employee.')}
        action={<Button color="inherit" size="small" component={RouterLink} to="/employees">Back to list</Button>}
      />
    );
  }

  const e = query.data;
  const initialValues = {
    first_name: e.first_name,
    last_name: e.last_name,
    email: e.email,
    position: e.position,
    department: e.department,
    salary: String(e.salary),
    date_of_joining: toDateInput(e.date_of_joining),
  };

  return (
    <Box sx={{ maxWidth: 820, mx: 'auto' }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Update Employee
      </Typography>
      <EmployeeForm
        key={e._id}
        initialValues={initialValues}
        existingEmployee={e}
        onSubmit={(data) => mutation.mutate(data)}
        onCancel={() => navigate(`/employees/${id}`)}
        submitting={mutation.isPending}
        submitLabel="Save changes"
        serverError={mutation.isError ? getErrorMessage(mutation.error, 'Could not update the employee.') : null}
        serverFieldErrors={getFieldErrors(mutation.error)}
      />
    </Box>
  );
}
