import type { ModuleBlueprint } from '../types/aether';

export const MODULE_BLUEPRINTS: ModuleBlueprint[] = [
  {
    id: 'core',
    name: 'AETHER Core Intelligence',
    subtitle: 'Central multimodal reasoning & planning engine',
    stage: 'Stage 1 — Active',
    status: 'live',
    summary:
      'Context-aware natural language intelligence that identifies intent, decomposes complex requests into clear steps, explains its reasoning, and surfaces uncertainty.',
    capabilities: [
      'Multi-turn context-aware dialogue with SSE streaming and structured reasoning',
      'Intent extraction, step-by-step decomposition, and uncertainty disclosure',
      'Multilingual communication and explicit confirmation before consequential actions',
    ],
    mlArchitecture: {
      problemDefinition:
        'Map open-ended human requests into grounded explanations, structured action plans, and calibrated uncertainty disclosures.',
      datasetAndInputs:
        'Conversation turn history, active module context, and preferred response language.',
      modelApproach:
        'Server-side Gemini 4 Hydrogen Interactions API with schema-constrained structured output and low-latency streaming.',
      evaluationMetrics:
        'Response relevance, JSON schema conformance, explicit uncertainty coverage, and streaming latency.',
      limitations:
        'No autonomous execution of real-world actions; relies on user-supplied context without fabricated live telemetry.',
    },
    samplePrompt:
      'Help me break down a community solar microgrid feasibility study into clear research steps and highlight key uncertainties.',
  },
  {
    id: 'learning',
    name: 'Human Learning Intelligence',
    subtitle: 'Adaptive learning plans & gap detection',
    stage: 'Stage 3 — Scheduled',
    status: 'planned',
    summary:
      'Personalized skill assessment, knowledge gap analysis, interactive quizzes, and adaptive study recommendations.',
    capabilities: [
      'Diagnostic skill assessments and adaptive difficulty calibration',
      'Personalized multi-week learning roadmaps with progress tracking',
      'Multilingual concept explanations tailored to learner pace',
    ],
    mlArchitecture: {
      problemDefinition:
        'Classify learner mastery across concept graphs and predict knowledge gaps from quiz performance.',
      datasetAndInputs:
        'User quiz responses, response latency, topic tags, and self-reported proficiency.',
      modelApproach:
        'Mastery classification (Gradient Boosting / Logistic IRT prototype) paired with LLM explanation synthesis.',
      evaluationMetrics:
        'AUC-ROC on next-question correctness, calibration error, and learner retention over sessions.',
      limitations:
        'Scheduled for Stage 3; currently accessible through AETHER Core scoped to learning guidance.',
    },
    samplePrompt:
      'Design a 4-week adaptive learning plan to master applied machine learning math, starting with a 3-question diagnostic.',
  },
  {
    id: 'health',
    name: 'Health Navigator',
    subtitle: 'Medical literacy & appointment preparation',
    stage: 'Stage 4 — Scheduled',
    status: 'planned',
    summary:
      'Translate complex medical terminology, organize medication lists, and prepare structured questions for licensed clinicians.',
    capabilities: [
      'Plain-language medical terminology and lab note explanations',
      'Doctor appointment preparation checklists and question builders',
      'Strict safety boundary: education only, never diagnosis or prescribing',
    ],
    mlArchitecture: {
      problemDefinition:
        'Extract structured clinical concepts from user notes and translate them into accessible literacy summaries.',
      datasetAndInputs:
        'User-entered medication schedules, terminology queries, and appointment goals.',
      modelApproach:
        'Domain-guarded LLM synthesis with strict non-diagnostic safety constraints and verified health reference retrieval.',
      evaluationMetrics:
        'Readability score (Flesch-Kincaid), safety guardrail adherence, and omission of diagnostic claims.',
      limitations:
        'Educational navigation only; does not diagnose disease, prescribe treatment, or replace licensed medical care.',
    },
    samplePrompt:
      'Explain what an HbA1c lab measurement means in plain language and list 5 questions I can ask my doctor.',
  },
  {
    id: 'safety',
    name: 'Disaster Intelligence & Safety',
    subtitle: 'Preparedness & environmental hazard awareness',
    stage: 'Stage 4 — Scheduled',
    status: 'planned',
    summary:
      'Emergency preparedness checklists, weather and hazard awareness, and resilient community safety planning.',
    capabilities: [
      'Household emergency kit and evacuation readiness planning',
      'Weather, flood, heatwave, and air-quality risk interpretation',
      'Honest uncertainty framing without false deterministic predictions',
    ],
    mlArchitecture: {
      problemDefinition:
        'Estimate regional hazard exposure indices from meteorological and environmental time-series signals.',
      datasetAndInputs:
        'Authorized location coordinates, official weather feeds, and historical anomaly baselines.',
      modelApproach:
        'Time-series anomaly detection and probabilistic risk classification (prototype awaiting live weather feed integration).',
      evaluationMetrics:
        'Brier score for probabilistic alerts, false-alarm rate, and forecast lead-time stability.',
      limitations:
        'Never claims deterministic disaster prediction; Stage 4 will connect live public meteorological APIs.',
    },
    samplePrompt:
      'Create a practical 72-hour heatwave and power-outage preparedness plan for an urban household.',
  },
  {
    id: 'communication',
    name: 'Universal Communication Engine',
    subtitle: 'Multilingual translation & accessible interaction',
    stage: 'Stage 2 — Scheduled',
    status: 'planned',
    summary:
      'Bridge language and accessibility barriers with text simplification, translation, and multimodal document understanding.',
    capabilities: [
      'Cross-language translation with cultural nuance preservation',
      'Text simplification for cognitive accessibility and varied reading levels',
      'Multimodal document and voice workflows in Stage 2',
    ],
    mlArchitecture: {
      problemDefinition:
        'Translate and adapt text across languages and reading levels while preserving factual fidelity.',
      datasetAndInputs:
        'Source text, target language, target reading complexity, and uploaded document context in Stage 2.',
      modelApproach:
        'Transformer multilingual reasoning and speech synthesis pipelines.',
      evaluationMetrics:
        'Semantic preservation score, target readability index, and terminology consistency.',
      limitations:
        'Stage 1 supports multilingual text via AETHER Core; audio transcription and image OCR arrive in Stage 2.',
    },
    samplePrompt:
      'Simplify a complex municipal water-conservation notice into plain English and Spanish.',
  },
  {
    id: 'environment',
    name: 'Environmental Intelligence',
    subtitle: 'Sustainability analytics & carbon estimation',
    stage: 'Stage 4 — Scheduled',
    status: 'planned',
    summary:
      'Analyze energy consumption patterns, estimate carbon footprints transparently, and recommend practical sustainability steps.',
    capabilities: [
      'Transparent household and organizational carbon estimation',
      'Energy efficiency and waste-reduction action planning',
      'Strict separation of measured readings from modeled estimates',
    ],
    mlArchitecture: {
      problemDefinition:
        'Forecast energy consumption anomalies and rank high-impact emission reduction interventions.',
      datasetAndInputs:
        'User utility readings, transit logs, and regional grid emission factors.',
      modelApproach:
        'Time-series forecasting and constrained optimization recommender.',
      evaluationMetrics:
        'MAPE on consumption forecasts and verified emissions factor accuracy.',
      limitations:
        'Scheduled for Stage 4; estimates depend on regional grid assumptions clearly disclosed to users.',
    },
    samplePrompt:
      'Estimate the highest-leverage ways a 3-person household can reduce electricity and food waste over 90 days.',
  },
  {
    id: 'resources',
    name: 'Human Resource Discovery',
    subtitle: 'Education, career & community support pathways',
    stage: 'Stage 4 — Scheduled',
    status: 'planned',
    summary:
      'Connect people to trustworthy educational programs, skill pathways, public assistance information, and volunteer opportunities.',
    capabilities: [
      'Structured discovery across education, career, and civic services',
      'Interest and need-based matching without invasive profiling',
      'Verification checklists to help users evaluate public programs',
    ],
    mlArchitecture: {
      problemDefinition:
        'Rank relevant educational, civic, and career opportunities based on explicit user needs.',
      datasetAndInputs:
        'Explicit user goals, skill interests, and optional region.',
      modelApproach:
        'Embedding-based semantic retrieval paired with structured eligibility filtering.',
      evaluationMetrics:
        'NDCG@5 relevance and source trustworthiness verification.',
      limitations:
        'Scheduled for Stage 4; AETHER Core currently helps structure searches and eligibility questions without fabricating local listings.',
    },
    samplePrompt:
      'Outline how to evaluate accredited free or low-cost renewable energy technician training programs.',
  },
  {
    id: 'decisions',
    name: 'Predictive Decision Intelligence',
    subtitle: 'Multi-scenario analysis & risk comparison',
    stage: 'Stage 5 — Scheduled',
    status: 'planned',
    summary:
      'Model complex decisions across competing scenarios, inspect trade-offs, quantify uncertainty, and compare outcomes.',
    capabilities: [
      'Variable identification and multi-scenario tree comparison',
      'Advantage/disadvantage matrices with explicit confidence bounds',
      'Sensitivity analysis before committing to major choices',
    ],
    mlArchitecture: {
      problemDefinition:
        'Decompose multi-attribute decisions into weighted scenarios and uncertainty intervals.',
      datasetAndInputs:
        'Decision statement, constraints, time horizon, and user priority weights.',
      modelApproach:
        'Monte Carlo sensitivity modeling combined with structured LLM scenario critique.',
      evaluationMetrics:
        'Calibration of confidence ranges and decision-tree completeness.',
      limitations:
        'Scheduled for Stage 5; scenario projections indicate plausible trade-offs, never guaranteed futures.',
    },
    samplePrompt:
      'Compare three career transition scenarios over the next 24 months, including key risks, reversible steps, and uncertainties.',
  },
  {
    id: 'earth',
    name: 'Digital Twin Earth',
    subtitle: 'Interactive 3D planetary & regional layers',
    stage: 'Stage 6 — Scheduled',
    status: 'planned',
    summary:
      'Three-dimensional planetary exploration combining geographic context, environmental layers, and clear provenance labeling.',
    capabilities: [
      'Interactive 3D WebGL Earth globe with smooth orbital inspection',
      'Weather, air-quality, and hazard overlay toggles',
      'Explicit provenance indicators separating measured, estimated, and prototype layers',
    ],
    mlArchitecture: {
      problemDefinition:
        'Aggregate geospatial environmental signals onto a real-time 3D planetary coordinate sphere.',
      datasetAndInputs:
        'Lat/lon telemetry layers, regional environmental indices, and geospatial boundaries.',
      modelApproach:
        'Three.js WebGL spatial rendering with dynamic layer shaders and regional ML risk overlays.',
      evaluationMetrics:
        'Frame pacing (60 FPS target), spatial projection accuracy, and provenance clarity.',
      limitations:
        'Scheduled for Stage 6; currently represented by the Core Neural Field and modular architecture blueprint.',
    },
    samplePrompt:
      'Explain how planetary digital twins integrate satellite observations, ground sensors, and climate models with uncertainty bounds.',
  },
];
