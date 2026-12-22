import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Loader2, ShieldAlert, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
interface AuditLog {
  id: number;
  action: string;
  target_type: string;
  target_id: string;
  target_data: any;
  created_at: string;
  admin_email: string;
  admin_name: string;
}

export function AdminAuditTab() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await api.get<AuditLog[]>("/admin/audit");
      if (res) {
        setLogs(res);
      }
    } catch (e) {
      console.error("Failed to load audit logs", e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 flex justify-center items-center">
        <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-6 w-6 text-primary" />
          <div>
            <h3 className="font-display text-xl">Admin Audit Logs</h3>
            <p className="text-xs text-muted-foreground">Recent destructive actions taken by administrators.</p>
          </div>
        </div>
        <Button variant="outline" onClick={() => api.download('/admin/reports/audit', 'pickabuuu-audit.csv')} className="h-9 rounded-full px-4 text-xs font-medium gap-1.5 border-border shadow-sm bg-card hover:bg-secondary/50">
          <Download className="h-3.5 w-3.5" /> Export CSV
        </Button>
      </div>
      <div className="border border-border rounded-3xl bg-card overflow-hidden shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-secondary/40 text-muted-foreground border-b border-border uppercase tracking-wider text-[10px]">
                <th className="p-4 font-semibold">Timestamp</th>
                <th className="p-4 font-semibold">Admin</th>
                <th className="p-4 font-semibold">Action</th>
                <th className="p-4 font-semibold">Target</th>
                <th className="p-4 font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-secondary/15 transition-colors">
                  <td className="p-4 whitespace-nowrap text-muted-foreground">
                    {new Date(log.created_at).toLocaleString()}
                  </td>
                  <td className="p-4">
                    <div className="font-medium text-foreground">{log.admin_name || 'Unknown'}</div>
                    <div className="text-[10px] text-muted-foreground">{log.admin_email}</div>
                  </td>
                  <td className="p-4">
                    <span className="px-2 py-1 rounded bg-destructive/10 text-destructive font-medium capitalize">
                      {log.action.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="font-medium">{log.target_type}</div>
                    <div className="text-[10px] text-muted-foreground font-mono">{log.target_id}</div>
                  </td>
                  <td className="p-4 max-w-[200px] truncate" title={JSON.stringify(log.target_data)}>
                    <code className="text-[10px] bg-secondary/50 px-1 py-0.5 rounded">
                      {JSON.stringify(log.target_data) || '{}'}
                    </code>
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No audit logs found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
