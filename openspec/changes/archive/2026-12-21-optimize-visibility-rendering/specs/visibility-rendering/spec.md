# Visibility Rendering Spec Delta

## Purpose

Render local line-of-sight fog efficiently while preserving gameplay visibility rules.

## ADDED Requirements

### Requirement: Visual fog follows world visibility

The local game SHALL render softened fog for the current viewport using the current viewer position and sight-blocking geometry, without using visual fog as an authorization boundary.

#### Scenario: Obstruction and doorway
- **WHEN** a wall or tall furniture blocks sight, or an open doorway permits it
- **THEN** the viewport fog represents the corresponding occluded or visible region

#### Scenario: Camera or viewer moves
- **WHEN** the camera or viewer position changes in the current fixed-geometry map
- **THEN** the visual fog updates to reflect the new view

#### Scenario: Gameplay checks
- **WHEN** fog is rendered
- **THEN** participant visibility and tagging continue to use the exact gameplay sight rules

### Requirement: Rendering performance is measured

The implementation SHALL record a reproducible comparison of representative movement rendering before and after the change.

#### Scenario: Comparison
- **WHEN** the optimized renderer is evaluated
- **THEN** the measurement identifies the environment, workload and observed results without claiming unmeasured frame rates
