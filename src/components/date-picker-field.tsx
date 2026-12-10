"use client";

import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarDays } from "lucide-react";
import { useState } from "react";

import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

type DatePickerFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
};

export function DatePickerField({ id, label, value, onChange, className }: DatePickerFieldProps) {
  const [open, setOpen] = useState(false);
  const selected = value ? parseISO(value) : undefined;

  function selectDate(date?: Date) {
    onChange(date ? format(date, "yyyy-MM-dd") : "");
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            id={id}
            type="button"
            variant="outline"
            aria-label={label}
            data-empty={!selected}
            className={cn(
              "h-10 w-full min-w-0 justify-start gap-2 rounded-[6px] border border-input bg-input px-2 text-left text-xs font-normal text-foreground shadow-none hover:bg-accent hover:text-accent-foreground data-[empty=true]:text-muted-foreground focus-visible:border-primary-text focus-visible:ring-2 focus-visible:ring-primary-text/60",
              className,
            )}
          />
        }
      >
        <CalendarDays aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <span className="truncate">{selected ? format(selected, "dd/MM/yyyy", { locale: ptBR }) : "Selecionar"}</span>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0" sideOffset={4}>
        <Calendar
          mode="single"
          locale={ptBR}
          selected={selected}
          defaultMonth={selected}
          onSelect={selectDate}
        />
        {selected && <div className="flex justify-end border-t border-border px-2 py-1"><Button type="button" variant="ghost" size="sm" onClick={() => selectDate(undefined)} className="h-8 rounded-[6px] text-xs text-muted-foreground hover:text-foreground">Limpar data</Button></div>}
      </PopoverContent>
    </Popover>
  );
}
