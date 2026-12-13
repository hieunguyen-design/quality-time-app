import { render, screen, fireEvent, within, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import App from '../App';

describe('Family Calendar UI', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(() =>
        Promise.resolve({
          ok: true,
          json: async () => []
        })
      )
    );
  });

  it('renders family group and member names with distinct indicators', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Rivera Family')).toBeInTheDocument();
    });

    // Check family title and code
    expect(screen.getByText(/Code:\s*RIVERA-7721/)).toBeInTheDocument();

    // Check at least 2 family members rendered
    expect(screen.getByText('Alex Rivera')).toBeInTheDocument();
    expect(screen.getByText('Sam Rivera')).toBeInTheDocument();
    expect(screen.getByText('Maya & Leo (Kids)')).toBeInTheDocument();

    // Check member calendars
    expect(screen.getByText("Alex's Work")).toBeInTheDocument();
    expect(screen.getByText("Alex's Personal")).toBeInTheDocument();
    expect(screen.getByText("Sam's Schedule")).toBeInTheDocument();
    expect(screen.getByText('School & Activities')).toBeInTheDocument();
  });

  it('allows switching between Month and Week views', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Rivera Family')).toBeInTheDocument();
    });

    const monthButton = screen.getByRole('button', { name: 'Month' });
    const weekButton = screen.getByRole('button', { name: 'Week' });

    expect(monthButton).toBeInTheDocument();
    expect(weekButton).toBeInTheDocument();
    expect(monthButton).toHaveAttribute('aria-pressed', 'true');

    // Switch to Week view
    fireEvent.click(weekButton);
    expect(weekButton).toHaveAttribute('aria-pressed', 'true');
    expect(monthButton).toHaveAttribute('aria-pressed', 'false');

    // Switch back to Month view
    fireEvent.click(monthButton);
    expect(monthButton).toHaveAttribute('aria-pressed', 'true');
  });

  it('supports Next, Previous, and Today navigation', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Rivera Family')).toBeInTheDocument();
    });

    const todayButton = screen.getByRole('button', { name: 'Today' });
    const prevButton = screen.getByRole('button', { name: /Previous month/i });
    const nextButton = screen.getByRole('button', { name: /Next month/i });

    expect(todayButton).toBeInTheDocument();
    expect(prevButton).toBeInTheDocument();
    expect(nextButton).toBeInTheDocument();

    // Click next
    fireEvent.click(nextButton);
    // Click prev
    fireEvent.click(prevButton);
    // Click today
    fireEvent.click(todayButton);
  });

  it('allows toggling calendar visibility via sidebar checkboxes', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Rivera Family')).toBeInTheDocument();
    });

    const workCheckbox = screen.getByRole('checkbox', { name: "Show Alex's Work" });
    expect(workCheckbox).toBeChecked();

    // Toggle off
    fireEvent.click(workCheckbox);
    expect(workCheckbox).not.toBeChecked();

    // Toggle back on
    fireEvent.click(workCheckbox);
    expect(workCheckbox).toBeChecked();
  });

  it('opens and closes event detail modal when an event is clicked', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Rivera Family')).toBeInTheDocument();
    });

    // Find any event button rendered in the month view
    const sprintEvents = screen.getAllByText('Sprint Planning');
    expect(sprintEvents.length).toBeGreaterThan(0);

    // Click on event
    fireEvent.click(sprintEvents[0]);

    // Modal should be opened with details
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText('Review product roadmap and upcoming deliverables with engineering team.')).toBeInTheDocument();
    expect(within(dialog).getByText(/Member:\s*Alex Rivera/)).toBeInTheDocument();

    // Close modal
    const closeButton = screen.getByRole('button', { name: 'Close modal' });
    fireEvent.click(closeButton);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
