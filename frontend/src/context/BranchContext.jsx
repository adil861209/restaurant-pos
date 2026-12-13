import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import apiClient, { getActiveBranchId, setActiveBranchId } from '../api/client';

const BranchContext = createContext(null);

const FALLBACK_BRANCHES = [
  { id: 1, name: 'Downtown Flagship', status: 'active' },
  { id: 2, name: 'Westside Bistro', status: 'active' },
  { id: 3, name: 'Airport Express', status: 'active' },
];

export function BranchProvider({ children }) {
  const [branches, setBranches] = useState(FALLBACK_BRANCHES);
  const [selectedBranchId, setSelectedBranchIdState] = useState(() => getActiveBranchId());
  const [loadingBranches, setLoadingBranches] = useState(false);

  const fetchBranches = useCallback(async () => {
    setLoadingBranches(true);
    try {
      const res = await apiClient.get('/branches', { suppressErrorToast: true });
      if (Array.isArray(res?.data) && res.data.length > 0) {
        setBranches(res.data);
      }
    } catch {
      // Keep fallback branches when API server is offline during UI scaffolding
    } finally {
      setLoadingBranches(false);
    }
  }, []);

  useEffect(() => {
    fetchBranches();
  }, [fetchBranches]);

  const setSelectedBranchId = useCallback((branchId) => {
    const normalized = branchId === 'all' ? 'all' : String(branchId);
    setSelectedBranchIdState(normalized);
    setActiveBranchId(normalized);
  }, []);

  const selectedBranch = useMemo(() => {
    if (selectedBranchId === 'all') {
      return { id: 'all', name: 'All Branches' };
    }
    return (
      branches.find((b) => String(b.id) === String(selectedBranchId)) || {
        id: selectedBranchId,
        name: `Branch #${selectedBranchId}`,
      }
    );
  }, [branches, selectedBranchId]);

  return (
    <BranchContext.Provider
      value={{
        branches,
        selectedBranchId,
        selectedBranch,
        setSelectedBranchId,
        loadingBranches,
        refreshBranches: fetchBranches,
      }}
    >
      {children}
    </BranchContext.Provider>
  );
}

export function useBranch() {
  const ctx = useContext(BranchContext);
  if (!ctx) {
    throw new Error('useBranch must be used within a BranchProvider');
  }
  return ctx;
}
