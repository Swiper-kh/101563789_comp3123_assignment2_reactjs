import { Avatar } from '@mui/material';
import { pictureUrl } from '../api/client';

// Profile picture, or the placeholder image when the employee has none
export default function EmployeeAvatar({ employee, size = 40, src }) {
  const name = employee ? `${employee.first_name} ${employee.last_name}` : 'Employee';
  return (
    <Avatar
      src={src || pictureUrl(employee?.profile_picture)}
      alt={`Profile picture of ${name}`}
      sx={{ width: size, height: size, bgcolor: '#e3e8ef', border: '1px solid #d5dce6' }}
      slotProps={{ img: { loading: 'lazy', onError: (e) => { e.currentTarget.src = '/avatar-placeholder.svg'; } } }}
    />
  );
}
