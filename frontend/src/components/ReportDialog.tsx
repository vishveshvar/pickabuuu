import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { AlertTriangle, Ban, Copyright, Shield, UserX, Baby, MessageSquare } from "lucide-react";

const REPORT_REASONS = [
  { value: "impersonation", label: "Impersonation", icon: UserX, description: "Someone is pretending to be someone else" },
  { value: "spam", label: "Spam", icon: Ban, description: "Fake or misleading wishlist" },
  { value: "harassment", label: "Harassment", icon: AlertTriangle, description: "Bullying or threatening content" },
  { value: "sexual", label: "Sexual content", icon: Shield, description: "Inappropriate or explicit material" },
  { value: "copyright", label: "Copyright", icon: Copyright, description: "Using copyrighted content without permission" },
  { value: "underage", label: "Underage", icon: Baby, description: "Content involving minors inappropriately" },
  { value: "other", label: "Other", icon: MessageSquare, description: "Something else not listed above" },
];

export function ReportDialog({ 
  isOpen, 
  onClose, 
  onSubmit, 
  title, 
  description 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  onSubmit: (reason: string, details?: string) => Promise<void>; 
  title: string;
  description: string;
}) {
  const [selectedReason, setSelectedReason] = useState("");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!selectedReason) return;
    setSubmitting(true);
    await onSubmit(selectedReason, details.trim() || undefined);
    setSubmitting(false);
    setSelectedReason("");
    setDetails("");
    onClose();
  };

  const handleClose = () => {
    setSelectedReason("");
    setDetails("");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg rounded-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        
        {/* Reason taxonomy */}
        <div className="py-3 space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
            What's the issue?
          </p>
          <div className="grid gap-2">
            {REPORT_REASONS.map(reason => {
              const Icon = reason.icon;
              return (
                <button
                  key={reason.value}
                  onClick={() => setSelectedReason(reason.value)}
                  className={cn(
                    "flex items-center gap-3 p-3 rounded-xl border text-left transition-all",
                    selectedReason === reason.value
                      ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                      : "border-border hover:border-primary/30 hover:bg-secondary/50"
                  )}
                >
                  <div className={cn(
                    "h-8 w-8 rounded-lg grid place-items-center shrink-0",
                    selectedReason === reason.value
                      ? "bg-primary/10"
                      : "bg-secondary"
                  )}>
                    <Icon className={cn(
                      "h-4 w-4",
                      selectedReason === reason.value ? "text-primary" : "text-muted-foreground"
                    )} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{reason.label}</p>
                    <p className="text-[11px] text-muted-foreground">{reason.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Additional details */}
        {selectedReason && (
          <div className="pb-2">
            <Textarea 
              value={details} 
              onChange={(e) => setDetails(e.target.value)} 
              placeholder="Add any additional details (optional)..." 
              rows={3} 
              className="resize-none text-sm"
              maxLength={500}
            />
            <p className="text-[10px] text-muted-foreground mt-1 text-right">
              {details.length}/500
            </p>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={submitting} className="rounded-full">Cancel</Button>
          <Button 
            onClick={handleSubmit} 
            disabled={submitting || !selectedReason} 
            className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {submitting ? "Reporting..." : "Submit Report"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
