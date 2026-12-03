---
title: "Breaking up the Asset Work Space monolith"
year: "2017"
role: "Tech lead"
services: [engineering, training, agile]
order: 1
---

## the problem

Most of Asset Work Space lived in a monolithic solution of 205 projects, with anti-patterns, cross-domain dependencies and slow, expensive integration tests. Meanwhile UMG was racing to preserve millions of physical assets, some from the late 19th century.

## what I did

- Moved the single-page app into its own deployment pipeline
- Moved features one by one into a new .NET Core solution on Kubernetes
- Replaced class-level tests with behaviour-level BDD and contract tests
- Mentored the team in red-green-refactor and SOLID; introduced pairing and three amigos
- Replaced the S3 JavaScript upload with Aspera Connect

## the outcome

The monolith was refactored feature by feature rather than rewritten, while the team's velocity went up.
