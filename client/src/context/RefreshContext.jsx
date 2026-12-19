import { createContext, useContext, useState, useCallback } from "react";

const RefreshContext = createContext(null);

export function RefreshProvider({ children }) {
  const [state, setState] = useState({ onRefresh: null, lastUpdated: null, refreshing: false });

  const register = useCallback((onRefresh) => {
    setState((s) => ({ ...s, onRefresh }));
  }, []);

  const setRefreshing = useCallback((v) => {
    setState((s) => ({ ...s, refreshing: v }));
  }, []);

  const setLastUpdated = useCallback((v) => {
    setState((s) => ({ ...s, lastUpdated: v }));
  }, []);

  return (
    <RefreshContext.Provider value={{ ...state, register, setRefreshing, setLastUpdated }}>
      {children}
    </RefreshContext.Provider>
  );
}

export function useRefresh() {
  return useContext(RefreshContext);
}
