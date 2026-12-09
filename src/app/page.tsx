"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import {
  createManualGroup,
  groupServicesByTarget,
  parseAmountToCents,
  type ServiceEntry,
} from "@/lib/grouping";

type EntryDraft = {
  id: string;
  sequence: number;
  description: string;
  amountText: string;
};

type ManualGroup = {
  id: number;
  entryIds: string[];
};

type GroupingMode = "manual" | "automatic";

const INITIAL_ENTRIES: EntryDraft[] = [
  { id: "demo-041", sequence: 41, description: "Diagnóstico elétrico", amountText: "180,00" },
  { id: "demo-042", sequence: 42, description: "Reparo de chicote", amountText: "240,00" },
  { id: "demo-043", sequence: 43, description: "Teste de alternador", amountText: "120,00" },
  { id: "demo-044", sequence: 44, description: "Revisão de iluminação", amountText: "95,00" },
  { id: "demo-045", sequence: 45, description: "Diagnóstico de partida", amountText: "160,00" },
  { id: "demo-046", sequence: 46, description: "Teste de bateria", amountText: "75,00" },
];

const money = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function formatMoney(amountCents: number) {
  return money.format(amountCents / 100);
}

function formatSequence(sequence: number) {
  return String(sequence).padStart(3, "0");
}

