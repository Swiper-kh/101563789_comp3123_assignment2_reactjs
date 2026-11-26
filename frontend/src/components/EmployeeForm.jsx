import { useEffect, useRef, useState } from 'react';
import {
  Alert, Box, Button, Checkbox, CircularProgress, FormControlLabel, FormHelperText, Grid, InputAdornment, Paper, Stack,
  TextField, Typography,
} from '@mui/material';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import EmployeeAvatar from './EmployeeAvatar';
import { IMAGE_TYPES, MAX_IMAGE_MB, validateEmployee, validateImage } from '../utils/validation';

export const EMPTY_EMPLOYEE = {
  first_name: '',
  last_name: '',
  email: '',
  position: '',
  department: '',
  salary: '',
  date_of_joining: '',
};

const FIELDS = [
  { name: 'first_name', label: 'First name', autoComplete: 'given-name' },
  { name: 'last_name', label: 'Last name', autoComplete: 'family-name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'position', label: 'Position' },
  { name: 'department', label: 'Department' },
  { name: 'salary', label: 'Salary', type: 'number' },
  { name: 'date_of_joining', label: 'Date of joining', type: 'date' },
];

// Shared by Add and Edit. Builds a FormData (multipart/form-data) so a picture can be sent.
export default function EmployeeForm({
  initialValues = EMPTY_EMPLOYEE,
  existingEmployee,
  onSubmit,
  onCancel,
  submitting,
  submitLabel,
  serverError,
  serverFieldErrors = {},
}) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [fileError, setFileError] = useState('');
  const [removePicture, setRemovePicture] = useState(false);
  const fileInput = useRef(null);

  // Show backend field errors next to the matching inputs
  const serverErrorsKey = JSON.stringify(serverFieldErrors);
  useEffect(() => {
    const fromServer = JSON.parse(serverErrorsKey);
    if (Object.keys(fromServer).length) setErrors((prev) => ({ ...prev, ...fromServer }));
  }, [serverErrorsKey]);

  // Free the preview object URL when it changes or the form unmounts
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((err) => ({ ...err, [name]: undefined }));
  };

  const handleFile = (e) => {
    const chosen = e.target.files?.[0];
    e.target.value = ''; // allow choosing the same file again
    if (!chosen) return;
    const problem = validateImage(chosen);
    if (problem) {
      setFileError(problem);
      return;
    }
    setFileError('');
    setFile(chosen);
    setRemovePicture(false);
    setPreview(URL.createObjectURL(chosen));
  };

  const clearFile = () => {
    setFile(null);
    setPreview(null);
    setFileError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = validateEmployee(values);
    setErrors(found);
    if (Object.keys(found).length || fileError) return;

    const data = new FormData();
    Object.entries(values).forEach(([key, value]) => data.append(key, String(value).trim()));
    if (file) data.append('profile_picture', file);
    else if (removePicture) data.append('remove_picture', 'true');
    onSubmit(data);
  };

  const hasExisting = Boolean(existingEmployee?.profile_picture);

  return (
    <Paper component="form" noValidate onSubmit={handleSubmit} sx={{ p: { xs: 2, md: 4 } }}>
      {serverError && (
        <Alert severity="error" sx={{ mb: 3 }} role="alert">
          {serverError}
        </Alert>
      )}

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, mb: 4 }}>
        <EmployeeAvatar
          employee={removePicture ? null : existingEmployee}
          src={preview || (removePicture ? '/avatar-placeholder.svg' : undefined)}
          size={96}
        />
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
            Profile picture
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            JPEG, PNG or WebP, up to {MAX_IMAGE_MB} MB. Optional.
          </Typography>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
            <Button variant="outlined" startIcon={<PhotoCameraIcon />} onClick={() => fileInput.current?.click()} disabled={submitting}>
              {file || hasExisting ? 'Change image' : 'Choose image'}
            </Button>
            {file && (
              <Button onClick={clearFile} disabled={submitting}>
                Undo
              </Button>
            )}
            {hasExisting && !file && (
              <FormControlLabel
                control={<Checkbox checked={removePicture} onChange={(e) => setRemovePicture(e.target.checked)} />}
                label="Remove current picture"
              />
            )}
          </Stack>
          <input
            ref={fileInput}
            id="profile_picture"
            type="file"
            accept={IMAGE_TYPES.join(',')}
            hidden
            onChange={handleFile}
            aria-label="Profile picture file"
          />
          {file && (
            <FormHelperText>
              Selected: {file.name} ({Math.max(1, Math.round(file.size / 1024))} KB)
            </FormHelperText>
          )}
          {(fileError || serverFieldErrors.profile_picture) && (
            <FormHelperText error role="alert">
              {fileError || serverFieldErrors.profile_picture}
            </FormHelperText>
          )}
        </Box>
      </Stack>

      <Grid container spacing={2.5}>
        {FIELDS.map((f) => (
          <Grid key={f.name} size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              required
              id={f.name}
              name={f.name}
              label={f.label}
              type={f.type || 'text'}
              value={values[f.name]}
              onChange={handleChange}
              error={Boolean(errors[f.name])}
              helperText={errors[f.name] || ' '}
              autoComplete={f.autoComplete || 'off'}
              disabled={submitting}
              slotProps={{
                inputLabel: f.type === 'date' ? { shrink: true } : undefined,
                input: f.name === 'salary' ? { startAdornment: <InputAdornment position="start">$</InputAdornment> } : undefined,
                htmlInput: f.name === 'salary' ? { min: 0, step: '0.01' } : undefined,
              }}
            />
          </Grid>
        ))}
      </Grid>

      <Stack direction="row" spacing={2} sx={{ justifyContent: 'flex-end', mt: 2 }}>
        <Button onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="contained"
          disabled={submitting}
          startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : null}
        >
          {submitting ? 'Saving…' : submitLabel}
        </Button>
      </Stack>
    </Paper>
  );
}
