export function SettingsInfoBox() {
  return (
    <div className="mt-12 p-4 bg-blue-950/30 border border-blue-900/50 rounded-lg">
      <h3 className="text-sm font-semibold text-blue-200 mb-2">💡 How it works</h3>
      <ul className="text-sm text-blue-100/70 space-y-1">
        <li>
          • <strong>Default Workspace:</strong> Used by agents without a specific role mapping
        </li>
        <li>
          • <strong>Role-Based Workspaces:</strong> Map agent roles to specific paths (e.g., frontend agents use FE repo, backend agents use BE repo)
        </li>
        <li>
          • <strong>Priority:</strong> Agent&apos;s own path → Role-based workspace → Default workspace → System directory
        </li>
        <li>
          • <strong>Use case:</strong> Proterate has separate FE and BE repos — assign &quot;fe&quot;, &quot;ux&quot; roles to FE workspace, &quot;backend&quot;, &quot;eng&quot; roles to BE workspace
        </li>
      </ul>
    </div>
  );
}
