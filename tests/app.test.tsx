import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from '../src/App';
import { StudentMemoryService } from '../src/services/memory/StudentMemoryService';
import { useStudentStore } from '../src/stores/useStudentStore';

const renderAt = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
beforeEach(async () => { await StudentMemoryService.deleteAllData(); useStudentStore.setState({ profile: null, status: 'idle', error: null }); });

describe('routes', () => {
  it.each([
    ['/', /learn english/i], ['/onboarding', /create your profile/i], ['/lessons', /lesson library/i], ['/grammar', /grammar practice/i],
    ['/vocabulary', /^vocabulary$/i], ['/roleplay', /conversation roleplay/i], ['/settings', /^settings$/i], ['/settings/api', /api configuration/i],
    ['/settings/privacy', /privacy/i], ['/more', /all sections/i], ['/nope', /not found/i],
  ])('%s renders', (path, name) => { renderAt(path as string); expect(screen.getByRole('heading', { level: 1, name: name as RegExp })).toBeInTheDocument(); });

  it.each(['/dashboard', '/classroom', '/progress', '/feedback', '/achievements'])('%s redirects to onboarding without a profile', async (path) => {
    renderAt(path);
    expect(await screen.findByRole('heading', { level: 1, name: /create your profile/i })).toBeInTheDocument();
  });
});
describe('flows', () => {
  it('onboarding creates a profile and opens the dashboard', async () => {
    renderAt('/onboarding');
    await userEvent.type(screen.getByLabelText(/nickname/i), 'Ravi');
    await userEvent.click(screen.getByRole('button', { name: /create profile/i }));
    expect(await screen.findByRole('heading', { level: 1, name: /welcome back, ravi/i })).toBeInTheDocument();
    expect((await StudentMemoryService.getProfile())?.nickname).toBe('Ravi');
  });
  it('onboarding shows a validation error', async () => {
    renderAt('/onboarding');
    await userEvent.click(screen.getByRole('button', { name: /create profile/i }));
    expect(await screen.findByText(/please enter a nickname/i)).toBeInTheDocument();
  });
  it('API settings requires consent before connecting', async () => {
    renderAt('/settings/api');
    await userEvent.type(screen.getByPlaceholderText('gsk_…'), 'abc');
    await userEvent.click(screen.getByRole('button', { name: /validate/i }));
    expect(await screen.findByText(/accept the privacy notice/i)).toBeInTheDocument();
  });
  it('lesson player marks a correct answer', async () => {
    renderAt('/lessons/present-simple');
    await userEvent.click(await screen.findByRole('button', { name: 'goes' }));
    await userEvent.click(screen.getByRole('button', { name: /^check$/i }));
    expect(await screen.findByText('Correct!')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /continue/i })).toBeInTheDocument();
  });
  it('theme toggle switches the dark class', async () => {
    renderAt('/');
    await userEvent.click(screen.getByRole('button', { name: /switch to dark theme/i }));
    expect(document.documentElement).toHaveClass('dark');
  });
});
