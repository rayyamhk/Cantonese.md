import { useEffect, useState } from 'react';

// The time, as from Date.now, moving on each second
export const useNow = () => {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);
  return now;
};
