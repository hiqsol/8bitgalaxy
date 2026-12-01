---
status: polish
scope: core
---

1. **Card** [[Type]]s and their [[Property|Properties]] are in the
   table below, `L` is the current [[Level]], `X` the [[ExtraPrice]]
2. A **Card** with [[Range]] 0 doesn't [[Move]] on its own, with
   [[Capacity]] 0 it carries no [[Cargo]]
3. The **Cargo of** column tells which [[Ship]] carries the **Card**
   as [[Cargo]]: any, or for a [[Structure]] by [[Class]], when its
   [[Class]] handles the **Card**, see [[Class#5]]
4. Every **Card** has a [[Class]] and a [[Level]]: a [[Deck]]
   **Card**, a [[World]] and a [[Galaxy]] **Card** too

| [[Type]] | [[Role]] | [[Origin]] | [[Range]] | [[Size]] | [[Capacity]] | [[Cargo]] of |
|---|---|---|---|---|---|---|
| [[Ship]] | [[Actor]] | [[Industrial]] | L | L + X | L | - |
| [[Hero]] | [[Actor]] | [[Social]] | L | L + X | L | any [[Ship]] |
| [[Tool]] | [[Unit]] | [[Industrial]] | 0 | L + X | 0 | any [[Ship]] |
| [[Colony]] | [[Structure]] | [[Social]] | 0 | L + X | L | a [[Ship]] by [[Class]] |
| [[Base]] | [[Structure]] | [[Industrial]] | 0 | L + X | L | a [[Ship]] by [[Class]] |
| [[Hyperstructure]] | [[Structure]] | [[Social]], [[Industrial]] | 0 | L + X | L | never |
| [[Event]] | [[Agenda]] | none | - | - | - | - |
| [[Objective]] | [[Agenda]] | none | - | - | - | - |

#### Notes

1. Rule 4 is a design principle: a player reads every **Card** the
   same way, and a rule on [[Class]] or [[Level]], e.g. [[Defense]],
   [[Prerequisites]] or [[Singularity]], reaches every **Card**
