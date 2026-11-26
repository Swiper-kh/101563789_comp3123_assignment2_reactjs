import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Box, Button, Chip, IconButton, InputAdornment, LinearProgress, Paper, Stack, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, TextField, Tooltip, Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ClearIcon from '@mui/icons-material/Clear';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { deleteEmployee, listEmployees, searchEmployees } from '../api/employeeApi';
import ConfirmDialog from '../components/ConfirmDialog';
import EmployeeAvatar from '../components/EmployeeAvatar';
import { EmptyState, ErrorState, LoadingState } from '../components/StatusViews';
import { useNotify } from '../context/NotifyContext';
import useDebounce from '../hooks/useDebounce';
import { getErrorMessage } from '../utils/errors';
import { formatDate, formatSalary, fullName } from '../utils/format';

const hideOnMobile = { display: { xs: 'none', md: 'table-cell' } };

export default function EmployeeListPage() {
  const navigate = useNavigate();
  const notify = useNotify();
  const queryClient = useQueryClient();

  const [department, setDepartment] = useState('');
  const [position, setPosition] = useState('');
  const [toDelete, setToDelete] = useState(null);

  // Wait until typing pauses before calling the search API
  const filters = useDebounce({ department: department.trim(), position: position.trim() }, 400);
  const searching = Boolean(filters.department || filters.position);

  const query = useQuery({
    queryKey: searching ? ['employees', 'search', filters] : ['employees', 'list'],
    queryFn: () => (searching ? searchEmployees(filters) : listEmployees()),
    placeholderData: keepPreviousData,
  });

  const removeMutation = useMutation({
    mutationFn: (employee) => deleteEmployee(employee._id),
    onSuccess: (_d, employee) => {
      notify(`${fullName(employee)} was deleted.`);
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.removeQueries({ queryKey: ['employee', employee._id] });
      setToDelete(null);
    },
    onError: (err) => {
      notify(getErrorMessage(err, 'Could not delete the employee.'), 'error');
      setToDelete(null);
    },
  });

  const clearSearch = () => {
    setDepartment('');
    setPosition('');
  };

  const employees = query.data || [];

  return (
    <Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, mb: 3 }}>
        <Box>
          <Typography variant="h4" component="h1">
            Employees
          </Typography>
          <Typography color="text.secondary">Only employees you created are shown.</Typography>
        </Box>
        <Button component={RouterLink} to="/employees/add" variant="contained" startIcon={<AddIcon />}>
          Add Employee
        </Button>
      </Stack>

      {/* Search: calls GET /api/v1/emp/employees/search on the server */}
      <Paper component="section" aria-label="Search employees" sx={{ p: 2, mb: 2 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: { md: 'center' } }}>
          <TextField
            id="search-department"
            label="Search by department"
            placeholder="e.g. Engineering"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            size="small"
            fullWidth
            slotProps={{ htmlInput: { maxLength: 100 }, input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> } }}
          />
          <TextField
            id="search-position"
            label="Search by position"
            placeholder="e.g. Developer"
            value={position}
            onChange={(e) => setPosition(e.target.value)}
            size="small"
            fullWidth
            slotProps={{ htmlInput: { maxLength: 100 }, input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> } }}
          />
          <Button
            variant="outlined"
            startIcon={<ClearIcon />}
            onClick={clearSearch}
            disabled={!department && !position}
            sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}
          >
            Clear search
          </Button>
        </Stack>
        {searching && query.isSuccess && (
          <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }} aria-live="polite">
            <Typography variant="body2" color="text.secondary">
              {employees.length} result{employees.length === 1 ? '' : 's'} for
            </Typography>
            {filters.department && <Chip size="small" label={`Department: ${filters.department}`} onDelete={() => setDepartment('')} />}
            {filters.position && <Chip size="small" label={`Position: ${filters.position}`} onDelete={() => setPosition('')} />}
          </Box>
        )}
      </Paper>

      {query.isPending ? (
        <LoadingState label="Loading employees…" />
      ) : query.isError ? (
        <ErrorState message={getErrorMessage(query.error, 'Could not load employees.')} onRetry={() => query.refetch()} />
      ) : employees.length === 0 ? (
        searching ? (
          <EmptyState
            title="No matching employees"
            description="No employees match your search. Try different words or clear the search."
            action={<Button onClick={clearSearch}>Clear search</Button>}
          />
        ) : (
          <EmptyState
            title="No employees yet"
            description="Add your first employee to get started."
            action={<Button component={RouterLink} to="/employees/add" variant="contained" startIcon={<AddIcon />}>Add Employee</Button>}
          />
        )
      ) : (
        <Paper>
          {query.isFetching && <LinearProgress aria-label="Updating results" />}
          <TableContainer>
            <Table aria-label="Employee list">
              <TableHead>
                <TableRow>
                  <TableCell>Photo</TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell sx={hideOnMobile}>Email</TableCell>
                  <TableCell>Position</TableCell>
                  <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Department</TableCell>
                  <TableCell sx={hideOnMobile} align="right">Salary</TableCell>
                  <TableCell sx={hideOnMobile}>Joined</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {employees.map((emp) => (
                  <TableRow key={emp._id} hover>
                    <TableCell>
                      <EmployeeAvatar employee={emp} />
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{fullName(emp)}</TableCell>
                    <TableCell sx={hideOnMobile}>{emp.email}</TableCell>
                    <TableCell>{emp.position}</TableCell>
                    <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>{emp.department}</TableCell>
                    <TableCell sx={hideOnMobile} align="right">{formatSalary(emp.salary)}</TableCell>
                    <TableCell sx={hideOnMobile}>{formatDate(emp.date_of_joining)}</TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      <Tooltip title="View">
                        <IconButton aria-label={`View ${fullName(emp)}`} onClick={() => navigate(`/employees/${emp._id}`)}>
                          <VisibilityIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Edit">
                        <IconButton aria-label={`Edit ${fullName(emp)}`} color="primary" onClick={() => navigate(`/employees/${emp._id}/edit`)}>
                          <EditIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton aria-label={`Delete ${fullName(emp)}`} color="error" onClick={() => setToDelete(emp)}>
                          <DeleteIcon />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete employee?"
        message={toDelete ? `This will permanently delete ${fullName(toDelete)} and their profile picture.` : ''}
        loading={removeMutation.isPending}
        onConfirm={() => removeMutation.mutate(toDelete)}
        onClose={() => setToDelete(null)}
      />
    </Box>
  );
}
