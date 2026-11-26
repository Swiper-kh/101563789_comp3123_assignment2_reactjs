import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Box, Typography } from '@mui/material';
import EmployeeForm from '../components/EmployeeForm';
import { createEmployee } from '../api/employeeApi';
import { useNotify } from '../context/NotifyContext';
import { getErrorMessage, getFieldErrors } from '../utils/errors';
import { fullName } from '../utils/format';

export default function AddEmployeePage() {
  const navigate = useNavigate();
  const notify = useNotify();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: createEmployee,
    onSuccess: (employee) => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      notify(`${fullName(employee)} was added.`);
      navigate(`/employees/${employee._id}`);
    },
  });

  return (
    <Box sx={{ maxWidth: 820, mx: 'auto' }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Add Employee
      </Typography>
      <EmployeeForm
        onSubmit={(data) => mutation.mutate(data)}
        onCancel={() => navigate('/employees')}
        submitting={mutation.isPending}
        submitLabel="Add employee"
        serverError={mutation.isError ? getErrorMessage(mutation.error, 'Could not add the employee.') : null}
        serverFieldErrors={getFieldErrors(mutation.error)}
      />
    </Box>
  );
}
