import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Button, Center, Paper, PasswordInput, Stack, Text, Title } from '@mantine/core';
import { api } from '../api.js';
import { isLoggedIn, setToken } from '../auth.js';

export default function Login() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  if (isLoggedIn()) return <Navigate to="/" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    if (!password) {
      setError('Password wajib diisi');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { token } = await api.post('/api/auth/login', { password });
      setToken(token);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  return (
    <Center h="100vh" p="md" bg="navy.8">
      <Paper component="form" onSubmit={handleSubmit} p="xl" radius="md" w={360} shadow="md">
        <Stack>
          <div>
            <Title order={2}>Invoice</Title>
            <Text size="sm" c="dimmed">Masuk untuk mengelola invoice</Text>
          </div>
          <PasswordInput
            label="Password"
            value={password}
            onChange={(e) => setPassword(e.currentTarget.value)}
            error={error}
            autoFocus
          />
          <Button type="submit" loading={loading} fullWidth>Masuk</Button>
        </Stack>
      </Paper>
    </Center>
  );
}
