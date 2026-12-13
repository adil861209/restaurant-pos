import { useBranch } from '../../context/BranchContext';

export default function ModuleStub({ title, owner, description, folderPath }) {
  const { selectedBranch } = useBranch();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">{title}</h1>
          <p className="text-xs text-slate-500">{description}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600">
            Scope: <span className="font-semibold text-slate-900">{selectedBranch.name}</span>
          </span>
          <span className="rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white">
            {owner}
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <p className="text-xs font-medium text-slate-700">
          Module ready for parallel development in{' '}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-800">
            {folderPath}
          </code>
        </p>
      </div>
    </div>
  );
}
