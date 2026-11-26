import { Outlet } from 'react-router-dom';
import { Box, Container } from '@mui/material';
import NavBar from './NavBar';

export default function Layout() {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <NavBar />
      <Container component="main" maxWidth="lg" sx={{ flex: 1, py: { xs: 2, md: 4 } }}>
        <Outlet />
      </Container>
      <Box component="footer" sx={{ py: 2, textAlign: 'center', color: 'text.secondary', fontSize: 13 }}>
        COMP3123 Assignment 2 · Employee Management
      </Box>
    </Box>
  );
}
