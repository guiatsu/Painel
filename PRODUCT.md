# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js + TypeScript, chosen for a UI-first project intended for Vercel. Supabase and APIs are future phases, not part of the initial interface.

## Users

The user's father is the primary day-to-day user: he works as an auto electrician in an automotive repair shop. His son will also use and manage the interface. A possible future employer user may enter service values directly; that role and its permissions are undecided. The interface should prioritize the computer while remaining quick to access on a phone.

## Product Purpose

Record, visualize, and manage services performed by the user's father, including the individual value of each service. Help the family see totals and combine services into value groups while retaining insertion order.

## Positioning

The confirmed product mechanism is a service ledger with individually valued entries and both manual and target-based grouping in insertion order. No market differentiation claim has been established.

## Operating Context

The initial release is an interface-only prototype. The father will often transcribe batches of roughly 200–300 paper service slips manually, primarily on a computer, with quick access from a phone. A later phase may add a database/API, possibly Supabase; a Hermes agent/bot may listen in a Telegram group and read or write database data, and the interface may then show those updates. Vercel is the intended hosting platform. The exact workflow and permissions for the possible employer user are undecided.

## Capabilities and Constraints

- Initial phase: UI only; no database, API, Telegram listener, or persistent storage.
- Planned grouping modes: manual and automatic, both preserving service insertion order.
- Automatic grouping target semantics are undecided. Any prototype behavior must be identified as an assumption and remain easy to change.
- Individual service values and insertion order are confirmed. The interface must make high-volume manual transcription practical. Other entry fields and group lifecycle are undecided.
- Working project title: Painel de Serviços; final product name is undecided.
- Locale/currency: Brazilian Portuguese and BRL are working assumptions based on the user's context; confirm before connecting real data.

## Evidence on Hand

No real service records, company details, branding, or other factual assets have been provided. Use synthetic, visibly identified sample data in the UI; do not imply it is real.

## Product Principles

- Preserve the order in which services are entered.
- Make repetitive transcription of large batches of paper slips fast and low-friction.
- Keep each service's value individually visible.
- Make the total of a group understandable without hiding its member services.
- Deliver the interface before adding storage or external integrations.

## Accessibility & Inclusion

No product-specific accessibility requirements were established. The interface should still use semantic controls, keyboard-accessible interactions, and readable contrast.
