import { useState } from 'react';

export const TEST_ERROR_MESSAGE = 'Test error from the "Test error boundary" button';

/** Throws during render after a click, so the Error Boundary above it can be checked by hand. */
export function ErrorTrigger() {
  const [shouldThrow, setShouldThrow] = useState(false);

  if (shouldThrow) {
    throw new Error(TEST_ERROR_MESSAGE);
  }

  return (
    <button className="link-button" type="button" onClick={() => setShouldThrow(true)}>
      Test error boundary
    </button>
  );
}
