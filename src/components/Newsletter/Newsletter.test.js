import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Newsletter, { EMAIL_PATTERN } from './Newsletter';

test('shows an error for an invalid email and does not subscribe', () => {
  render(<Newsletter />);
  const input = screen.getByLabelText(/email address/i);

  userEvent.type(input, 'not-an-email');
  userEvent.click(screen.getByRole('button', { name: /subscribe/i }));

  expect(screen.getByRole('alert')).toHaveTextContent(/valid email/i);
  expect(input).toHaveAttribute('aria-invalid', 'true');
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
});

test('clears the error once the user edits the field', () => {
  render(<Newsletter />);
  const input = screen.getByLabelText(/email address/i);

  userEvent.click(screen.getByRole('button', { name: /subscribe/i }));
  expect(screen.getByRole('alert')).toBeInTheDocument();

  userEvent.type(input, 'a');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('confirms a valid subscription inline without using alert()', () => {
  const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {});
  render(<Newsletter />);
  const input = screen.getByLabelText(/email address/i);

  userEvent.type(input, '  athlete@example.com ');
  userEvent.click(screen.getByRole('button', { name: /subscribe/i }));

  expect(screen.getByRole('status')).toHaveTextContent(/athlete@example\.com/);
  expect(input).toHaveValue('');
  expect(alertSpy).not.toHaveBeenCalled();
  alertSpy.mockRestore();
});

test.each([
  ['athlete@example.com', true],
  ['first.last+tag@sub.domain.io', true],
  ['no-at-sign.com', false],
  ['missing@tld', false],
  ['spaces in@example.com', false],
])('EMAIL_PATTERN(%s) -> %s', (email, valid) => {
  expect(EMAIL_PATTERN.test(email)).toBe(valid);
});
