import { useCallback, useEffect, useState } from 'react';
import { getBackendHealth } from '../../api/client';
import { initializeLocalDatabase } from '../../database/client';

export type ConnectionStatus = 'verificando' | 'disponivel' | 'indisponivel';

export function useInfrastructureStatus() {
  const [backend, setBackend] = useState<ConnectionStatus>('verificando');
  const [sqlite, setSqlite] = useState<ConnectionStatus>('verificando');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setBackend('verificando');
    setSqlite('verificando');
    void getBackendHealth()
      .then(() => {
        if (active) setBackend('disponivel');
      })
      .catch(() => {
        if (active) setBackend('indisponivel');
      });
    void initializeLocalDatabase()
      .then(() => {
        if (active) setSqlite('disponivel');
      })
      .catch(() => {
        if (active) setSqlite('indisponivel');
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { backend, sqlite, retry };
}
