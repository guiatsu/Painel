"use client";

import { Fragment, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { Check, Database as DatabaseIcon, Download, LogOut, Plus, Search, Trash2, X } from "lucide-react";

import { AuthForm } from "@/components/auth-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePickerField } from "@/components/date-picker-field";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { buildServiceEntry, createManualGroup, groupServicesByTarget, localDateInputValue, parseAmountToCents } from "@/lib/grouping";
import { getEntryNavigationAction, type EntryField } from "@/lib/keyboard-shortcuts";
import { appendSpokenAmounts, amountCentsToInput, buildServiceSlipCsvRows, filterServiceSlipDrafts, mapServiceSlip, removeServiceSlipDraft, restoreServiceSlipDraft, serializeServiceSlipCsv, type ServiceSlipDraft } from "@/lib/service-records";
import { VoiceEntryDialog } from "@/components/voice-entry-dialog";
import { createClient as createSupabaseClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

type EntryDraft = ServiceSlipDraft;
type ManualGroup = { id: number; entryIds: string[] };
type GroupingMode = "manual" | "automatic";
type ServiceLot = Database["public"]["Tables"]["service_lots"]["Row"];
type PersistenceStatus = "loading" | "saved" | "syncing" | "error";

const createBlankEntry = (sequence: number, id = `local-${sequence}`): EntryDraft => ({
  id,
  dbId: null,
  sequence,
  amountText: "",
  date: "",
  dateEdited: false,
  description: "",
  manualGroupId: null,
  revision: 0,
  syncStatus: "draft",
});
const INITIAL_ENTRIES: EntryDraft[] = [createBlankEntry(1, "local-1")];
const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const formatMoney = (amountCents: number) => money.format(amountCents / 100);
const formatSequence = (sequence: number) => String(sequence).padStart(3, "0");

function explainDatabaseError(error: { code?: string; message: string }) {
  if (error.code === "PGRST205" || error.code === "42P01") {
    return "As tabelas do Painel ainda não existem no Supabase. Aplique a migration supabase/migrations/20261209213131_create_service_lots_and_slips.sql.";
  }
  if (error.code === "42501" || error.code === "PGRST301") {
    return "O banco bloqueou a operação. Confirme o login e as políticas RLS da migration.";
  }
  return error.message;
}

export default function Home() {
  const supabaseRef = useRef<ReturnType<typeof createSupabaseClient> | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [entries, setEntries] = useState<EntryDraft[]>(INITIAL_ENTRIES);
  const [filterText, setFilterText] = useState("");
  const [activeLot, setActiveLot] = useState<ServiceLot | null>(null);
  const [persistenceStatus, setPersistenceStatus] = useState<PersistenceStatus>("loading");
  const [dataLoading, setDataLoading] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [mode, setMode] = useState<GroupingMode>("automatic");
  const [targetText, setTargetText] = useState("500,00");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [manualGroups, setManualGroups] = useState<ManualGroup[]>([]);
  const [notice, setNotice] = useState("Carregando seus dados protegidos…");
  const focusAfterAdd = useRef<string | null>(null);
  const focusAfterRemove = useRef<{ id: string | null; field: EntryField } | null>(null);
  const savingEntryIds = useRef(new Set<string>());
  const deletingEntryIds = useRef(new Set<string>());
  const failedDeletionIds = useRef(new Set<string>());
  const [reviewed, setReviewed] = useState(false);

  const parsedEntries = useMemo(() => entries.flatMap((entry) => {
    const parsed = buildServiceEntry(entry);
    return parsed ? [parsed] : [];
  }), [entries]);
  const visibleEntries = useMemo(() => filterServiceSlipDrafts(entries, filterText), [entries, filterText]);
  const hasActiveFilter = filterText.trim().length > 0;
  const totalCents = parsedEntries.reduce((total, entry) => total + entry.amountCents, 0);
  const targetCents = parseAmountToCents(targetText);
  const userId = user?.id;
  const activeLotId = activeLot?.id;
  const automaticResult = useMemo(() => groupServicesByTarget(parsedEntries, targetCents ?? 0), [parsedEntries, targetCents]);
  const manualGroupDetails = useMemo(() => manualGroups.map((group) => ({
    ...group,
    ...createManualGroup(parsedEntries, group.entryIds),
  })), [manualGroups, parsedEntries]);
  const manualGroupById = useMemo(() => {
    const membership = new Map<string, string>();
    manualGroupDetails.forEach((group) => group.entryIds.forEach((id) => membership.set(id, `G${String(group.id).padStart(2, "0")}`)));
    return membership;
  }, [manualGroupDetails]);
  const automaticGroupById = useMemo(() => {
    const membership = new Map<string, string>();
    automaticResult.groups.forEach((group, index) => group.entries.forEach((entry) => membership.set(entry.id, `G${String(index + 1).padStart(2, "0")}`)));
    automaticResult.pending.forEach((entry) => membership.set(entry.id, "Pendente"));
    return membership;
  }, [automaticResult]);
  const exportRows = useMemo(
    () => buildServiceSlipCsvRows(entries, mode === "manual" ? manualGroupById : automaticGroupById),
    [entries, mode, manualGroupById, automaticGroupById],
  );
  const automaticGroupEnds = useMemo(() => {
    const ends = new Map<string, { label: string; sequences: string; totalCents: number; count: number }>();
    automaticResult.groups.forEach((group, index) => {
      const last = group.entries[group.entries.length - 1];
      if (!last) return;
      ends.set(last.id, { label: `GRUPO ${String(index + 1).padStart(2, "0")}`, sequences: group.entries.map((entry) => formatSequence(entry.sequence)).join(", "), totalCents: group.totalCents, count: group.entries.length });
    });
    return ends;
  }, [automaticResult]);
  const selectedGroup = useMemo(() => createManualGroup(parsedEntries, selectedIds), [parsedEntries, selectedIds]);

  useEffect(() => {
    let cancelled = false;
    let supabase: ReturnType<typeof createSupabaseClient>;

    try {
      supabase = createSupabaseClient();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Configuração do Supabase inválida.";
      queueMicrotask(() => {
        setAuthError(message);
        setAuthLoading(false);
        setPersistenceStatus("error");
      });
      return;
    }

    supabaseRef.current = supabase;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (cancelled) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      setAuthLoading(false);
      if (!nextUser) {
        setActiveLot(null);
        setEntries(INITIAL_ENTRIES);
        setManualGroups([]);
        setSelectedIds([]);
        setPersistenceStatus("loading");
      }
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (cancelled) return;
      if (error) setAuthError(error.message);
      setUser(data.session?.user ?? null);
      setAuthLoading(false);
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
      supabaseRef.current = null;
    };
  }, []);

  useEffect(() => {
    const supabase = supabaseRef.current;
    if (!userId || !supabase) return;

    let cancelled = false;
    async function loadLotAndSlips() {
      setDataLoading(true);
      setPersistenceStatus("loading");
      setNotice("Buscando lote no Supabase…");

      const fail = (error: { code?: string; message: string }) => {
        if (cancelled) return;
        setPersistenceStatus("error");
        setDataLoading(false);
        setNotice(explainDatabaseError(error));
      };

      const lotColumns = "id,owner_id,name,target_cents,grouping_mode,is_active,created_at";
      const { data: existingLot, error: lotError } = await supabase!
        .from("service_lots")
        .select(lotColumns)
        .eq("is_active", true)
        .maybeSingle();
      if (lotError) return fail(lotError);

      let lot = existingLot;
      if (!lot) {
        const { data: createdLot, error: createError } = await supabase!
          .from("service_lots")
          .insert({ name: "Lote atual" })
          .select(lotColumns)
          .single();

        if (createError?.code === "23505") {
          const retry = await supabase!
            .from("service_lots")
            .select(lotColumns)
            .eq("is_active", true)
            .maybeSingle();
          if (retry.error) return fail(retry.error);
          lot = retry.data;
        } else if (createError) {
          return fail(createError);
        } else {
          lot = createdLot;
        }
      }

      if (!lot) return fail({ message: "Não foi possível abrir o lote ativo." });

      const { data: slipRows, error: slipsError } = await supabase!
        .from("service_slips")
        .select("id,sequence,amount_cents,service_date,description,manual_group_id")
        .eq("lot_id", lot.id)
        .order("sequence", { ascending: true });
      if (slipsError) return fail(slipsError);
      if (cancelled) return;

      const rows = slipRows ?? [];
      setActiveLot(lot);
      setEntries(rows.length ? rows.map((row) => mapServiceSlip(row)) : [createBlankEntry(1, "local-1")]);
      const groups = new Map<number, string[]>();
      rows.forEach((row) => {
        if (row.manual_group_id === null) return;
        const ids = groups.get(row.manual_group_id) ?? [];
        ids.push(String(row.id));
        groups.set(row.manual_group_id, ids);
      });
      setManualGroups([...groups].map(([id, entryIds]) => ({ id, entryIds })));
      setSelectedIds([]);
      setMode(lot.grouping_mode);
      setTargetText(amountCentsToInput(lot.target_cents));
      setDataLoading(false);
      setPersistenceStatus("saved");
      setNotice(`Lote carregado do Supabase · ${rows.length} talões salvos.`);
    }

    void loadLotAndSlips();
    return () => {
      cancelled = true;
    };
  }, [userId, loadAttempt]);

  useEffect(() => {
    const supabase = supabaseRef.current;
    const lotId = activeLot?.id;
    const ownerId = user?.id;
    if (!supabase || !lotId || !ownerId || dataLoading) return;

    const timeout = window.setTimeout(async () => {
      const nextTarget = targetCents ?? activeLot.target_cents;
      if (nextTarget === activeLot.target_cents && mode === activeLot.grouping_mode) return;

      setPersistenceStatus("syncing");
      const { error } = await supabase!
        .from("service_lots")
        .update({ target_cents: nextTarget, grouping_mode: mode })
        .eq("id", lotId)
        .eq("owner_id", ownerId)
        .select("id")
        .single();

      if (error) {
        setPersistenceStatus("error");
        setNotice(`Não foi possível salvar as preferências do lote: ${explainDatabaseError(error)}`);
        return;
      }

      setActiveLot((current) => current ? { ...current, target_cents: nextTarget, grouping_mode: mode } : current);
      setPersistenceStatus("saved");
      setNotice("Preferências do lote salvas no Supabase.");
    }, 500);

    return () => window.clearTimeout(timeout);
  }, [user?.id, activeLot?.id, activeLot?.target_cents, activeLot?.grouping_mode, dataLoading, targetCents, mode]);

  useEffect(() => {
    const supabase = supabaseRef.current;
    if (!supabase || !userId || !activeLotId || dataLoading) return;

    const pending = entries.filter((entry) =>
      entry.syncStatus === "pending"
      && parseAmountToCents(entry.amountText) !== null
      && !savingEntryIds.current.has(entry.id),
    );
    if (pending.length === 0) return;

    const timeout = window.setTimeout(() => {
      pending.forEach((entry) => {
        if (savingEntryIds.current.has(entry.id)) return;
        savingEntryIds.current.add(entry.id);
        setEntries((current) => current.map((item) =>
          item.id === entry.id && item.revision === entry.revision ? { ...item, syncStatus: "saving" } : item,
        ));
        setPersistenceStatus("syncing");

        void (async () => {
          const amountCents = parseAmountToCents(entry.amountText);
          if (amountCents === null) return;
          const values = {
            amount_cents: amountCents,
            service_date: entry.date || null,
            description: entry.description.trim() || null,
            manual_group_id: entry.manualGroupId,
          };

          try {
            let savedId = entry.dbId;
            if (entry.dbId === null) {
              const { data, error } = await supabase!
                .from("service_slips")
                .insert({ lot_id: activeLotId, sequence: entry.sequence, ...values })
                .select("id")
                .single();
              if (error) throw error;
              savedId = data.id;
            } else {
              const { data, error } = await supabase!
                .from("service_slips")
                .update(values)
                .eq("id", entry.dbId)
                .eq("owner_id", userId)
                .select("id")
                .single();
              if (error) throw error;
              savedId = data.id;
            }

            setEntries((current) => current.map((item) => item.id === entry.id
              ? { ...item, dbId: savedId, syncStatus: item.revision === entry.revision ? "saved" : "pending" }
              : item,
            ));
            failedDeletionIds.current.delete(entry.id);
            setPersistenceStatus(deletingEntryIds.current.size > 0 ? "syncing" : failedDeletionIds.current.size > 0 ? "error" : "saved");
            setNotice(`Talão ${formatSequence(entry.sequence)} salvo no Supabase.`);
          } catch (cause) {
            const message = cause && typeof cause === "object" && "message" in cause
              ? String(cause.message)
              : "Falha ao salvar no Supabase.";
            setEntries((current) => current.map((item) => item.id === entry.id
              ? { ...item, syncStatus: item.revision === entry.revision ? "error" : "pending" }
              : item,
            ));
            setPersistenceStatus("error");
            setNotice(`Não foi possível salvar talão ${formatSequence(entry.sequence)}: ${explainDatabaseError({ message })}`);
          } finally {
            savingEntryIds.current.delete(entry.id);
          }
        })();
      });
    }, 550);

    return () => window.clearTimeout(timeout);
  }, [entries, userId, activeLotId, dataLoading]);

  useEffect(() => {
    const id = focusAfterAdd.current;
    if (!id) return;
    focusEntryField(id, "amount");
    focusAfterAdd.current = null;
  }, [entries]);

  useEffect(() => {
    const focusTarget = focusAfterRemove.current;
    if (!focusTarget) return;
    if (focusTarget.id) focusEntryField(focusTarget.id, focusTarget.field);
    else document.getElementById("add-entry-button")?.focus();
    focusAfterRemove.current = null;
  }, [entries]);

  function focusEntryField(id: string, field: EntryField) {
    const fieldIds = field === "amount"
      ? [`amount-mobile-${id}`, `amount-${id}`]
      : field === "date"
        ? [`date-mobile-${id}`, `date-${id}`]
        : field === "description"
          ? [`description-mobile-${id}`, `description-${id}`]
          : [`amount-mobile-${id}`, `amount-${id}`];
    const target = fieldIds
      .map((fieldId) => document.getElementById(fieldId))
      .find((element) => element && element.getClientRects().length > 0);
    target?.focus({ preventScroll: true });
  }

  function handleEntryKeyDown(event: KeyboardEvent<HTMLElement>, entry: EntryDraft) {
    const target = event.target instanceof HTMLElement ? event.target.closest<HTMLElement>("input[id],button[id]") : null;
    const targetId = target?.id ?? "";
    const field: EntryField = targetId.startsWith("amount-")
      ? "amount"
      : targetId.startsWith("date-")
        ? "date"
        : targetId.startsWith("description-")
          ? "description"
          : "other";
    const action = getEntryNavigationAction({
      key: event.key,
      field,
      altKey: event.altKey,
      shiftKey: event.shiftKey,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
    });
    if (!action) return;
    event.preventDefault();

    if (action === "remove") {
      if (!window.confirm(`Apagar o talão ${formatSequence(entry.sequence)}? O registro salvo também será removido.`)) return;
      void removeEntry(entry.id, field === "other" ? "amount" : field);
      return;
    }

    const index = visibleEntries.findIndex((item) => item.id === entry.id);
    if (index < 0) return;
    if (event.key === "Enter" && !event.shiftKey) {
      if (parseAmountToCents(entry.amountText) === null) {
        setNotice("Digite um valor válido antes de avançar.");
        return;
      }
      const next = visibleEntries[index + 1];
      if (next) focusEntryField(next.id, "amount");
      else addEntry();
      return;
    }

    const destination = visibleEntries[index + (action === "previous" ? -1 : 1)];
    if (!destination) {
      setNotice(action === "previous" ? "Este é o primeiro talão." : "Não há outro talão nessa direção.");
      return;
    }
    focusEntryField(destination.id, event.key === "Enter" ? "amount" : field);
    setNotice(`Foco no talão ${formatSequence(destination.sequence)}.`);
  }

  function updateEntry(id: string, field: "amountText" | "date" | "description", value: string) {
    setEntries((current) => current.map((entry) => {
      if (entry.id !== id) return entry;
      const updated = { ...entry, [field]: value, revision: entry.revision + 1, syncStatus: "pending" as const };
      if (field === "date") updated.dateEdited = true;
      if (field === "amountText" && value.trim() && !entry.date && !entry.dateEdited) updated.date = localDateInputValue();
      return updated;
    }));
    setReviewed(false);
  }

  function addEntry() {
    setFilterText("");
    const sequence = entries.reduce((max, entry) => Math.max(max, entry.sequence), 0) + 1;
    const id = `local-${sequence}-${Date.now()}`;
    setEntries((current) => [...current, createBlankEntry(sequence, id)]);
    focusAfterAdd.current = id;
    setNotice(`Talão ${formatSequence(sequence)} aberto. Digite o valor.`);
    setReviewed(false);
  }

  function addSpokenEntries(amountTexts: string[]) {
    if (amountTexts.length === 0 || amountTexts.some((amountText) => parseAmountToCents(amountText) === null)) {
      setNotice("Há valores inválidos na lista. Nenhuma linha foi cadastrada.");
      return;
    }

    setFilterText("");
    const defaultDate = localDateInputValue();
    const idSeed = Date.now();
    setEntries((current) => appendSpokenAmounts(current, amountTexts, defaultDate, idSeed));
    setPersistenceStatus("syncing");
    setNotice(`${amountTexts.length} ${amountTexts.length === 1 ? "linha preparada" : "linhas preparadas"}; sincronizando com o Supabase.`);
    setReviewed(false);
  }

  function removeEntry(id: string, focusField: EntryField = "amount") {
    const index = entries.findIndex((entry) => entry.id === id);
    const removed = entries[index];
    if (!removed) return;
    const removedDbId = removed.dbId;
    if (removed.syncStatus === "saving" || savingEntryIds.current.has(id)) {
      setNotice("Aguarde o salvamento terminar antes de remover este talão.");
      return;
    }

    const supabase = supabaseRef.current;
    const currentUser = user;
    if (removedDbId !== null && (!supabase || !currentUser)) return;

    const selectedIndex = selectedIds.indexOf(id);
    const removedGroupPositions = manualGroups.flatMap((group, groupIndex) => {
      const entryIndex = group.entryIds.indexOf(id);
      return entryIndex < 0 ? [] : [{ groupId: group.id, groupIndex, entryIndex }];
    });
    const visibleIndex = visibleEntries.findIndex((entry) => entry.id === id);
    const destination = visibleEntries[visibleIndex - 1] ?? visibleEntries[visibleIndex + 1] ?? null;
    focusAfterRemove.current = { id: destination?.id ?? null, field: focusField };

    if (removedDbId !== null) {
      failedDeletionIds.current.delete(id);
      deletingEntryIds.current.add(id);
      savingEntryIds.current.add(id);
      setPersistenceStatus("syncing");
    }

    setEntries((current) => removeServiceSlipDraft(current, id));
    setSelectedIds((current) => current.filter((selectedId) => selectedId !== id));
    setManualGroups((current) => current.map((group) => ({ ...group, entryIds: group.entryIds.filter((entryId) => entryId !== id) })).filter((group) => group.entryIds.length > 0));
    setReviewed(false);

    if (removedDbId === null || !supabase || !currentUser) return;

    void (async () => {
      try {
        const { error } = await supabase
          .from("service_slips")
          .delete()
          .eq("id", removedDbId)
          .eq("owner_id", currentUser.id)
          .select("id")
          .single();
        if (error) throw error;
        failedDeletionIds.current.delete(id);
      } catch (cause) {
        failedDeletionIds.current.add(id);
        setEntries((current) => restoreServiceSlipDraft(current, removed));
        if (selectedIndex >= 0) {
          setSelectedIds((current) => {
            if (current.includes(id)) return current;
            const next = [...current];
            next.splice(Math.min(selectedIndex, next.length), 0, id);
            return next;
          });
        }
        if (removedGroupPositions.length > 0) {
          setManualGroups((current) => {
            const next = [...current];
            for (const { groupId, groupIndex, entryIndex } of removedGroupPositions) {
              const currentIndex = next.findIndex((group) => group.id === groupId);
              if (currentIndex < 0) {
                next.splice(Math.min(groupIndex, next.length), 0, { id: groupId, entryIds: [id] });
                continue;
              }
              const group = next[currentIndex];
              if (!group || group.entryIds.includes(id)) continue;
              const entryIds = [...group.entryIds];
              entryIds.splice(Math.min(entryIndex, entryIds.length), 0, id);
              next[currentIndex] = { ...group, entryIds };
            }
            return next;
          });
        }
        const errorInfo = cause && typeof cause === "object" && "message" in cause
          ? {
            code: "code" in cause && typeof cause.code === "string" ? cause.code : undefined,
            message: String(cause.message),
          }
          : { message: cause instanceof Error ? cause.message : "falha de conexão" };
        setPersistenceStatus("error");
        setNotice(`Não foi possível remover o talão: ${explainDatabaseError(errorInfo)}`);
      } finally {
        savingEntryIds.current.delete(id);
        deletingEntryIds.current.delete(id);
        if (deletingEntryIds.current.size === 0 && savingEntryIds.current.size === 0) {
          setPersistenceStatus(failedDeletionIds.current.size > 0 ? "error" : "saved");
        }
      }
    })();
  }

  function toggleSelection(id: string) {
    setSelectedIds((current) => current.includes(id) ? current.filter((selectedId) => selectedId !== id) : [...current, id]);
  }
  function selectUngrouped() {
    const grouped = new Set(manualGroupById.keys());
    setSelectedIds(parsedEntries.filter((entry) => !grouped.has(entry.id)).map((entry) => entry.id));
    setNotice("Talões com valor e ainda sem grupo selecionados.");
  }
  function createSelectedGroup() {
    const alreadyGrouped = new Set(manualGroupById.keys());
    const group = createManualGroup(parsedEntries, selectedIds.filter((id) => !alreadyGrouped.has(id)));
    if (group.entries.length === 0) {
      setNotice("Selecione pelo menos um talão com valor válido.");
      return;
    }
    const nextId = manualGroups.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    const groupEntryIds = group.entries.map((entry) => entry.id);
    setManualGroups((current) => [...current, { id: nextId, entryIds: groupEntryIds }]);
    setEntries((current) => current.map((entry) => groupEntryIds.includes(entry.id)
      ? { ...entry, manualGroupId: nextId, revision: entry.revision + 1, syncStatus: "pending" as const }
      : entry,
    ));
    setSelectedIds([]);
    setNotice(`Grupo ${String(nextId).padStart(2, "0")} salvo junto com os talões.`);
    setReviewed(false);
  }
  function finishReview() {
    if (entries.length > parsedEntries.length) {
      setNotice(`${entries.length - parsedEntries.length} talão(ões) precisam de um valor válido antes da conferência.`);
      return;
    }
    if (entries.some((entry) => entry.syncStatus !== "saved")) {
      setNotice("Aguarde a sincronização dos talões antes de concluir a conferência.");
      return;
    }
    setReviewed(true);
    setNotice("Conferência visual marcada nesta sessão; os talões seguem salvos no Supabase.");
  }

  function downloadCsv() {
    if (exportRows.length === 0) {
      setNotice("Não há talões com valor válido para exportar.");
      return;
    }

    const url = URL.createObjectURL(new Blob([serializeServiceSlipCsv(exportRows)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `painel-servicos-${localDateInputValue()}.csv`;
    link.style.display = "none";
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000);

    const skippedRows = entries.length - exportRows.length;
    const unsyncedRows = exportRows.filter((row) => row.syncStatus !== "saved").length;
    setNotice([
      `Download CSV iniciado com ${exportRows.length} talões.`,
      skippedRows > 0 ? `${skippedRows} linha(s) sem valor válido foram omitidas.` : "",
      unsyncedRows > 0 ? `${unsyncedRows} talão(ões) ainda não sincronizados estão identificados no arquivo.` : "",
    ].filter(Boolean).join(" "));
  }

  async function signOut() {
    const supabase = supabaseRef.current;
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      setPersistenceStatus("error");
      setNotice(`Não foi possível sair: ${error.message}`);
    }
  }

  const hasPendingRows = entries.some((entry) => entry.syncStatus === "pending" || entry.syncStatus === "saving");
  const persistenceLabel = dataLoading || persistenceStatus === "loading"
    ? "CONECTANDO"
    : persistenceStatus === "error"
      ? "ERRO"
      : persistenceStatus === "syncing" || hasPendingRows
        ? "SINCRONIZANDO"
        : "SALVO";

  if (authLoading) {
    return <main className="grid min-h-svh place-items-center bg-background text-sm text-muted-foreground">Verificando acesso seguro…</main>;
  }
  if (authError) {
    return <main className="grid min-h-svh place-items-center bg-background px-4 text-foreground"><section className="w-full max-w-lg overflow-hidden rounded-[14px] border border-border bg-card p-6"><h1 className="text-lg font-bold">Configuração do Supabase</h1><p className="mt-2 text-sm text-primary-text" role="alert">{authError}</p></section></main>;
  }
  if (!user) return <AuthForm />;
  if (dataLoading && !activeLot) {
    return <main className="grid min-h-svh place-items-center bg-background text-sm text-muted-foreground">Carregando lote e talões…</main>;
  }
  if (!activeLot && persistenceStatus === "error") {
    return <main className="grid min-h-svh place-items-center bg-background px-4 text-foreground"><section className="w-full max-w-xl overflow-hidden rounded-[14px] border border-border bg-card p-6"><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-primary-text">Banco de dados indisponível</p><h1 className="mt-2 text-lg font-bold">Não foi possível carregar o lote</h1><p className="mt-3 text-sm leading-relaxed text-muted-foreground" role="alert">{notice}</p><div className="mt-5 flex flex-wrap gap-2"><Button type="button" onClick={() => setLoadAttempt((attempt) => attempt + 1)} className="h-9 rounded-[6px] bg-primary text-xs font-bold text-primary-foreground">Tentar novamente</Button><Button type="button" variant="outline" onClick={signOut} className="h-9 rounded-[6px] text-xs">Sair</Button></div></section></main>;
  }
  if (!activeLot) return <main className="grid min-h-svh place-items-center bg-background text-sm text-muted-foreground">Preparando lote…</main>;

  return (
    <div id="overview" className="min-h-svh bg-background text-foreground">
      <div className="flex min-h-svh">

        <div className="min-w-0 flex-1">
          <header className="border-b border-border bg-card">
            <div className="mx-auto flex min-h-[68px] w-full max-w-[1416px] flex-wrap items-center gap-x-7 px-4 sm:px-6 lg:px-10">
              <a href="#overview" className="flex h-[68px] shrink-0 items-center gap-2.5 text-sm font-semibold tracking-tight text-foreground no-underline" aria-label="Painel de Serviços, início"><span className="grid size-8 place-items-center rounded-[9px] bg-primary text-[11px] font-bold text-primary-foreground">PS</span><span>Painel de Serviços</span></a>
              <nav className="order-3 flex h-10 w-full min-w-0 items-stretch gap-5 overflow-x-auto sm:order-none sm:h-[68px] sm:w-auto sm:gap-6" aria-label="Etapas do lote">
                <a href="#overview" className="flex shrink-0 items-center border-b-2 border-transparent px-1 text-[12px] text-muted-foreground transition-colors hover:text-foreground sm:text-[13px]">Resumo do lote</a>
                <a href="#entries" aria-current="page" className="flex shrink-0 items-center border-b-2 border-primary-text px-1 text-[12px] font-semibold text-foreground sm:text-[13px]">Digitar talões</a>
                <a href="#groups" className="flex shrink-0 items-center border-b-2 border-transparent px-1 text-[12px] text-muted-foreground transition-colors hover:text-foreground sm:text-[13px]">Agrupar valores</a>
              </nav>
              <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
                <span role="status" aria-live="polite" title={notice} className={`flex items-center gap-2 text-[10px] sm:text-[11px] ${persistenceLabel === "ERRO" ? "text-primary-text" : "text-muted-foreground"}`}>
                  <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${persistenceLabel === "SALVO" ? "bg-[#82c9a5]" : persistenceLabel === "ERRO" ? "bg-primary-text" : "bg-[#d6a66d]"}`} />
                  <span className="sr-only">Supabase · </span><span className="hidden sm:inline">Supabase · </span>{persistenceLabel}
                </span>
                <span className="hidden max-w-40 truncate text-[10px] text-muted-foreground xl:inline">{user.email}</span>
                <Button type="button" variant="ghost" size="sm" onClick={signOut} aria-label="Sair da conta" className="h-8 rounded-[6px] px-2 text-[10px] text-muted-foreground hover:text-foreground"><LogOut aria-hidden="true" className="mr-1 size-3.5" /><span className="hidden sm:inline">Sair</span></Button>
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1416px] px-4 pb-8 pt-6 sm:px-6 lg:px-10 lg:pt-8">
        <div className="mb-3 flex items-center gap-2 text-xs text-muted-foreground"><span>Oficina</span><span aria-hidden="true">/</span><span className="font-medium text-foreground">{activeLot.name}</span></div>
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-[28px] font-bold leading-tight tracking-[-0.035em] sm:text-[32px]">Entrada de talões</h1>
            <p className="mt-1.5 text-[13px] text-muted-foreground">Digite os valores dos talões e organize os grupos do lote.</p>
          </div>
          <div className="flex flex-wrap gap-2 self-start sm:self-auto">
            <VoiceEntryDialog onCommit={addSpokenEntries} />
            <Button type="button" variant="outline" onClick={downloadCsv} disabled={exportRows.length === 0} title="Baixa todos os talões válidos do lote, não apenas os filtrados." className="h-11 rounded-[8px] px-3 text-xs font-bold"><Download aria-hidden="true" className="mr-2 size-4" />Exportar CSV</Button>
            <Button id="add-entry-button" type="button" onClick={addEntry} className="h-11 rounded-[8px] bg-primary px-4 text-xs font-bold text-primary-foreground hover:bg-primary/90"><Plus aria-hidden="true" className="mr-2 size-4" />Adicionar talão</Button>
          </div>
        </div>

        <section className="mb-6 flex flex-wrap items-center gap-x-8 gap-y-4 border-y border-border py-4 sm:py-5" aria-label="Resumo do lote">
          <div className="min-w-[145px] border-r border-border pr-6"><span className="block text-xs text-muted-foreground">Talões com valor</span><strong className="mt-1 block text-xl font-bold tabular-nums">{parsedEntries.length}</strong></div>
          <div className="min-w-[160px] border-r border-border pr-6"><span className="block text-xs text-muted-foreground">Total digitado</span><strong className="mt-1 block text-xl font-bold tabular-nums">{formatMoney(totalCents)}</strong></div>
          <div className="flex items-center gap-2 text-xs text-foreground/85"><span aria-hidden="true" className={`size-2 rounded-full ${persistenceLabel === "ERRO" ? "bg-primary-text" : "bg-[#82c9a5]"}`} /><span>{reviewed ? "Conferido" : "Em digitação"}</span></div>
          <div role="status" aria-live="polite" title={notice} className="flex min-w-0 flex-1 basis-full items-center gap-2 text-xs text-muted-foreground sm:basis-auto sm:justify-end"><DatabaseIcon aria-hidden="true" className="size-4 shrink-0" /><span className="truncate">{notice}</span></div>
        </section>

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_326px]">
          <section id="entries" className="min-w-0 overflow-hidden rounded-[14px] border border-border bg-card" aria-labelledby="entries-heading">
            <div className="flex min-h-[80px] flex-wrap items-center justify-between gap-3 border-b border-border px-3 py-4 sm:px-5">
              <div><h2 id="entries-heading" className="text-base font-bold">Talões do lote</h2><p className="mt-1 text-[11px] text-muted-foreground">Valor obrigatório. Data e descrição são opcionais.</p></div>
              <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
                <div className="relative min-w-0 flex-1 sm:w-[240px] sm:flex-none">
                  <label className="sr-only" htmlFor="slip-filter">Filtrar talões</label>
                  <Search aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input id="slip-filter" value={filterText} onChange={(event) => setFilterText(event.target.value)} placeholder="Nº, valor, data ou descrição" autoComplete="off" className="h-9 rounded-[6px] border border-input bg-input pl-8 pr-9 text-xs shadow-none focus-visible:border-primary-text focus-visible:ring-2 focus-visible:ring-primary-text/65" />
                  {filterText && <Button variant="ghost" size="icon" type="button" onClick={() => setFilterText("")} aria-label="Limpar filtro" title="Limpar filtro" className="absolute right-1 top-1/2 size-7 -translate-y-1/2 text-muted-foreground hover:text-foreground"><X aria-hidden="true" className="size-3.5" /></Button>}
                </div>
                <span role="status" aria-live="polite" className="shrink-0 whitespace-nowrap text-[10px] text-muted-foreground">{hasActiveFilter ? `${visibleEntries.length} de ${entries.length}` : `${entries.length} linhas`}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 border-b border-border px-3 py-2 text-[10px] text-muted-foreground sm:px-4" aria-label="Atalhos de teclado">
              <span><kbd className="rounded-[4px] border border-border bg-muted px-1 py-0.5 text-foreground">Shift+Enter</kbd> Voltar</span>
              <span><kbd className="rounded-[4px] border border-border bg-muted px-1 py-0.5 text-foreground">Alt+↑/↓</kbd> Mesmo campo</span>
              <span><kbd className="rounded-[4px] border border-border bg-muted px-1 py-0.5 text-foreground">Alt+Backspace</kbd> Apagar · confirma</span>
            </div>
            <div className="divide-y divide-border sm:hidden">
              {visibleEntries.length === 0 ? <p role="status" className="px-3 py-8 text-center text-xs text-muted-foreground">{hasActiveFilter ? "Nenhum talão corresponde ao filtro." : "Nenhum talão neste lote. Adicione uma linha para começar."}</p> : visibleEntries.map((entry) => {
                const amountCents = parseAmountToCents(entry.amountText);
                const invalidAmount = entry.amountText.trim() !== "" && amountCents === null;
                const groupLabel = mode === "manual" ? manualGroupById.get(entry.id) : automaticGroupById.get(entry.id);
                return (
                  <div key={entry.id} onKeyDown={(event) => handleEntryKeyDown(event, entry)} className={`px-3 py-3 ${groupLabel === "Pendente" ? "bg-[#d6a66d]/5" : groupLabel ? "bg-primary/5" : ""}`}>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-bold text-foreground/85">Talão {formatSequence(entry.sequence)}</span>
                        {mode === "manual" && <Checkbox aria-label={`Selecionar talão ${formatSequence(entry.sequence)} para grupo manual`} checked={selectedIds.includes(entry.id)} disabled={manualGroupById.has(entry.id) || amountCents === null} onCheckedChange={() => toggleSelection(entry.id)} />}
                        {groupLabel && <Badge variant="outline" className={`h-6 rounded-[4px] border px-1.5 text-[10px] font-semibold ${groupLabel === "Pendente" ? "border-[#d6a66d]/50 bg-[#d6a66d]/10 text-[#d6a66d]" : "border-primary/50 bg-[#3e1920] text-[#e96670]"}`}>{groupLabel}</Badge>}
                      </div>
                      <Button variant="ghost" size="sm" type="button" onClick={() => removeEntry(entry.id)} aria-label={`Remover talão ${formatSequence(entry.sequence)}`} className="h-7 rounded-[6px] px-1.5 text-[10px] text-foreground/85 hover:text-primary-text"><Trash2 aria-hidden="true" className="mr-1 size-3.5" />Remover</Button>
                    </div>
                    <label htmlFor={`amount-mobile-${entry.id}`} className="grid gap-1 text-[10px] font-medium text-foreground/85">
                      <span>Valor obrigatório</span>
                      <div className="flex h-11 items-center rounded-[6px] border border-input bg-input px-3 focus-within:border-primary-text focus-within:ring-2 focus-within:ring-primary-text/60"><span className="text-sm text-muted-foreground">R$</span><Input id={`amount-mobile-${entry.id}`} aria-label={`Valor obrigatório do talão ${formatSequence(entry.sequence)} em reais`} aria-required="true" aria-invalid={invalidAmount} aria-describedby={invalidAmount ? `amount-mobile-error-${entry.id}` : undefined} inputMode="decimal" autoComplete="off" value={entry.amountText} onChange={(event) => updateEntry(entry.id, "amountText", event.target.value)} className="h-9 min-w-0 flex-1 rounded-[6px] border-0 bg-transparent px-2 text-right text-base font-semibold tabular-nums shadow-none focus-visible:ring-0" /></div>
                      {invalidAmount && <span className="text-[10px] text-primary-text" id={`amount-mobile-error-${entry.id}`}>Valor inválido · use 120,50.</span>}
                    </label>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <div className="grid min-w-0 gap-1"><span className="text-[10px] font-medium text-foreground/85">Data · opcional</span><DatePickerField id={`date-mobile-${entry.id}`} label={`Data opcional do talão ${formatSequence(entry.sequence)}`} value={entry.date} onChange={(value) => updateEntry(entry.id, "date", value)} className="w-full" /></div>
                      <label htmlFor={`description-mobile-${entry.id}`} className="grid min-w-0 gap-1 text-[10px] font-medium text-foreground/85"><span>Descrição · opcional</span><Input id={`description-mobile-${entry.id}`} aria-label={`Descrição opcional do talão ${formatSequence(entry.sequence)}`} autoComplete="off" placeholder="Opcional" value={entry.description} onChange={(event) => updateEntry(entry.id, "description", event.target.value)} className="!bg-input h-10 min-w-0 rounded-[6px] border border-input px-2 text-xs shadow-none focus-visible:border-primary-text focus-visible:ring-2 focus-visible:ring-primary-text/65" /></label>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="hidden max-h-[65vh] overflow-auto sm:block">
              <Table className="min-w-[720px] table-fixed text-xs">
                <TableHeader className="sticky top-0 z-10 bg-[#212427]">
                  <TableRow className="hover:bg-transparent">
                    <TableHead scope="col" className="w-[78px] px-2 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Talão</TableHead>
                    <TableHead scope="col" className="w-[132px] px-2 text-left text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Valor (R$)</TableHead>
                    <TableHead scope="col" className="w-[140px] px-2 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Data</TableHead>
                    <TableHead scope="col" className="w-[190px] px-2 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Descrição</TableHead>
                    <TableHead scope="col" className="w-[90px] px-2 text-[10px] font-medium uppercase tracking-wide text-muted-foreground max-sm:hidden">Grupo</TableHead>
                    <TableHead scope="col" className="w-[70px] px-2 text-right text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleEntries.length === 0 ? <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground"><p role="status">{hasActiveFilter ? "Nenhum talão corresponde ao filtro." : "Nenhum talão neste lote. Adicione uma linha para começar."}</p></TableCell></TableRow> : visibleEntries.map((entry) => {
                    const amountCents = parseAmountToCents(entry.amountText);
                    const invalidAmount = entry.amountText.trim() !== "" && amountCents === null;
                    const groupLabel = mode === "manual" ? manualGroupById.get(entry.id) : automaticGroupById.get(entry.id);
                    const boundary = mode === "automatic" ? automaticGroupEnds.get(entry.id) : undefined;
                    const rowTone = groupLabel === "Pendente" ? "bg-[#d6a66d]/5 hover:bg-[#d6a66d]/10" : groupLabel ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-accent";
                    return (
                      <Fragment key={entry.id}>
                        <TableRow onKeyDown={(event) => handleEntryKeyDown(event, entry)} className={selectedIds.includes(entry.id) ? "bg-primary/10" : rowTone}>
                          <TableCell className="px-2 py-1 font-mono text-[10px] tabular-nums text-muted-foreground">
                            {formatSequence(entry.sequence)}
                            {mode === "manual" && <Checkbox aria-label={`Selecionar talão ${formatSequence(entry.sequence)} para grupo manual`} checked={selectedIds.includes(entry.id)} disabled={manualGroupById.has(entry.id) || amountCents === null} onCheckedChange={() => toggleSelection(entry.id)} className="ml-2 align-middle" />}
                          </TableCell>
                          <TableCell className="px-2 py-1">
                            <div className="flex h-9 items-center gap-1 rounded-[6px] px-1 transition-colors focus-within:bg-input focus-within:ring-2 focus-within:ring-primary-text/60"><span className="shrink-0 text-[11px] text-muted-foreground">R$</span><Input id={`amount-${entry.id}`} aria-label={`Valor obrigatório do talão ${formatSequence(entry.sequence)} em reais`} aria-required="true" aria-invalid={invalidAmount} aria-describedby={invalidAmount ? `amount-error-${entry.id}` : undefined} inputMode="decimal" autoComplete="off" autoFocus={entry.id === "local-1"} value={entry.amountText} onChange={(event) => updateEntry(entry.id, "amountText", event.target.value)} className="h-8 min-w-0 flex-1 rounded-[6px] border-0 bg-transparent px-1 text-right text-sm font-semibold tabular-nums shadow-none focus-visible:ring-0" /></div>
                            {invalidAmount && <p className="mt-1 text-[9px] leading-tight text-primary-text" id={`amount-error-${entry.id}`}>Valor inválido · use 120,50.</p>}
                          </TableCell>
                          <TableCell className="px-2 py-1"><DatePickerField id={`date-${entry.id}`} label={`Data opcional do talão ${formatSequence(entry.sequence)}`} value={entry.date} onChange={(value) => updateEntry(entry.id, "date", value)} className="w-full border-transparent bg-transparent hover:border-input hover:bg-input" /></TableCell>
                          <TableCell className="px-2 py-1"><Input id={`description-${entry.id}`} aria-label={`Descrição opcional do talão ${formatSequence(entry.sequence)}`} autoComplete="off" placeholder="Opcional" value={entry.description} onChange={(event) => updateEntry(entry.id, "description", event.target.value)} className="h-9 min-w-0 rounded-[6px] border border-transparent bg-transparent px-2 text-xs shadow-none hover:border-input hover:bg-input focus-visible:border-primary-text focus-visible:ring-2 focus-visible:ring-primary-text/65" /></TableCell>
                          <TableCell className="px-2 py-1 max-sm:hidden">{groupLabel ? <Badge variant="outline" className={`h-6 rounded-[4px] border px-1.5 text-[10px] font-semibold ${groupLabel === "Pendente" ? "border-[#d6a66d]/50 bg-[#d6a66d]/10 text-[#d6a66d]" : "border-primary/50 bg-[#3e1920] text-[#e96670]"}`}>{groupLabel}</Badge> : <span className="text-muted-foreground">—</span>}</TableCell>
                          <TableCell className="px-2 py-1 text-right"><Button variant="ghost" size="sm" type="button" onClick={() => removeEntry(entry.id)} aria-label={`Remover talão ${formatSequence(entry.sequence)}`} title={`Remover talão ${formatSequence(entry.sequence)}`} className="size-8 rounded-[6px] p-0 text-muted-foreground hover:text-primary-text"><Trash2 aria-hidden="true" className="size-4" /></Button></TableCell>
                        </TableRow>
                        {boundary && <TableRow className="bg-[#3e1920]/70 hover:bg-[#3e1920]/80"><TableCell colSpan={6} className="px-3 py-2"><div className="flex items-center gap-2 text-[11px]"><Badge variant="outline" className="h-6 rounded-[4px] border-primary/50 bg-[#3e1920] px-1.5 font-semibold text-[#e96670]">{boundary.label}</Badge><span className="text-foreground/90">Talões {boundary.sequences} · {boundary.count}</span><strong className="ml-auto tabular-nums text-primary-text">{formatMoney(boundary.totalCents)}</strong></div></TableCell></TableRow>}
                      </Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            <div className="flex flex-col justify-between gap-2 border-t border-border px-3 py-2 text-[10px] text-muted-foreground sm:flex-row sm:items-center sm:px-4"><span>Talões válidos sincronizam automaticamente com este lote.</span><Button variant="link" type="button" onClick={addEntry} className="h-auto self-start rounded-[6px] p-0 text-xs font-bold text-primary-text sm:self-auto">Adicionar próxima linha</Button></div>
          </section>

          <aside id="groups" className="min-w-0 overflow-hidden rounded-[14px] border border-border bg-card" aria-labelledby="groups-heading">
            <div className="flex min-h-[72px] items-center justify-between gap-3 border-b border-border px-5 py-4"><div><h2 id="groups-heading" className="text-base font-bold">Agrupar valores</h2><p className="mt-1 text-[11px] text-muted-foreground">Prévia do lote atual</p></div></div>
            <div className="mx-4 mt-4 grid grid-cols-2 gap-1 rounded-[8px] border border-border bg-background p-1" role="group" aria-label="Modo de agrupamento">
              <Button type="button" aria-pressed={mode === "manual"} variant={mode === "manual" ? "default" : "outline"} onClick={() => setMode("manual")} className={`h-9 rounded-[6px] border-0 text-xs ${mode === "manual" ? "bg-[#34383c] text-foreground hover:bg-[#3b4045]" : "bg-transparent text-muted-foreground hover:bg-accent hover:text-foreground"}`}>Manual</Button>
              <Button type="button" aria-pressed={mode === "automatic"} variant={mode === "automatic" ? "default" : "outline"} onClick={() => setMode("automatic")} className={`h-9 rounded-[6px] border-0 text-xs ${mode === "automatic" ? "bg-[#34383c] text-foreground hover:bg-[#3b4045]" : "bg-transparent text-muted-foreground hover:bg-accent hover:text-foreground"}`}>Por valor</Button>
            </div>

            {mode === "manual" ? <div className="p-4">
              <p className="mb-3 text-xs text-foreground/85">Marque os talões para reuni-los. A ordem de entrada é mantida.</p>
              <div className="grid grid-cols-2 gap-2 border-y border-border py-3 text-xs"><span className="text-muted-foreground">Selecionados</span><strong className="text-right">{selectedGroup.entries.length} talões</strong><span className="text-muted-foreground">Total</span><strong className="text-right tabular-nums">{formatMoney(selectedGroup.totalCents)}</strong></div>
              <div className="mt-3 grid gap-2"><Button type="button" disabled={selectedGroup.entries.length === 0} onClick={createSelectedGroup} className="h-9 rounded-[6px] bg-primary text-xs font-bold text-primary-foreground hover:bg-primary/90">Agrupar selecionados</Button><Button variant="link" type="button" onClick={selectUngrouped} className="h-auto justify-start rounded-[6px] p-0 text-xs text-foreground/85">Selecionar sem grupo</Button><Button variant="link" type="button" onClick={() => setSelectedIds([])} className="h-auto justify-start rounded-[6px] p-0 text-xs text-foreground/85">Limpar seleção</Button></div>
              <div className="mt-4" aria-live="polite"><h3 className="mb-2 text-xs font-bold text-foreground/85">Grupos manuais</h3>{manualGroupDetails.length === 0 ? <p className="border-t border-border py-3 text-[11px] leading-relaxed text-muted-foreground">Ainda não há grupos manuais.</p> : manualGroupDetails.map((group) => <div className="grid grid-cols-[1fr_auto] items-center gap-x-2 border-t border-border py-3 text-xs" key={group.id}><span>Grupo {String(group.id).padStart(2, "0")}</span><strong className="tabular-nums">{formatMoney(group.totalCents)}</strong><span className="text-[10px] text-muted-foreground">{group.entries.length} talões</span></div>)}</div>
            </div> : <div className="p-4">
              <label className="grid gap-1.5 text-xs font-medium text-foreground/85" htmlFor="group-target"><span>Valor mínimo por grupo</span><span className="flex h-10 items-center rounded-[8px] border border-input bg-input focus-within:border-primary-text focus-within:ring-2 focus-within:ring-primary-text/55"><span className="px-2 text-xs text-muted-foreground">R$</span><Input id="group-target" inputMode="decimal" value={targetText} onChange={(event) => setTargetText(event.target.value)} aria-invalid={targetText.trim() !== "" && targetCents === null} className="h-9 rounded-[6px] border-0 bg-transparent text-right text-sm tabular-nums shadow-none focus-visible:ring-0" /></span></label>
              {targetCents === null && <p className="mt-2 text-xs text-primary-text" role="alert">Digite um valor válido, como 500,00.</p>}
              <p className="mt-3 border-t border-border pt-3 text-[11px] leading-relaxed text-muted-foreground">Busca a combinação que atinja o mínimo com o menor excedente. Talões do mesmo grupo podem não ser consecutivos.</p>
              <div className="mt-4" aria-live="polite"><h3 className="mb-2 flex justify-between text-xs font-bold text-foreground/85">Prévia dos grupos <span className="font-normal text-muted-foreground">{automaticResult.groups.length + (automaticResult.pending.length > 0 ? 1 : 0)} grupos</span></h3>
                {automaticResult.groups.map((group, index) => {
                  const progress = targetCents ? Math.min(100, Math.round((group.totalCents / targetCents) * 100)) : 0;
                  return <div className="border-t border-border bg-primary/5 px-2 py-3" key={`auto-${index}`}><div className="flex items-center justify-between gap-2 text-xs"><span className="font-semibold text-primary-text">Grupo {String(index + 1).padStart(2, "0")}</span><strong className="tabular-nums">{formatMoney(group.totalCents)}</strong></div><div className="mt-2 flex flex-wrap items-center gap-1.5" role="group" aria-label={`Talões do Grupo ${String(index + 1).padStart(2, "0")}`}>{group.entries.map((entry) => <Badge key={entry.id} variant="outline" className="h-6 rounded-[4px] border-primary/40 bg-[#3e1920] px-1.5 font-mono text-[10px] font-semibold tabular-nums text-[#e96670]">{formatSequence(entry.sequence)}</Badge>)}<span className="ml-auto text-[10px] text-foreground/85">{group.entries.length} talões</span></div><div className="mt-2 flex items-center justify-between gap-2 text-[10px]"><span className="flex items-center gap-1 text-[#82c9a5]"><Check aria-hidden="true" className="size-3" />Mínimo atingido</span><span className="text-muted-foreground">Alvo: {formatMoney(targetCents ?? 0)}</span></div><div role="progressbar" aria-label={`Grupo ${String(index + 1).padStart(2, "0")}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="mt-2 h-1 overflow-hidden rounded-full bg-[#2c3034]"><div className="h-full rounded-full bg-[#82c9a5] transition-[width] duration-300" style={{ width: `${progress}%` }} /></div></div>;
                })}
                {automaticResult.pending.length > 0 && (() => { const total = automaticResult.pending.reduce((sum, entry) => sum + entry.amountCents, 0); const progress = targetCents ? Math.min(100, Math.round((total / targetCents) * 100)) : 0; return <div className="border-t border-border bg-[#d6a66d]/[0.06] px-2 py-3"><div className="flex items-center justify-between gap-2 text-xs"><span className="font-semibold text-[#d6a66d]">Grupo {String(automaticResult.groups.length + 1).padStart(2, "0")}</span><strong className="tabular-nums">{formatMoney(total)}</strong></div><div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-muted-foreground"><span>{automaticResult.pending.length} talões abaixo do mínimo</span><span className="shrink-0 text-[#d6a66d]">Em aberto</span></div><div role="progressbar" aria-label="Grupo em aberto" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="mt-2 h-1 overflow-hidden rounded-full bg-[#2c3034]"><div className="h-full rounded-full bg-[#d6a66d] transition-[width] duration-300" style={{ width: `${progress}%` }} /></div></div>; })()}
                {automaticResult.groups.length === 0 && automaticResult.pending.length === 0 && <p className="border-t border-border py-3 text-[11px] text-muted-foreground">Digite valores para visualizar os grupos.</p>}
              </div>
            </div>}

            <div className="border-t border-border p-4"><Button type="button" onClick={finishReview} className="h-9 w-full rounded-[6px] bg-primary text-xs font-bold text-primary-foreground hover:bg-primary/90">{reviewed ? "Conferência marcada" : "Conferir lote"}</Button><p className="mt-2 text-center text-[10px] text-muted-foreground">A conferência visual vale nesta sessão.</p></div>
          </aside>
        </div>

        <footer className="mt-4 flex flex-col justify-between gap-1 px-1 text-[10px] text-muted-foreground sm:flex-row"><span>Ordem de entrada preservada no lote.</span><span>Dados privados da conta no Supabase.</span></footer>
          </main>
        </div>
      </div>
    </div>
  );
}
