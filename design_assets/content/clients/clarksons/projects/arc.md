---
title: "Refactoring the Arc platform"
year: "2015"
role: "Senior software engineer"
services: [engineering, training]
order: 1
---

## the problem

In the rush to deliver, the design had suffered: god classes, arrow code and a few methods over 1,500 lines, raising the cost of ownership.

## what I did

- Removed the EDMX and moved the domain model to its own project (150 classes, thousands of references)
- Moved service logic out of controllers
- Introduced Jasmine tests in the Angular app
- Introduced KISS, YAGNI, DRY and SOLID, particularly role-based interfaces

## the outcome

A codebase that was cheaper to own and easier for the next person to work in.
