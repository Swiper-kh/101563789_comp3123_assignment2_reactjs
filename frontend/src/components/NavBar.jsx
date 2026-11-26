import { useState } from 'react';
import { Link as RouterLink, NavLink } from 'react-router-dom';
import { AppBar, Box, Button, Chip, IconButton, Menu, MenuItem, Toolbar, Typography } from '@mui/material';
import BadgeIcon from '@mui/icons-material/Badge';
import MenuIcon from '@mui/icons-material/Menu';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonIcon from '@mui/icons-material/Person';
import { useAuth } from '../context/AuthContext';

const navSx = { color: 'inherit', '&.active': { bgcolor: 'rgba(255,255,255,0.15)' } };

// Navigation changes depending on whether the user is logged in
export default function NavBar() {
  const { isAuthenticated, user, logout } = useAuth();
  const [anchor, setAnchor] = useState(null);

  const links = isAuthenticated
    ? [{ to: '/employees', label: 'Employees', end: true }, { to: '/employees/add', label: 'Add Employee' }]
    : [{ to: '/login', label: 'Log in' }, { to: '/signup', label: 'Sign up' }];

  const handleLogout = () => {
    setAnchor(null);
    logout({ severity: 'success', text: 'You have been logged out.' });
  };

  return (
    <AppBar position="sticky" color="primary">
      <Toolbar sx={{ gap: 1 }}>
        <BadgeIcon aria-hidden />
        <Typography
          component={RouterLink}
          to={isAuthenticated ? '/employees' : '/login'}
          variant="h6"
          sx={{ color: 'inherit', textDecoration: 'none', fontWeight: 700, flexGrow: 1 }}
        >
          EmployeeHub
        </Typography>

        {/* Desktop */}
        <Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 1 }}>
          {links.map((l) => (
            <Button key={l.to} component={NavLink} to={l.to} end={l.end} sx={navSx}>
              {l.label}
            </Button>
          ))}
          {isAuthenticated && (
            <>
              <Chip
                icon={<PersonIcon />}
                label={user?.username || 'Account'}
                size="small"
                sx={{ bgcolor: 'rgba(255,255,255,0.15)', color: 'inherit', '& .MuiChip-icon': { color: 'inherit' } }}
              />
              <Button color="inherit" variant="outlined" startIcon={<LogoutIcon />} onClick={handleLogout}>
                Logout
              </Button>
            </>
          )}
        </Box>

        {/* Mobile */}
        <Box sx={{ display: { xs: 'flex', sm: 'none' } }}>
          <IconButton color="inherit" aria-label="Open menu" onClick={(e) => setAnchor(e.currentTarget)}>
            <MenuIcon />
          </IconButton>
          <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
            {links.map((l) => (
              <MenuItem key={l.to} component={RouterLink} to={l.to} onClick={() => setAnchor(null)}>
                {l.label}
              </MenuItem>
            ))}
            {isAuthenticated && <MenuItem onClick={handleLogout}>Logout ({user?.username})</MenuItem>}
          </Menu>
        </Box>
      </Toolbar>
    </AppBar>
  );
}
