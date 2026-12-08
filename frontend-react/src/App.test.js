import { render, screen } from '@testing-library/react';
import { AuthProvider } from './context/AuthContext';
import LoginPage from './pages/LoginPage';

jest.mock('react-router-dom', () => ({
  useNavigate: () => jest.fn(),
  useLocation: () => ({ state: null }),
}));

test('renders the MediSlot login screen', async () => {
  render(
    <AuthProvider>
      <LoginPage />
    </AuthProvider>
  );
  expect(
    await screen.findByRole('heading', { name: /welcome to medislot/i })
  ).toBeInTheDocument();
});
