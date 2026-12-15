# Tasks

## 1. Bedroom layout and art direction

- [x] 1.1 Review the bedroom layout and representative child with the owner; verify spawn markers, clearance behind and between furniture, and consistent ground-contact anchors.
- [x] 1.2 Build the single-screen bedroom and present the child and keyboard instructions; verify fixed framing, readability, and asset provenance.

## 2. Movement and collision

- [x] 2.1 Implement bounded ground-plane movement and collision with solid footprints; unit-test diagonal normalization, room bounds, spawn clearance, and representative furniture edges and aisles.
- [x] 2.2 Connect keyboard input and idle/walk presentation; browser-test movement, stopping, and a representative obstacle while preserving both existing startup paths.

## 3. Magical action preview and review

- [x] 3.1 Document Space as the preview control and bind it to the separate wand/dust animation; verify the child returns to ordinary presentation and no tag or sleep outcome occurs.
- [x] 3.2 Run the full quality gates, review readability and movement feel in-browser, and obtain fresh review of the diff. Record limitations and request owner acceptance.

## Verification

The owner playtested the room and confirmed the movement feels good. Local
formatting, lint, typecheck, production build, seven unit tests, and two
runs of the six Chromium checks passed. A fresh reviewer identified three
browser-test issues and confirmed the revisions addressed all three.
The browser tests sample rendered pixels and may need updates if the
prototype artwork or renderer changes. Hosted CI is not yet verified for M1.