export default function Home() {
  const [entries, setEntries] = useState<EntryDraft[]>(INITIAL_ENTRIES);
  const [mode, setMode] = useState<GroupingMode>("manual");
  const [targetText, setTargetText] = useState("500,00");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [manualGroups, setManualGroups] = useState<ManualGroup[]>([]);
  const [notice, setNotice] = useState(
    "Demonstração: os registros e grupos existem apenas nesta sessão e não são salvos.",
  );
  const [focusAfterAdd, setFocusAfterAdd] = useState<string | null>(null);
  const [reviewed, setReviewed] = useState(false);

  const parsedEntries = useMemo(() => {
    return entries.flatMap((entry): ServiceEntry[] => {
      const amountCents = parseAmountToCents(entry.amountText);
      if (!entry.description.trim() || amountCents === null) return [];
      return [{
        id: entry.id,
        sequence: entry.sequence,
        description: entry.description.trim(),
        amountCents,
      }];
    });
  }, [entries]);

  const totalCents = useMemo(
    () => parsedEntries.reduce((total, entry) => total + entry.amountCents, 0),
    [parsedEntries],
  );
  const targetCents = parseAmountToCents(targetText);
  const automaticResult = useMemo(
    () => groupServicesByTarget(parsedEntries, targetCents ?? 0),
    [parsedEntries, targetCents],
  );

  const manualGroupDetails = useMemo(
    () => manualGroups.map((group) => ({
      ...group,
      ...createManualGroup(parsedEntries, group.entryIds),
    })),
    [manualGroups, parsedEntries],
  );

  const manualGroupById = useMemo(() => {
    const membership = new Map<string, string>();
    manualGroupDetails.forEach((group) => {
      group.entryIds.forEach((id) => membership.set(id, `G${String(group.id).padStart(2, "0")}`));
    });
    return membership;
  }, [manualGroupDetails]);

  const automaticGroupById = useMemo(() => {
    const membership = new Map<string, string>();
    automaticResult.groups.forEach((group, index) => {
      group.entries.forEach((entry) => membership.set(entry.id, `G${String(index + 1).padStart(2, "0")}`));
    });
    automaticResult.pending.forEach((entry) => membership.set(entry.id, "Pendente"));
    return membership;
  }, [automaticResult]);

  const automaticGroupEnds = useMemo(() => {
    const ends = new Map<string, { label: string; start: number; end: number; totalCents: number; count: number }>();
    automaticResult.groups.forEach((group, index) => {
      const first = group.entries[0];
      const last = group.entries[group.entries.length - 1];
      if (!first || !last) return;
      ends.set(last.id, {
        label: `GRUPO ${String(index + 1).padStart(2, "0")}`,
        start: first.sequence,
        end: last.sequence,
        totalCents: group.totalCents,
        count: group.entries.length,
      });
    });
    return ends;
  }, [automaticResult]);

  const selectedGroup = useMemo(
    () => createManualGroup(parsedEntries, selectedIds),
    [parsedEntries, selectedIds],
  );

  useEffect(() => {
    if (!focusAfterAdd) return;
    document.getElementById(`service-${focusAfterAdd}`)?.focus();
  }, [focusAfterAdd]);

  function updateEntry(id: string, field: "description" | "amountText", value: string) {
    setEntries((current) => current.map((entry) => (
      entry.id === id ? { ...entry, [field]: value } : entry
    )));
    setReviewed(false);
  }

  function addEntry() {
    const sequence = entries.reduce((max, entry) => Math.max(max, entry.sequence), 0) + 1;
    const id = `local-${sequence}-${Date.now()}`;
    setEntries((current) => [...current, { id, sequence, description: "", amountText: "" }]);
    setFocusAfterAdd(id);
    setNotice(`Talão ${formatSequence(sequence)} adicionado. Digite a descrição e o valor.`);
    setReviewed(false);
  }

  function removeEntry(id: string) {
    const removed = entries.find((entry) => entry.id === id);
    setEntries((current) => current.filter((entry) => entry.id !== id));
    setSelectedIds((current) => current.filter((selectedId) => selectedId !== id));
    setManualGroups((current) => current
      .map((group) => ({ ...group, entryIds: group.entryIds.filter((entryId) => entryId !== id) }))
      .filter((group) => group.entryIds.length > 0));
    setNotice(removed ? `Talão ${formatSequence(removed.sequence)} removido desta demonstração.` : "Linha removida.");
    setReviewed(false);
  }

  function toggleSelection(id: string) {
    setSelectedIds((current) => (
      current.includes(id) ? current.filter((selectedId) => selectedId !== id) : [...current, id]
    ));
  }

  function selectUngrouped() {
    const grouped = new Set(manualGroupById.keys());
    setSelectedIds(parsedEntries.filter((entry) => !grouped.has(entry.id)).map((entry) => entry.id));
    setNotice("Serviços válidos e ainda sem grupo selecionados; você pode ajustar a seleção na tabela.");
  }

  function createSelectedGroup() {
    const alreadyGrouped = new Set(manualGroupById.keys());
    const availableIds = selectedIds.filter((id) => !alreadyGrouped.has(id));
    const group = createManualGroup(parsedEntries, availableIds);
    if (group.entries.length === 0) {
      setNotice("Selecione pelo menos um serviço válido e ainda sem grupo.");
      return;
    }

    const nextId = manualGroups.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    setManualGroups((current) => [...current, {
      id: nextId,
      entryIds: group.entries.map((entry) => entry.id),
    }]);
    setSelectedIds([]);
    setNotice(`Grupo ${String(nextId).padStart(2, "0")} criado nesta sessão de demonstração.`);
    setReviewed(false);
  }

  function finishReview() {
    const incomplete = entries.length - parsedEntries.length;
    if (incomplete > 0) {
      setNotice(`${incomplete} linha(s) precisam de descrição e valor válido antes da conferência.`);
      return;
    }
    setReviewed(true);
    setNotice("Conferência visual marcada. Este protótipo ainda não grava os dados.");
  }

  return (
    <div className="app-shell" id="overview">
      <aside className="sidebar" aria-label="Navegação principal">
        <a className="brand" href="#overview" aria-label="Painel de Serviços, início">
          <span className="brand-mark" aria-hidden="true">PS</span>
          <span className="brand-name">Painel de<br />Serviços</span>
        </a>
        <p className="nav-caption">OFICINA</p>
        <nav className="nav-links">
          <a href="#overview" className="nav-link">Resumo do lote</a>
          <a href="#entries" className="nav-link" aria-current="page">Digitar talões</a>
          <a href="#groups" className="nav-link">Agrupar valores</a>
        </nav>
        <div className="sidebar-bottom">
          <span className="demo-dot" aria-hidden="true" />
          <span>Protótipo local<br /><strong>Sem dados reais</strong></span>
        </div>
      </aside>

      <main className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">Oficina <span aria-hidden="true">/</span> Lote de demonstração</div>
          <span className="demo-label">DADOS FICTÍCIOS</span>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div>
              <h1>Entrada de talões</h1>
              <p>Digite cada serviço na ordem em que aparece no papel.</p>
            </div>
            <div className="heading-actions">
              <span className="batch-code">LOTE DEMO-01</span>
              <button className="button button-primary" type="button" onClick={addEntry}>Adicionar talão</button>
            </div>
          </div>

          <div className="notice" role="status" aria-live="polite">
            <span className="notice-mark" aria-hidden="true">DEMO</span>
            <span>{notice}</span>
          </div>

          <section className="summary-strip" aria-label="Resumo do lote">
            <div className="summary-item">
              <span className="summary-label">Serviços válidos</span>
              <strong>{parsedEntries.length}<span className="summary-unit"> nesta sessão</span></strong>
            </div>
            <div className="summary-item">
              <span className="summary-label">Total digitado</span>
              <strong>{formatMoney(totalCents)}</strong>
            </div>
            <div className="summary-item summary-status">
              <span className="summary-label">Estado</span>
              <span className={reviewed ? "state-tag state-done" : "state-tag"}>
                {reviewed ? "CONFERIDO · DEMO" : "EM DIGITAÇÃO"}
              </span>
            </div>
          </section>

          <div className="workspace">
            <section className="entry-panel" id="entries" aria-labelledby="entries-heading">
              <div className="panel-heading entry-heading">
                <div>
                  <h2 id="entries-heading">Serviços do lote</h2>
                  <p>Tab avança entre campos; Enter no valor abre a próxima linha.</p>
                </div>
                <span className="entry-count">{entries.length} linhas</span>
              </div>

              <div className="table-scroll" role="region" aria-label="Tabela editável de talões" tabIndex={0}>
                <table className="service-table">
                  <thead>
                    <tr>
                      <th scope="col" className="sequence-col">Talão</th>
                      <th scope="col">Descrição do serviço</th>
                      <th scope="col" className="amount-col">Valor individual</th>
                      <th scope="col" className="group-col">Grupo</th>
                      <th scope="col" className="remove-col"><span className="sr-only">Ações</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.length === 0 ? (
                      <tr><td colSpan={5} className="empty-table">Nenhum talão no lote. Adicione uma linha para começar.</td></tr>
                    ) : entries.map((entry) => {
                      const amountCents = parseAmountToCents(entry.amountText);
                      const invalidAmount = entry.amountText.trim() !== "" && amountCents === null;
                      const groupLabel = mode === "manual"
                        ? manualGroupById.get(entry.id)
                        : automaticGroupById.get(entry.id);
                      const isGroupedManually = manualGroupById.has(entry.id);
                      const isSelected = selectedIds.includes(entry.id);
                      const boundary = mode === "automatic" ? automaticGroupEnds.get(entry.id) : undefined;

                      return (
                        <Fragment key={entry.id}>
                          <tr className={isSelected ? "service-row row-selected" : "service-row"}>
                            <td className="sequence-cell">
                              <span>{formatSequence(entry.sequence)}</span>
                              {mode === "manual" && (
                                <input
                                  aria-label={`Selecionar talão ${formatSequence(entry.sequence)} para grupo manual`}
                                  type="checkbox"
                                  checked={isSelected}
                                  disabled={isGroupedManually || !entry.description.trim() || amountCents === null}
                                  onChange={() => toggleSelection(entry.id)}
                                />
                              )}
                            </td>
                            <td>
                              <input
                                id={`service-${entry.id}`}
                                className="cell-input description-input"
                                aria-label={`Descrição do serviço no talão ${formatSequence(entry.sequence)}`}
                                autoComplete="off"
                                value={entry.description}
                                onChange={(event) => updateEntry(entry.id, "description", event.target.value)}
                                onKeyDown={(event) => {
                                  if (event.key === "Enter") {
                                    event.preventDefault();
                                    document.getElementById(`amount-${entry.id}`)?.focus();
                                  }
                                }}
                              />
                            </td>
                            <td className="amount-col">
                              <input
                                id={`amount-${entry.id}`}
                                className="cell-input amount-input"
                                aria-label={`Valor individual do talão ${formatSequence(entry.sequence)} em reais`}
                                aria-invalid={invalidAmount}
                                aria-describedby={invalidAmount ? `amount-error-${entry.id}` : undefined}
                                inputMode="decimal"
                                autoComplete="off"
                                value={entry.amountText}
                                onChange={(event) => updateEntry(entry.id, "amountText", event.target.value)}
                                onKeyDown={(event) => {
                                  if (event.key === "Enter") {
                                    event.preventDefault();
                                    addEntry();
                                  }
                                }}
                              />
                              {invalidAmount && <span className="field-error cell-error" id={`amount-error-${entry.id}`}>Valor inválido · use 120,50.</span>}
                            </td>
                            <td className="group-col">
                              {groupLabel ? (
                                <span className={groupLabel === "Pendente" ? "group-tag group-pending" : "group-tag"}>{groupLabel}</span>
                              ) : <span className="no-group">—</span>}
                            </td>
                            <td className="remove-col">
                              <button className="text-button" type="button" onClick={() => removeEntry(entry.id)} aria-label={`Remover talão ${formatSequence(entry.sequence)}`}>Remover</button>
                            </td>
                          </tr>
                          {boundary && (
                            <tr className="group-boundary">
                              <td colSpan={5}>
                                <span className="utility-tab">{boundary.label}</span>
                                <span className="boundary-range">Talões {formatSequence(boundary.start)}–{formatSequence(boundary.end)} · {boundary.count} {boundary.count === 1 ? "serviço" : "serviços"}</span>
                                <strong>{formatMoney(boundary.totalCents)}</strong>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="table-footer">
                <span>Valores e serviços desta tela são exemplos fictícios.</span>
                <button className="text-button add-row" type="button" onClick={addEntry}>Adicionar próxima linha</button>
              </div>
            </section>

            <aside className="group-panel" id="groups" aria-labelledby="groups-heading">
              <div className="panel-heading group-heading">
                <div>
                  <h2 id="groups-heading">Agrupar valores</h2>
                  <p>Prévia local · sem gravação</p>
                </div>
                <span className="utility-tab">LOTE 01</span>
              </div>

              <div className="mode-switch" role="group" aria-label="Modo de agrupamento">
                <button type="button" aria-pressed={mode === "manual"} onClick={() => setMode("manual")}>Manual</button>
                <button type="button" aria-pressed={mode === "automatic"} onClick={() => setMode("automatic")}>Por valor</button>
              </div>

              {mode === "manual" ? (
                <div className="group-content">
                  <p className="mode-description">Marque os talões que quer reunir. O grupo mantém a sequência original.</p>
                  <div className="selection-summary">
                    <span>Na seleção</span>
                    <strong>{selectedGroup.entries.length} <small>{selectedGroup.entries.length === 1 ? "serviço" : "serviços"}</small></strong>
                    <strong>{formatMoney(selectedGroup.totalCents)}</strong>
                  </div>
                  <div className="group-actions">
                    <button className="button button-primary full-button" type="button" disabled={selectedGroup.entries.length === 0} onClick={createSelectedGroup}>Agrupar selecionados</button>
                    <button className="text-button" type="button" onClick={selectUngrouped}>Selecionar pendentes</button>
                    <button className="text-button" type="button" onClick={() => setSelectedIds([])}>Limpar seleção</button>
                  </div>
                  <div className="group-list" aria-live="polite">
                    <h3>Grupos manuais</h3>
                    {manualGroupDetails.length === 0 ? (
                      <p className="empty-note">Ainda não há grupos. Selecione serviços na tabela para criar o primeiro.</p>
                    ) : manualGroupDetails.map((group) => (
                      <div className="group-summary" key={group.id}>
                        <span className="utility-tab">G{String(group.id).padStart(2, "0")}</span>
                        <span>{group.entries.length} {group.entries.length === 1 ? "serviço" : "serviços"}</span>
                        <strong>{formatMoney(group.totalCents)}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="group-content">
                  <label className="target-field" htmlFor="group-target">
                    <span>Valor-alvo por grupo</span>
                    <span className="target-input-wrap"><span>R$</span><input id="group-target" inputMode="decimal" value={targetText} onChange={(event) => setTargetText(event.target.value)} aria-invalid={targetText.trim() !== "" && targetCents === null} /></span>
                  </label>
                  {targetCents === null && <p className="field-error" role="alert">Digite um valor válido, por exemplo 500,00.</p>}
                  <p className="rule-note">Regra demonstrativa: o grupo fecha ao alcançar ou ultrapassar o alvo; o serviço que cruza o valor permanece nele.</p>
                  <div className="group-list auto-groups" aria-live="polite">
                    <h3>Prévia automática <span>{automaticResult.groups.length} {automaticResult.groups.length === 1 ? "grupo" : "grupos"}</span></h3>
                    {automaticResult.groups.map((group, index) => {
                      const first = group.entries[0];
                      const last = group.entries[group.entries.length - 1];
                      return (
                        <div className="group-summary" key={`auto-${index}`}>
                          <span className="utility-tab">G{String(index + 1).padStart(2, "0")}</span>
                          <span>Talões {first ? formatSequence(first.sequence) : "—"}–{last ? formatSequence(last.sequence) : "—"} · {group.entries.length}</span>
                          <strong>{formatMoney(group.totalCents)}</strong>
                        </div>
                      );
                    })}
                    {automaticResult.pending.length > 0 && (
                      <div className="group-summary pending-summary">
                        <span className="group-tag group-pending">ABERTO</span>
                        <span>{automaticResult.pending.length} {automaticResult.pending.length === 1 ? "serviço" : "serviços"} abaixo do alvo</span>
                        <strong>{formatMoney(automaticResult.pending.reduce((sum, entry) => sum + entry.amountCents, 0))}</strong>
                      </div>
                    )}
                    {automaticResult.groups.length === 0 && automaticResult.pending.length === 0 && (
                      <p className="empty-note">Adicione serviços com valores válidos para simular os grupos.</p>
                    )}
                  </div>
                </div>
              )}

              <div className="review-area">
                <button className="button button-secondary full-button" type="button" onClick={finishReview}>
                  {reviewed ? "Conferência marcada" : "Conferir lote"}
                </button>
                <p>Esta ação só altera o estado visual do protótipo.</p>
              </div>
            </aside>
          </div>

          <footer className="page-footer" id="history">
            <span>Ordem de inserção preservada nesta sessão.</span>
            <span>Entrada em lote · protótipo sem banco de dados</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
