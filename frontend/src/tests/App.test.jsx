import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import App from '../App';
import * as healthService from '../services/health.service';

describe('FoodOrder Stage 1 Frontend Foundation', () => {
  test('renders platform shell and displays backend health status', async () => {
    vi.spyOn(healthService, 'fetchApiHealth').mockResolvedValue({
      success: true,
      message: 'FoodOrder API is running',
      data: {
        service: 'foodorder-backend',
        status: 'ok',
        database: 'connected',
        environment: 'test',
      },
    });

    render(<App />);

    expect(
      screen.getByText(/Welcome to FoodOrder Platform/i)
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('foodorder-backend')).toBeInTheDocument();
      expect(screen.getByText('connected')).toBeInTheDocument();
    });
  });
});
