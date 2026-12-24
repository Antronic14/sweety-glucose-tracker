import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReadingForm from '../components/readings/ReadingForm.jsx';
import { getTodayDateString } from '../utils/dateUtils.js';

describe('ReadingForm', () => {
  const today = getTodayDateString();

  it('renders date, time slot, glucose value fields and action buttons', () => {
    render(
      <ReadingForm
        initialValues={{ date: today, slot: '', value: '' }}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    expect(screen.getByLabelText(/date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/time slot/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/glucose value/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /save reading/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
  });

  it('shows validation error when glucose value is missing', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <ReadingForm
        initialValues={{ date: today, slot: 'MORNING_FASTING', value: '' }}
        onSubmit={onSubmit}
      />
    );

    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(await screen.findByText('Please enter a glucose value.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects values below 40 and above 600', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <ReadingForm
        initialValues={{ date: today, slot: 'MORNING_FASTING', value: '' }}
        onSubmit={onSubmit}
      />
    );

    const input = screen.getByLabelText(/glucose value/i);
    await user.type(input, '39');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(await screen.findByText('Value must be between 40 and 600 mg/dl.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await user.clear(input);
    await user.type(input, '601');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(await screen.findByText('Value must be between 40 and 600 mg/dl.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects decimal glucose values', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <ReadingForm
        initialValues={{ date: today, slot: 'AFTER_LUNCH', value: '' }}
        onSubmit={onSubmit}
      />
    );

    await user.type(screen.getByLabelText(/glucose value/i), '125.5');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(await screen.findByText('Value must be between 40 and 600 mg/dl.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits valid reading payload on submit', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <ReadingForm
        initialValues={{ date: today, slot: '', value: '' }}
        onSubmit={onSubmit}
      />
    );

    await user.selectOptions(screen.getByLabelText(/time slot/i), 'AFTER_LUNCH');
    await user.type(screen.getByLabelText(/glucose value/i), '135');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        date: today,
        slot: 'AFTER_LUNCH',
        value: 135,
      });
    });
  });

  it('displays backend duplicate-slot error message', () => {
    render(
      <ReadingForm
        initialValues={{ date: today, slot: 'AFTER_LUNCH', value: '140' }}
        onSubmit={vi.fn()}
        serverError="You already have an After lunch reading for this date."
      />
    );

    expect(
      screen.getByText('You already have an After lunch reading for this date.')
    ).toBeInTheDocument();
  });

  it('disables submit and cancel buttons while submitting', () => {
    render(
      <ReadingForm
        initialValues={{ date: today, slot: 'MORNING_FASTING', value: '100' }}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
        isSubmitting
      />
    );

    expect(screen.getByRole('button', { name: /save reading/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /cancel/i })).toBeDisabled();
  });
});
