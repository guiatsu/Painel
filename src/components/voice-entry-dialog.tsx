"use client";

import { useEffect, useRef, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { CircleAlert, Mic, Plus, Square, Trash2, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { parseAmountToCents } from "@/lib/grouping";
import { parseSpokenAmounts } from "@/lib/spoken-amounts";

type SpeechRecognitionAlternativeLike = { transcript: string };
type SpeechRecognitionResultLike = {
  isFinal: boolean;
  length: number;
  0: SpeechRecognitionAlternativeLike;
};
type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
};
type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: Event & { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;
type SpeechRecognitionWindow = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};
type VoiceDraft = { id: number; spokenText: string; amountText: string };

const speechErrors: Record<string, string> = {
  "audio-capture": "Não encontrei um microfone. Conecte um e tente novamente.",
  "no-speech": "Não detectei fala. Tente novamente em um lugar mais silencioso.",
  "not-allowed": "O acesso ao microfone foi negado. Libere a permissão do site no navegador.",
  "service-not-allowed": "O navegador bloqueou o serviço de reconhecimento de voz.",
  network: "O serviço de reconhecimento está indisponível. Verifique a conexão e tente novamente.",
};

type VoiceEntryDialogProps = {
  onCommit: (amountTexts: string[]) => void;
};

export function VoiceEntryDialog({ onCommit }: VoiceEntryDialogProps) {
  const [open, setOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [error, setError] = useState("");
  const [drafts, setDrafts] = useState<VoiceDraft[]>([]);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const nextDraftId = useRef(0);

  useEffect(() => () => {
    recognitionRef.current?.abort();
  }, []);

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      setDrafts([]);
      setError("");
      setInterimText("");
    } else {
      try {
        recognitionRef.current?.abort();
      } catch {
        // The browser may already have stopped recognition.
      }
      recognitionRef.current = null;
      setIsListening(false);
      setIsStopping(false);
      setInterimText("");
    }
    setOpen(nextOpen);
  }

  function startListening() {
    const speechWindow = window as SpeechRecognitionWindow;
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setError("Este navegador não oferece reconhecimento de voz. Use o ditado do teclado ou digite os valores.");
      return;
    }

    const recognition = new Recognition();
    recognition.lang = "pt-BR";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      if (recognitionRef.current !== recognition) return;
      const finalTranscripts: string[] = [];
      const interimTranscripts: string[] = [];

      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const transcript = result?.[0]?.transcript.trim();
        if (!transcript) continue;
        if (result.isFinal) finalTranscripts.push(transcript);
        else interimTranscripts.push(transcript);
      }

      setInterimText(interimTranscripts.join(" "));
      const recognizedRows = finalTranscripts.flatMap(parseSpokenAmounts);
      if (recognizedRows.length > 0) {
        setDrafts((current) => [
          ...current,
          ...recognizedRows.map((row) => ({
            id: ++nextDraftId.current,
            spokenText: row.spokenText,
            amountText: row.amountText ?? "",
          })),
        ]);
      }
    };
    recognition.onerror = (event) => {
      if (recognitionRef.current !== recognition) return;
      setError(speechErrors[event.error ?? ""] ?? "O reconhecimento de voz foi interrompido. Tente novamente.");
      setIsListening(false);
      setIsStopping(false);
      recognitionRef.current = null;
    };
    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return;
      recognitionRef.current = null;
      setIsListening(false);
      setIsStopping(false);
      setInterimText("");
    };

    recognitionRef.current = recognition;
    setError("");
    setIsListening(true);
    setIsStopping(false);
    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
      setError("Não foi possível iniciar o microfone. Verifique a permissão do navegador e tente novamente.");
    }
  }

  function stopListening() {
    const recognition = recognitionRef.current;
    if (!recognition) return;
    setIsStopping(true);
    try {
      recognition.stop();
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
      setIsStopping(false);
    }
  }

  function addManualDraft() {
    setDrafts((current) => [...current, {
      id: ++nextDraftId.current,
      spokenText: "Adicionado manualmente",
      amountText: "",
    }]);
  }

  function updateDraft(id: number, amountText: string) {
    setDrafts((current) => current.map((draft) => draft.id === id ? { ...draft, amountText } : draft));
  }

  function removeDraft(id: number) {
    setDrafts((current) => current.filter((draft) => draft.id !== id));
  }

  const canCommit = drafts.length > 0
    && !isListening
    && !isStopping
    && drafts.every((draft) => parseAmountToCents(draft.amountText) !== null);
  const invalidCount = drafts.filter((draft) => parseAmountToCents(draft.amountText) === null).length;

  function commitDrafts() {
    if (!canCommit) return;
    onCommit(drafts.map((draft) => draft.amountText));
    handleOpenChange(false);
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange} triggerId="voice-entry-trigger">
      <Dialog.Trigger
        id="voice-entry-trigger"
        render={<Button type="button" variant="outline" className="h-11 self-start rounded-[8px] border-border bg-card px-4 text-xs font-bold text-foreground hover:bg-accent sm:self-auto" />}
      >
        <Mic aria-hidden="true" className="mr-2 size-4 text-primary-text" />
        Inserir por voz
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/70" />
        <Dialog.Popup
          initialFocus={() => document.getElementById("voice-start-button")}
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[14px] border border-border bg-card text-foreground outline-none"
        >
          <header className="flex items-start justify-between gap-4 border-b border-border px-4 py-4 sm:px-5">
            <div>
              <Dialog.Title className="text-base font-bold">Cadastrar valores por voz</Dialog.Title>
              <Dialog.Description className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Fale um valor por vez, com uma breve pausa. Para centavos, diga “vírgula cinquenta” ou “cinquenta centavos”; revise a lista antes de cadastrar.
              </Dialog.Description>
            </div>
            <Dialog.Close
              render={<Button type="button" variant="ghost" size="icon" aria-label="Fechar captura por voz" className="-mt-1 size-8 shrink-0 rounded-[6px] text-muted-foreground hover:text-foreground" />}
            >
              <X aria-hidden="true" className="size-4" />
            </Dialog.Close>
          </header>

          <div className="min-h-0 overflow-y-auto px-4 py-4 sm:px-5">
            <div className="flex flex-wrap items-center gap-2">
              <Button id="voice-start-button" type="button" disabled={isStopping} onClick={isListening ? stopListening : startListening} className="h-10 rounded-[6px] bg-primary px-3 text-xs font-bold text-primary-foreground hover:bg-primary/90">
                {isListening ? <><Square aria-hidden="true" className="mr-2 size-3.5" />Parar e revisar</> : <><Mic aria-hidden="true" className="mr-2 size-4" />{isStopping ? "Parando…" : drafts.length > 0 ? "Ouvir mais valores" : "Começar a ouvir"}</>}
              </Button>
              <Button type="button" variant="outline" onClick={addManualDraft} className="h-10 rounded-[6px] border-border px-3 text-xs font-semibold">
                <Plus aria-hidden="true" className="mr-1.5 size-3.5" />Adicionar valor manual
              </Button>
              <span className="text-[11px] text-muted-foreground" aria-live="polite">
                {isListening ? "Ouvindo em português…" : isStopping ? "Finalizando a fala…" : `${drafts.length} ${drafts.length === 1 ? "valor identificado" : "valores identificados"}`}
              </span>
            </div>

            {interimText && <p className="mt-3 rounded-[6px] border border-border bg-background px-3 py-2 text-xs text-muted-foreground" aria-live="off">Ouvindo: {interimText}</p>}
            {error && <p role="alert" className="mt-3 flex items-start gap-2 rounded-[6px] border border-primary-text/40 bg-primary/5 px-3 py-2 text-xs leading-relaxed text-primary-text"><CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />{error}</p>}

            <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
              O navegador pode enviar o áudio ao serviço de reconhecimento. O Painel recebe somente o texto e não armazena o áudio.
            </p>

            {drafts.length === 0 ? (
              <p className="mt-4 border-y border-border py-6 text-center text-xs text-muted-foreground">
                Os valores reconhecidos aparecerão aqui. Você também pode adicioná-los manualmente.
              </p>
            ) : (
              <div className="mt-4 max-h-[42vh] divide-y divide-border overflow-y-auto border-y border-border" aria-label="Valores para revisar">
                {drafts.map((draft, index) => {
                  const cents = parseAmountToCents(draft.amountText);
                  const invalid = cents === null;
                  return (
                    <div key={draft.id} className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_180px_36px] sm:items-center">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold tabular-nums text-foreground/85">{String(index + 1).padStart(2, "0")}</span>
                          {invalid && <Badge variant="outline" className="h-5 rounded-[4px] border-[#d6a66d]/50 bg-[#d6a66d]/10 px-1.5 text-[9px] font-semibold text-[#d6a66d]">Revisar</Badge>}
                        </div>
                        <p className="mt-1 truncate text-[11px] text-muted-foreground" title={draft.spokenText}>Ouvido: {draft.spokenText}</p>
                      </div>
                      <label htmlFor={`voice-amount-${draft.id}`} className="grid gap-1 text-[10px] font-medium text-foreground/85">
                        <span>Valor (R$)</span>
                        <Input
                          id={`voice-amount-${draft.id}`}
                          inputMode="decimal"
                          autoComplete="off"
                          placeholder="Ex.: 55,00"
                          value={draft.amountText}
                          onChange={(event) => updateDraft(draft.id, event.target.value)}
                          aria-invalid={invalid}
                          className="h-10 rounded-[6px] border-input bg-input px-2 text-right text-sm font-semibold tabular-nums focus-visible:border-primary-text focus-visible:ring-2 focus-visible:ring-primary-text/60"
                        />
                      </label>
                      <Button type="button" variant="ghost" size="icon" onClick={() => removeDraft(draft.id)} aria-label={`Remover valor ${index + 1}`} className="size-8 justify-self-end rounded-[6px] text-muted-foreground hover:text-primary-text">
                        <Trash2 aria-hidden="true" className="size-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}

            {invalidCount > 0 && <p role="alert" className="mt-3 text-xs text-primary-text">Corrija ou remova os {invalidCount} valor(es) marcados antes de cadastrar.</p>}
          </div>

          <footer className="flex flex-col-reverse justify-between gap-2 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:px-5">
            <Dialog.Close render={<Button type="button" variant="outline" className="h-9 rounded-[6px] border-border px-3 text-xs font-semibold" />}>Cancelar</Dialog.Close>
            <Button type="button" disabled={!canCommit} onClick={commitDrafts} className="h-9 rounded-[6px] bg-primary px-4 text-xs font-bold text-primary-foreground hover:bg-primary/90">
              Cadastrar {drafts.length} {drafts.length === 1 ? "linha" : "linhas"}
            </Button>
          </footer>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
