import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SearchBar } from './SearchBar.tsx';

function setup(isSearching = false) {
  const onSearch = vi.fn();
  render(<SearchBar isSearching={isSearching} onSearch={onSearch} />);
  return {
    onSearch,
    user: userEvent.setup(),
    input: screen.getByRole('textbox', { name: 'City' }),
  };
}

describe('SearchBar', () => {
  it('keeps Search disabled for an empty or whitespace-only query', async () => {
    const { user, input } = setup();
    expect(screen.getByRole('button', { name: 'Search' })).toBeDisabled();

    await user.type(input, '   ');
    expect(screen.getByRole('button', { name: 'Search' })).toBeDisabled();

    await user.type(input, 'Valencia');
    expect(screen.getByRole('button', { name: 'Search' })).toBeEnabled();
  });

  it('submits the trimmed query with metric units by default', async () => {
    const { user, input, onSearch } = setup();
    await user.type(input, '  Valencia  ');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(onSearch).toHaveBeenCalledWith({ query: 'Valencia', units: 'metric' });
  });

  it('submits with the units chosen in the selector, also on Enter', async () => {
    const { user, input, onSearch } = setup();
    await user.click(screen.getByRole('radio', { name: 'Fahrenheit' }));
    expect(screen.getByRole('radio', { name: 'Fahrenheit' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Celsius' })).not.toBeChecked();

    await user.type(input, 'London{Enter}');
    expect(onSearch).toHaveBeenCalledWith({ query: 'London', units: 'imperial' });
  });

  it('does not submit an empty query with Enter', async () => {
    const { user, input, onSearch } = setup();
    await user.type(input, '  {Enter}');
    expect(onSearch).not.toHaveBeenCalled();
  });

  it('is blocked while a request is running', async () => {
    const { user, input, onSearch } = setup(true);
    await user.type(input, 'Paris{Enter}');
    expect(screen.getByRole('button', { name: 'Searching...' })).toBeDisabled();
    expect(onSearch).not.toHaveBeenCalled();
  });
});
