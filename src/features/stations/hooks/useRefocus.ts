import { useCallback, useEffect, useRef } from 'react';

import { useFocusEffect } from 'expo-router';

// Tabs stay mounted, so a screen loads once; this runs each time the user comes back to it.
export const useRefocus = (onRefocus: () => void) => {
  const latest = useRef(onRefocus);
  const firstFocus = useRef(true);

  useEffect(() => {
    latest.current = onRefocus;
  }, [onRefocus]);

  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      latest.current();
    }, []),
  );
};
