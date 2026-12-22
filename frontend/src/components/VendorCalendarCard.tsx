import { useState, useMemo } from "react";
import { Calendar as CalendarIcon, Loader2 } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { vapi } from "@/lib/vendorApi";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Button } from "@/components/ui/button";

export type DateStatus = "fully_booked" | "tentative" | "morning" | "evening";

export interface DateRecord {
  status: DateStatus;
  note: string;
}

export function VendorCalendarCard({ vendor, onUpdate, readonly, onDateClick }: { vendor: any; onUpdate?: (v: any) => void; readonly?: boolean; onDateClick?: (date: Date) => void }) {
  const [saving, setSaving] = useState(false);
  
  // Dialog state
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [status, setStatus] = useState<DateStatus>("fully_booked");
  const [note, setNote] = useState("");

  // Parse unavailable dates from the DB
  const availabilityMap = useMemo(() => {
    if (!vendor?.unavailable_dates) return {};
    try {
      const parsed = JSON.parse(vendor.unavailable_dates);
      // Migration from old array format: ["2026-07-09"]
      if (Array.isArray(parsed)) {
        const map: Record<string, DateRecord> = {};
        parsed.forEach(d => { map[d] = { status: "fully_booked", note: "" }; });
        return map;
      }
      return parsed as Record<string, DateRecord>;
    } catch {
      return {};
    }
  }, [vendor?.unavailable_dates]);

  const handleSelectDate = (date: Date | undefined) => {
    if (!date) return;
    
    if (readonly) {
      if (onDateClick) onDateClick(date);
      return;
    }

    const dateStr = format(date, "yyyy-MM-dd");
    const existing = availabilityMap[dateStr];
    
    setSelectedDate(date);
    if (existing) {
      setStatus(existing.status);
      setNote(existing.note || "");
    } else {
      setStatus("fully_booked");
      setNote("");
    }
  };

  const handleSave = async () => {
    if (!selectedDate) return;
    setSaving(true);
    
    const dateStr = format(selectedDate, "yyyy-MM-dd");
    const newMap = { ...availabilityMap, [dateStr]: { status, note } };
    
    try {
      await vapi.put("/vendor/me", { unavailable_dates: JSON.stringify(newMap) });
      onUpdate({ ...vendor, unavailable_dates: JSON.stringify(newMap) });
      toast.success("Date updated");
      setSelectedDate(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to update date");
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async () => {
    if (!selectedDate) return;
    setSaving(true);
    
    const dateStr = format(selectedDate, "yyyy-MM-dd");
    const newMap = { ...availabilityMap };
    delete newMap[dateStr];
    
    try {
      await vapi.put("/vendor/me", { unavailable_dates: JSON.stringify(newMap) });
      onUpdate({ ...vendor, unavailable_dates: JSON.stringify(newMap) });
      toast.success("Date cleared");
      setSelectedDate(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to clear date");
    } finally {
      setSaving(false);
    }
  };

  // Prepare modifiers for the calendar
  const modifiers = {
    fully_booked: Object.keys(availabilityMap).filter(k => availabilityMap[k].status === "fully_booked").map(d => new Date(d)),
    tentative: Object.keys(availabilityMap).filter(k => availabilityMap[k].status === "tentative").map(d => new Date(d)),
    morning: Object.keys(availabilityMap).filter(k => availabilityMap[k].status === "morning").map(d => new Date(d)),
    evening: Object.keys(availabilityMap).filter(k => availabilityMap[k].status === "evening").map(d => new Date(d)),
  };

  const modifiersStyles = {
    fully_booked: { backgroundColor: "#000000", color: "white", boxShadow: "0 4px 14px 0 rgba(0, 0, 0, 0.39)", cursor: "not-allowed" }, // black
    tentative: { 
      backgroundColor: "#000000", 
      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' width='100%25' height='100%25'%3E%3Ctext x='50%25' y='55%25' font-family='sans-serif' font-size='20' font-weight='bold' fill='%23d1d5db' text-anchor='middle' dominant-baseline='middle'%3E?%3C/text%3E%3C/svg%3E")`,
      backgroundPosition: "center",
      backgroundRepeat: "no-repeat",
      color: "white", 
      textShadow: "-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000",
      boxShadow: "0 4px 14px 0 rgba(0, 0, 0, 0.39)",
      cursor: "help"
    },
    morning: { background: "linear-gradient(to right, #000000 50%, transparent 50%)", color: "white", textShadow: "-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000", border: "1px solid #000000" },
    evening: { background: "linear-gradient(to right, transparent 50%, #000000 50%)", color: "white", textShadow: "-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000", border: "1px solid #000000" },
  };

  return (
    <div className="bg-gradient-to-b from-card to-secondary/5 border border-border/50 shadow-sm rounded-[2rem] p-6 sm:p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-primary/10 grid place-items-center">
            <CalendarIcon className="h-5 w-5 text-primary" strokeWidth={1.5} />
          </div>
          <div>
            <h3 className="font-display text-lg font-medium">Availability</h3>
            {!readonly && (
              <p className="text-sm text-muted-foreground">Select dates to manage your bookings</p>
            )}
          </div>
        </div>
        {saving && <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />}
      </div>

      {/* Premium Legend */}
      <div className="flex flex-wrap gap-3 text-xs justify-center sm:justify-start px-2 py-4 border-y border-border/40">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary/50 border border-border/50 font-medium">
          <div className="w-2.5 h-2.5 rounded-full bg-black shadow-[0_0_10px_rgba(0,0,0,0.5)]"></div> Fully Booked
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary/50 border border-border/50 font-medium">
          <div className="w-3 h-3 rounded-full bg-black shadow-[0_0_10px_rgba(0,0,0,0.5)] flex items-center justify-center text-[9px] text-gray-300 font-bold leading-none">?</div> Tentative
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary/50 border border-border/50 font-medium">
          <div className="w-2.5 h-2.5 rounded-full border border-black" style={{ background: "linear-gradient(to right, #000000 50%, transparent 50%)" }}></div> Morning
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary/50 border border-border/50 font-medium">
          <div className="w-2.5 h-2.5 rounded-full border border-black" style={{ background: "linear-gradient(to right, transparent 50%, #000000 50%)" }}></div> Evening
        </div>
      </div>

      <div className="bg-card shadow-[0_0_40px_-15px_rgba(0,0,0,0.05)] rounded-[2rem] border border-border/60 p-4 sm:p-8 relative overflow-hidden">
        {/* Subtle decorative glows */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-black/5 rounded-full blur-3xl"></div>
        
        <Calendar
          mode="single"
          selected={undefined}
          onSelect={handleSelectDate}
          modifiers={modifiers}
          modifiersStyles={modifiersStyles}
          className="rounded-xl pointer-events-auto relative z-10 w-full"
          disabled={(date) => date < new Date(new Date().setHours(0,0,0,0))}
          components={{
            DayContent: (props) => {
              const dateStr = format(props.date, "yyyy-MM-dd");
              const existing = availabilityMap[dateStr];
              let title = undefined;
              if (existing) {
                const statusFormat = existing.status.replace("_", " ").replace(/\b\w/g, l => l.toUpperCase());
                title = existing.note ? `${statusFormat}: ${existing.note}` : statusFormat;
              }
              return (
                <div title={title} className="w-full h-full flex items-center justify-center relative">
                  {props.date.getDate()}
                </div>
              );
            }
          }}
          classNames={{
            months: "w-full",
            month: "w-full space-y-4",
            caption: "flex justify-center pt-1 relative items-center mb-6",
            caption_label: "text-lg font-display font-semibold",
            nav: "flex items-center",
            nav_button: "h-9 w-9 bg-transparent p-0 opacity-50 hover:opacity-100 transition-all border border-border/50 rounded-full flex items-center justify-center hover:bg-secondary hover:shadow-sm",
            nav_button_previous: "absolute left-1",
            nav_button_next: "absolute right-1",
            table: "w-full border-collapse space-y-2",
            head_row: "flex w-full pb-3",
            head_cell: "text-muted-foreground/80 font-medium flex-1 text-[0.8rem] text-center uppercase tracking-wider",
            row: "flex w-full mt-2",
            cell: "flex-1 flex justify-center p-0 relative focus-within:relative focus-within:z-20",
            day: "h-9 w-9 sm:h-10 sm:w-10 p-0 font-medium rounded-full transition-all hover:bg-secondary hover:text-foreground hover:scale-105 active:scale-95",
            day_today: "bg-secondary/50 text-foreground font-bold border border-border",
            day_outside: "text-muted-foreground opacity-30 pointer-events-none",
            day_disabled: "text-muted-foreground opacity-20 pointer-events-none",
          }}
        />
      </div>

      <Dialog open={!!selectedDate} onOpenChange={(open) => !open && setSelectedDate(null)}>
        <DialogContent className="sm:max-w-[480px] rounded-[2rem] p-6 sm:p-8 border-border/50 shadow-xl overflow-hidden">
          <div className="absolute top-0 right-0 w-40 h-40 bg-primary/5 rounded-full blur-3xl pointer-events-none"></div>
          
          <DialogHeader className="mb-4">
            <DialogTitle className="text-2xl font-display flex items-center gap-2">
              <CalendarIcon className="h-5 w-5 text-primary" />
              {selectedDate ? format(selectedDate, "MMMM d, yyyy") : ""}
            </DialogTitle>
          </DialogHeader>
          
          <div className="grid gap-8 py-2 relative z-10">
            <div className="space-y-4">
              <Label className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">Availability Status</Label>
              <RadioGroup value={status} onValueChange={(v: DateStatus) => setStatus(v)} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center space-x-3 bg-secondary/30 p-3 rounded-xl border border-border/50 transition-colors hover:bg-secondary/60 has-[:checked]:border-black has-[:checked]:bg-black/10">
                  <RadioGroupItem value="fully_booked" id="r1" />
                  <Label htmlFor="r1" className="cursor-pointer font-medium w-full flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-black"></div> Fully Booked
                  </Label>
                </div>
                <div className="flex items-center space-x-3 bg-secondary/30 p-3 rounded-xl border border-border/50 transition-colors hover:bg-secondary/60 has-[:checked]:border-black has-[:checked]:bg-black/10">
                  <RadioGroupItem value="tentative" id="r2" />
                  <Label htmlFor="r2" className="cursor-pointer font-medium w-full flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-black flex items-center justify-center text-[9px] text-gray-300 font-bold leading-none">?</div> Tentative
                  </Label>
                </div>
                <div className="flex items-center space-x-3 bg-secondary/30 p-3 rounded-xl border border-border/50 transition-colors hover:bg-secondary/60 has-[:checked]:border-black has-[:checked]:bg-black/5">
                  <RadioGroupItem value="morning" id="r3" />
                  <Label htmlFor="r3" className="cursor-pointer font-medium w-full flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full border border-black" style={{ background: "linear-gradient(to right, #000000 50%, transparent 50%)" }}></div> Morning
                  </Label>
                </div>
                <div className="flex items-center space-x-3 bg-secondary/30 p-3 rounded-xl border border-border/50 transition-colors hover:bg-secondary/60 has-[:checked]:border-black has-[:checked]:bg-black/5">
                  <RadioGroupItem value="evening" id="r4" />
                  <Label htmlFor="r4" className="cursor-pointer font-medium w-full flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full border border-black" style={{ background: "linear-gradient(to right, transparent 50%, #000000 50%)" }}></div> Evening
                  </Label>
                </div>
              </RadioGroup>
            </div>
            
            <div className="space-y-3">
              <Label className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">Reason / Note (Optional)</Label>
              <Input 
                placeholder="e.g. Personal Leave, Booked for Taj Wedding" 
                value={note} 
                onChange={(e) => setNote(e.target.value)}
                className="rounded-xl h-12 bg-secondary/30 border-border/50 focus-visible:ring-primary/20"
              />
            </div>
          </div>
          
          <DialogFooter className="flex flex-col-reverse sm:flex-row justify-between w-full sm:justify-between items-center gap-3 mt-4 relative z-10">
            <Button variant="ghost" type="button" onClick={handleClear} disabled={saving} className="rounded-xl w-full sm:w-auto text-muted-foreground hover:text-destructive">
              Clear Date
            </Button>
            <Button type="button" onClick={handleSave} disabled={saving} className="rounded-xl w-full sm:w-auto px-8 h-11">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
