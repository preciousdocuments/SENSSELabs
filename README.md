# SENSSELabs

SENSSELabs is a cross platform workspace for turning medical 2D imaging studies into interactive 3D views. This repository currently contains the browser application shell and a proposed service boundary; image reconstruction is not implemented yet.

## Local preview

Open `index.html` in a modern browser. The current prototype uses plain HTML, CSS, and JavaScript so the product shape can be reviewed before choosing a production framework or hosting provider.

### Interactive workflow demo

- Choose DICOM files or a ZIP archive from **New study**. The browser uses the selected file names and sizes to populate a simulated workflow; it does not upload or parse the files.
- Watch the sample steps for DICOM inspection, slice ordering, volume assembly, and viewer preparation.
- Open one of the example anatomy cards (lungs, brain, or cardiac CTA) to try the 3D-style viewport, opacity and slice controls, and view rotation button.

All anatomy visuals, volume metadata, and processing progress in this prototype are illustrative. No DICOM data is transferred or reconstructed.

## Proposed application architecture

```text
Browser (macOS / Windows)
  ├─ Study workspace: upload, study list, processing state
  ├─ Viewer: 2D stack controls + WebGL 3D viewport (future)
  └─ API client: authenticated HTTPS requests; no reconstruction in UI
          │
          ▼
Application API
  ├─ Identity and access control
  ├─ Study metadata and audit events
  ├─ Short-lived upload/download URLs
  └─ Job orchestration and status events
          │
          ├── Encrypted object storage (originals / derived volumes)
          └── Isolated processing workers (DICOM ingest → validation → volume build → 3D derivatives)
```

### Suggested boundaries

- Keep the web client platform neutral. Use browser capabilities for presentation and interaction, not as the trusted processing or storage layer.
- Treat uploads as asynchronous jobs. The API should return a study/job identifier, and the UI should render explicit queued, processing, ready, and failed states.
- Keep original imaging and generated derivatives in private storage. The API should authorize access and issue short-lived scoped URLs; do not put image bytes in application logs.
- Isolate DICOM parsing and reconstruction in workers so CPU and memory intensive work can scale independently from the web/API tier.
- Add authentication, tenant isolation, encryption, retention controls, and audit logging before handling real patient data. This prototype uses sample display data only.

## Next implementation steps

1. Choose the first supported input format and define the ingest contract (for example, DICOM series upload).
2. Add a typed API client and a backend contract for creating studies and reporting job status.
3. Add secure upload handling and a worker pipeline that validates input before reconstruction.
4. Integrate a medical image viewer and define which 3D output formats the first release must support.
