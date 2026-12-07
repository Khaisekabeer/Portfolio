# All 20 projects. Sources: Muhammed_Khaise_CV.tex (Dec 4 2026) and the public
# GitHub READMEs. Nothing here is invented: every number comes from those files.
#
# Fields
#   featured  True → one of the compact stacked cards on the page
#   hero      (value, label): the one number a featured card shows
#   stats     (label, was, now): the numbers row in the project's sheet
#   media     optional picture or video, shown on the card and in the sheet:
#               media=dict(kind="image", src="assets/projects/curriculens.webp",
#                          alt="CurricuLens answering a syllabus question")
#               media=dict(kind="video", src="assets/projects/bustracker.mp4",
#                          poster="assets/projects/bustracker.webp",
#                          alt="Buses moving on the live map")
#             Videos play muted and looped, only while on screen.
# After editing:  python tools/build_projects.py index.html

GH = "https://github.com/Khaisekabeer/"

CATS = {
    "ai": "AI & ML",
    "data": "Data & Research",
    "quantum": "Quantum",
    "web": "Web & Systems",
}

P = [
  dict(id="curriculens", hero=("1.1 s", "first-token latency, down from 13 s"), cat="ai", featured=True,
       media=dict(kind="image", src="assets/projects/curriculens.webp", w=1024, h=494, shot=True,
                  alt="CurricuLens live web interface showing the syllabus chat home screen, conversation sidebar, and DUK 2025 syllabus selector"),
       title="CurricuLens", kicker="Hybrid RAG study assistant",
       badge="Live", live=True,
       summary="A study assistant that answers questions on 386 courses from 49 syllabus PDFs, citing its source for every answer. Live for Digital University Kerala students.",
       line="RAG study assistant for 386 university courses, live for students.",
       stats=[("First-token latency", "13 s", "1.1 s"), ("Retrieval MRR", "0.91", "0.97"), ("Hit@5 on 46 labeled queries", None, "100%")],
       points=[
         "Answers questions on 386 courses from 49 syllabus PDFs and cites the syllabus source for every answer.",
         "Hybrid retrieval: BGE dense search plus BM25 keyword search, fused with Reciprocal Rank Fusion and re-ranked by a cross-encoder. MRR rose from 0.91 to 0.97 at 100% Hit@5.",
         "Evaluation harness with a retrieval ablation, a JSON-output LLM-as-a-judge for faithfulness and relevance, and an answer verifier that runs in production.",
         "First-token latency cut from 13 s to 1.1 s with the Gemini API, a local Llama 3.2 fallback, an answer cache and an intent router.",
         "Streaming FastAPI backend on AWS EC2 with Docker, HTTPS, login, rate limiting and GitHub Actions CI; fine-tuning pipeline with QLoRA exported to Ollama.",
       ],
       tools=["Python", "FastAPI", "Gemini API", "Llama 3.2", "BM25", "ChromaDB", "Docker", "AWS EC2"],
       links=[("Live site", "https://curriculens.duckdns.org"), ("GitHub", GH + "Curriculens-DUK-chatbot")]),

  dict(id="bustracker", hero=("7 s", "between live GPS fixes from each bus"), cat="web", featured=True,
       media=dict(kind="image", src="assets/projects/bustracker.webp",
                  alt="Minimalist 3D twilight diorama of frosted-glass city blocks, elevated flyover route and orange GPS rings"),
       title="DUK BusTracker", kicker="Live bus tracking, firmware to phone",
       badge="Deployed", live=True,
       summary="The university's live bus tracker, built end to end: GPS tracker firmware, an Android app, a public web tracker and an admin dashboard.",
       line="University bus tracker: ESP32 firmware, Android app, web and ETA model.",
       stats=[("Between GPS fixes from each bus", None, "7 s"), ("Surfaces built: firmware, app, web, admin", None, "4"), ("Model retraining, tracked in MLflow", None, "Weekly")],
       points=[
         "Built the system end to end: ESP32 GPS tracker firmware, a React Native Android app, a public web tracker and a React admin dashboard.",
         "Firmware with a Quectel cellular modem sends a fix every 7 seconds, keep-alives when idle, and restarts the GNSS receiver after 3 minutes without a fix.",
         "Real-time, road-snapped bus positions and route timelines over WebSocket, with proximity and delay push alerts.",
         "Hybrid ETA: LightGBM served with ONNX Runtime plus a self-hosted OSRM routing engine, with the OpenStreetMap graph patched to route over elevated flyovers.",
         "Ubuntu production stack: systemd, Nginx with WebSocket support and rate limiting, PostgreSQL, Redis and Docker.",
       ],
       tools=["ESP32", "React Native", "FastAPI", "PostgreSQL", "Redis", "WebSocket", "LightGBM", "OSRM"],
       links=[]),

  dict(id="copilot", hero=("NCME 2026", "presented at the Institution of Engineers (India)"), cat="ai", featured=True,
       media=dict(kind="image", src="assets/projects/copilot.webp",
                  alt="Five frosted-glass and titanium autonomous agent nodes linked by glowing mint optical fibers around a dark core"),
       title="Career Copilot", kicker="Multi-agent job discovery and verification",
       badge="Presented at NCME 2026",
       summary="A LangGraph multi-agent system that finds jobs, screens out scams, matches them to a resume and tailors it without inventing anything.",
       line="LangGraph agents that find, verify and match jobs. Presented at NCME 2026.",
       points=[
         "LangGraph multi-agent system for autonomous job discovery, parsing and verification across web portals and ATS APIs.",
         "Screens listings for scams, scores them for trustworthiness and removes duplicates and stale posts.",
         "Ranks jobs by semantic similarity and skill coverage, and reports skill gaps.",
         "Truthfulness-guarded resume tailoring removes any claim the original resume does not support, and shows ATS keyword coverage before and after.",
         "Presented at NCME, National Seminar on Emerging Domains in Robotics and AI, Institution of Engineers (India), Kerala State Centre, September 2026.",
       ],
       tools=["LangGraph", "FastAPI", "RabbitMQ", "Qdrant", "PostgreSQL", "React", "Docker"],
       links=[]),

  dict(id="quantum-ev", hero=("1st place", "IBM Qiskit Fall Fest 2026, Quantum Hack Day Kochi"), cat="quantum", featured=True,
       media=dict(kind="image", src="assets/projects/quantum-ev.webp", w=1024, h=489, shot=True,
                  alt="Quantum.ev web interface showing the active EV fleet panel, KSEB time-of-use tariff chart, and Kerala charging station map around Kottayam"),
       title="Quantum EV Charging", kicker="EV charging optimization with QAOA",
       badge="First Place · IBM Qiskit Fall Fest 2026",
       summary="A hybrid quantum-classical solver that assigns electric vehicles to charging stations and time slots, at the lowest combined cost.",
       line="Hybrid LNS + QAOA solver for EV charging. First Place, Quantum Hack Day Kochi.",
       points=[
         "Hybrid Large Neighborhood Search and QAOA solver in IBM Qiskit that assigns electric vehicles to charging stations and time slots.",
         "Minimizes combined energy, waiting and driving costs using time-of-use tariffs and charger availability.",
         "Solution quality benchmarked against an exact MILP solver.",
         "Web UI that visualizes the optimization results and charging simulations.",
         "First Place, IBM Qiskit Fall Fest 2026 x QuantumX, Quantum Hack Day Kochi.",
       ],
       tools=["IBM Qiskit", "QAOA", "Large Neighborhood Search", "MILP", "Python"],
       links=[("Live demo", "https://quantumev.vercel.app")]),

  dict(id="vigileye", hero=("1,595", "CVEs matched semantically with FAISS"), cat="ai", featured=True,
       media=dict(kind="image", src="assets/projects/vigileye.webp",
                  alt="Minimalist 3D security camera optical lens barrel with glowing peach and orange scanning rings and a frosted glass shield arc"),
       title="VigilEye", kicker="AI vulnerability assessment for CCTV and DVRs",
       badge="First Prize · SIH InnoFest 2025",
       summary="Scans CCTV and DVR devices, links them to known vulnerabilities and maps each finding to India's data-protection law.",
       line="Semantic CVE matching for CCTV devices. First Prize, SIH InnoFest 2025.",
       stats=[("CVEs embedded in a FAISS index", None, "1,595"), ("Team size; I owned ML and reporting", None, "6")],
       points=[
         "Semantic CVE matching: 1,595 CVEs embedded with MiniLM into a FAISS index, linking scanned devices to known vulnerabilities.",
         "Combined with a Random Forest risk predictor and rule-based checks, ranked by CVSS severity.",
         "Mistral RAG pipeline over India's Digital Personal Data Protection (DPDP) Act that maps vulnerabilities to compliance duties.",
         "PDF security reports with charts, CVE details and mitigation steps, generated with Puppeteer.",
         "First Prize, SIH InnoFest Hackathon 2025 (team of 6; I owned ML and reporting).",
       ],
       tools=["Python", "Flask", "Sentence Transformers", "FAISS", "Mistral", "Node.js", "MongoDB", "React"],
       links=[]),

  dict(id="fairgrunt", hero=("0.34 → 0.54", "fraud recall, with the fairness gap halved"), cat="data", featured=True,
       media=dict(kind="image", src="assets/projects/fairgrunt.webp",
                  alt="Crystalline 3D network graph of frosted pearl and lavender glass spheres split by a glass plane with two highlighted orange nodes"),
       title="FairGRUNT-T", kicker="Fair fraud detection on dynamic financial graphs",
       badge="Paper reproduction + extension",
       summary="Reproduced a 2025 fairness paper and extended it to a timestamped fraud graph with 3.7 million nodes.",
       line="Fair GNN fraud detection on a 3.7M-node graph. Paper reproduction, extended.",
       stats=[("Fraud recall", "0.34", "0.54"), ("Equal-opportunity gap", "0.057", "0.029"), ("Nodes in the DGraphFin graph", None, "3.7M")],
       points=[
         "Reproduced FairGRUNT (Santos et al., ASONAM 2025) and extended it to the timestamped DGraphFin fraud graph (3.7M nodes, 4.3M edges).",
         "Residual GCN and MLP encoder on a recency-weighted graph, trained with fraud, cohort, decorrelation and soft statistical-parity losses.",
         "Raised fraud recall from 0.34 to 0.54 and halved the equal-opportunity gap (0.057 to 0.029) for a 0.01 AUC drop.",
         "Fully reproducible: config-driven experiments and scripts that regenerate every results table and figure.",
       ],
       tools=["Python", "PyTorch", "Graph Neural Networks", "NumPy", "Scikit-learn"],
       links=[("GitHub", GH + "fairgrunt")]),

  dict(id="tradesense", hero=("96.5%", "accuracy, up from 26.1% zero-shot"), cat="ai", featured=True,
       media=dict(kind="image", src="assets/projects/tradesense.webp",
                  alt="Ascending frosted-glass candlestick prism pillars glowing with rose-pink, pearl and one warm orange pivotal bar"),
       title="TradeSense", kicker="Financial sentiment with QLoRA fine-tuning",
       badge="Fine-tuned LLM",
       summary="Fine-tuned Gemma 3 to read financial news as positive, negative or neutral, training about 1% of its parameters on a single GPU.",
       line="Gemma 3 fine-tuned with QLoRA: 26.1% to 96.5% accuracy.",
       stats=[("Test accuracy", "26.1%", "96.5%"), ("Parameters trained (6.5M of 658M)", None, "~1%"), ("Training time on one T4 GPU", None, "11 min")],
       points=[
         "Fine-tuned Gemma-3-1B-it with QLoRA (4-bit NF4 quantization and LoRA adapters) to classify financial news.",
         "Test accuracy rose from 26.1% (zero-shot) to 96.5%, with 0.96 macro F1 on 226 held-out Financial PhraseBank sentences.",
         "Trained 6.5M of 658M parameters in 11 minutes on one T4 GPU: 3.7 GB peak memory, a 24.9 MB adapter.",
         "Cleaned and deduplicated 2,259 labeled sentences into stratified 80/10/10 splits.",
       ],
       tools=["PyTorch", "Hugging Face", "PEFT", "QLoRA", "bitsandbytes", "Gemma 3"],
       links=[]),

  # ── In the folder only ──────────────────────────────────────────
  dict(id="riskyn", cat="ai", title="Riskyn", kicker="Cyber risk quantification platform",
       badge="Third Prize · SIH InnoFest 2026",
       line="Calibrated XGBoost + 10,000-run Monte Carlo for cyber Value at Risk.",
       points=[
         "Calibrated XGBoost models (isotonic) predict incident likelihood and financial impact for each IT asset.",
         "Enterprise cyber Value at Risk at 90%, 95% and 99% from a 10,000-iteration Monte Carlo simulation, plus expected annual loss.",
         "SHAP explains each asset's top risk drivers; MITRE ATT&CK techniques mapped to NIST controls using live NVD CVE feeds.",
         "Budget-constrained security investment optimizer and attack path simulator, served through FastAPI to a React dashboard.",
       ],
       tools=["XGBoost", "SHAP", "NumPy", "FastAPI", "SQLite", "React"], links=[]),

  dict(id="fraud-platform", cat="data", title="Real-Time Fraud Detection", kicker="Streaming data platform",
       badge="Team of 5",
       line="Kafka → Spark lakehouse over 6.36M transactions, orchestrated by Airflow.",
       points=[
         "Apache Airflow DAG chaining Kafka ingestion, Spark Bronze/Silver/Gold ETL, fraud scoring and PostgreSQL loading over 6.36M PaySim transactions.",
         "Data-quality gates validate every lakehouse layer and stop the run before bad data reaches the model.",
         "3 retries with 5-minute backoff, failure alerts, single-run concurrency and an end-of-run health check.",
         "Feeds a gradient-boosted fraud model (0.77 precision, 0.73 recall, 0.75 F1) served through a FastAPI dashboard.",
       ],
       tools=["Apache Kafka", "PySpark", "Airflow", "PostgreSQL", "FastAPI", "Docker Compose"], links=[]),

  dict(id="adb-quantum", cat="quantum", title="Quantum Disaster Bond Pricing", kicker="ADB Quantum Innovation Challenge",
       badge="Team Droid · Phase 1",
       line="Amplitude estimation for catastrophe bonds: all 13 evaluation cases passed.",
       points=[
         "Priced rare cross-border catastrophe losses for parametric disaster bonds with Iterative Amplitude Estimation.",
         "Passed all 13 official evaluation cases (7 public, 6 unseen holdout) across the ADB and World Bank tracks.",
         "Used 14,196 to 17,396 evaluations against 32,768 to 131,072 classical baseline samples.",
         "Cut payoff circuits from 4,218 to 534–568 CX gates (7.4× to 7.9×); an exact MPS tensor-network model scales to 50 countries in 506.5 ms.",
       ],
       tools=["Qiskit", "Qiskit Aer", "Amplitude Estimation", "Tensor Networks", "pytest"], links=[]),

  dict(id="neurotrade", cat="ai", title="NeuroTrade", kicker="Multi-agent crypto trading with risk controls",
       badge="Open source",
       line="Five agents coordinated by a local Llama 3, with a risk agent that says no.",
       points=[
         "A 5-agent loop (sentiment, technical, ML, risk, orchestrator) coordinated by a local Llama 3 model, paper trading through ccxt.",
         "PyTorch LSTM and XGBoost price models generate the ML agent's signals.",
         "The risk agent blocks trades past exposure and drawdown limits, sizing positions with capped Kelly and ATR-based stops.",
         "Backtested with vectorbt including fees; Next.js TypeScript dashboard on a FastAPI backend.",
       ],
       tools=["FastAPI", "Llama 3", "PyTorch LSTM", "XGBoost", "vectorbt", "Next.js"],
       links=[("GitHub", GH + "NeuroTrade")]),

  dict(id="reservoir", cat="data", title="Reservoir Computing Research", kicker="Basin reconstruction in nonlinear maps",
       badge="Under review · MDPI Mathematics",
       line="Next-Gen Reservoir Computing reconstructs all 5 Nordmark-map basins.",
       points=[
         "Co-authored paper: Next-Generation Reservoir Computing for Basin Reconstruction in Piecewise-Smooth Nonlinear Maps (Mathematics, MDPI, under review, Nov 2026).",
         "Applied Next-Generation Reservoir Computing to 2 dynamical systems to reconstruct basins of attraction from limited observations.",
         "Reconstructed all 5 coexisting Nordmark map attractor basins, outperforming a leaky Echo State Network.",
       ],
       tools=["Python", "Reservoir Computing", "Jupyter"],
       links=[("GitHub", GH + "Reservoir-Computing-Aided-Learning-of-Unseen-Attractors-")]),

  dict(id="vit", cat="ai", title="Vision Transformer from Scratch", kicker="With an INT8 edge variant",
       badge="Open source",
       line="ViT in PyTorch on CIFAR-10, plus a quantized variant for fast CPUs.",
       points=[
         "Implemented a Vision Transformer from scratch in PyTorch: patch embedding, multi-head self-attention, CLS token and positional embeddings.",
         "Tuned embedding size, depth and attention heads, comparing test accuracy against CPU inference time.",
         "Lighter edge variant with larger patches and fewer layers and heads, then dynamic INT8 quantization for a further CPU speedup.",
       ],
       tools=["PyTorch", "Vision Transformers", "CIFAR-10", "INT8 Quantization"],
       links=[("GitHub", GH + "vision_Transformers")]),

  dict(id="techsprint", cat="web", title="TechSprint & Movie Quiz", kicker="Real-time multiplayer quiz for Vyuham '26",
       badge="Live · 150+ players", live=True,
       line="Live event quiz: pass-scan check-in, phones, host console, projector.",
       points=[
         "Real-time multiplayer quiz for the Vyuham '26 tech fest at Digital University Kerala, load-tested for 150+ concurrent players.",
         "Participants are checked in by scanning their pass, answer on their phones; a coordinator runs the game from a host console and a projector shows questions and standings.",
         "Authoritative Socket.IO game server enforces the timer and scoring and never sends correct answers while a question is live.",
         "Admin API with roles, check-in and an encrypted question bank on Vercel and Supabase; the movie quiz shares the engine with its own rounds and look.",
       ],
       tools=["React", "Socket.IO", "Supabase", "Vercel", "Cloudflare Tunnel"],
       links=[("TechSprint", "https://techquiz-vyuham.vercel.app"), ("Movie Quiz", "https://moviequiz-plum.vercel.app"), ("GitHub", GH + "TECHSPRINT_VYUHAM-2026")]),

  dict(id="audiobook", cat="web", title="PMI-AudioBook", kicker="Audiobook streaming platform",
       badge="Live", live=True,
       line="MERN audiobook platform with chapter streaming and admin uploads.",
       points=[
         "Chapter-by-chapter audio streaming with an admin dashboard for covers, audio files and metadata.",
         "Authors and genres created automatically during book uploads.",
         "JWT and Google OAuth sign-in, role-based access control, Helmet CSP and bcrypt password hashing.",
       ],
       tools=["React", "Vite", "Node.js", "Express", "MongoDB", "Tailwind CSS"],
       links=[("Live site", "https://pmi-audio-book-ten.vercel.app"), ("GitHub", GH + "PMI-AudioBook")]),

  dict(id="innofest", cat="web", title="Innofest Portal", kicker="Event portal for Innofest 2025",
       badge="Open source",
       line="Next.js + Supabase portal: teams, uploads, rooms, nomination letters.",
       points=[
         "Email/password sign-in with verified email, profiles and roles, and team management.",
         "Public image uploads and private PPT/PDF uploads served through signed URLs.",
         "Admin dashboard: allocate rooms and generate nomination letters as PDF or DOCX, sent by email.",
         "Locked down with Postgres row-level security.",
       ],
       tools=["Next.js", "Supabase", "PostgreSQL", "React PDF"],
       links=[("GitHub", GH + "INNOFEST_PORTAL")]),

  dict(id="loan", cat="ai", title="Loan Default Risk", kicker="Explainable credit risk classification",
       badge="Open source",
       line="Recall-first default prediction with SHAP and a Streamlit review app.",
       points=[
         "Compares class-weighted Logistic Regression, Random Forest and LightGBM on LendingClub-style loan data.",
         "Picks the decision threshold that maximizes default recall while meeting a minimum precision floor.",
         "SHAP explainability reports and a Streamlit app for interactive risk review.",
       ],
       tools=["Scikit-learn", "LightGBM", "SHAP", "Streamlit"],
       links=[("GitHub", GH + "Loan_risk_classification")]),

  dict(id="spam", cat="ai", title="Email Spam Classification", kicker="Three models, one app",
       badge="Open source",
       line="Naive Bayes vs Linear SVM vs BiLSTM on Enron emails.",
       points=[
         "Trained and compared Multinomial Naive Bayes, Linear SVM and Bidirectional LSTM classifiers on the Enron email dataset.",
         "Evaluated with accuracy, F1 score and confusion matrices; all three served in a Streamlit app.",
       ],
       tools=["Scikit-learn", "TensorFlow", "NLTK", "Streamlit"],
       links=[("GitHub", GH + "Email-Spam-Detection")]),

  dict(id="malware", cat="ai", title="Android Malware Detection", kicker="Permission-based classification",
       badge="Team of 3",
       line="Classifying Android apps as benign or malicious from their permissions.",
       points=[
         "Detects malicious Android apps from the permissions they request, encoded as binary features.",
         "Exploratory analysis, cleaning, visualization and feature preparation for classification.",
       ],
       tools=["Python", "Pandas", "Scikit-learn", "Seaborn"],
       links=[("GitHub", GH + "Malware_detection")]),

  dict(id="thinkai", cat="ai", title="ThinkAi", kicker="A Socratic chatbot",
       badge="Built at Just Build, DUK",
       line="Asks you the right questions before it gives the answer.",
       points=[
         "A Flask chatbot that teaches through the Socratic method: 5 to 6 guiding questions, then a complete answer.",
         "Chat UI with typing indicator and a new-chat reset, with a bit of humour along the way.",
       ],
       tools=["Python", "Flask", "JavaScript"],
       links=[("GitHub", GH + "ThinkAi")]),
]


# ── The skills keyboard (16×3 = 48 keys: switch + 46 skills + arrow) ──
# (Simple Icons slug, name shown, words that mark a project's "tools" as using it).
# Ordered across 3 rows: AI/ML/GPU · Quantum/Data/Backend · Web/Cloud/Workflow.
# Icons: tools/stack_icons.json (Simple Icons, CC0).
STACK = [
    # Row 1 (after clear switch): AI, LLMs, ML & GPU (15 skills)
    ("python", "Python", ["Python"]),
    ("pytorch", "PyTorch", ["PyTorch"]),
    ("tensorflow", "TensorFlow", ["TensorFlow"]),
    ("nvidia", "CUDA", ["CUDA"]),
    ("scikitlearn", "scikit-learn", ["Scikit-learn"]),
    ("huggingface", "Hugging Face", ["Hugging Face"]),
    ("langgraph", "LangGraph", ["LangGraph"]),
    ("googlegemini", "Gemini", ["Gemini"]),
    ("meta", "Llama", ["Llama"]),
    ("mistralai", "Mistral", ["Mistral"]),
    ("onnx", "ONNX", ["ONNX"]),
    ("mlflow", "MLflow", ["MLflow"]),
    ("numpy", "NumPy", ["NumPy"]),
    ("pandas", "pandas", ["Pandas"]),
    ("jupyter", "Jupyter", ["Jupyter"]),
    # Row 2: Quantum, IoT, Data Pipelines & Backend (16 skills)
    ("qiskit", "Qiskit", ["Qiskit"]),
    ("espressif", "ESP32", ["ESP32"]),
    ("apachekafka", "Kafka", ["Kafka"]),
    ("apachespark", "Spark", ["Spark", "PySpark"]),
    ("apacheairflow", "Airflow", ["Airflow"]),
    ("rabbitmq", "RabbitMQ", ["RabbitMQ"]),
    ("postgresql", "PostgreSQL", ["PostgreSQL"]),
    ("mongodb", "MongoDB", ["MongoDB"]),
    ("redis", "Redis", ["Redis"]),
    ("qdrant", "Qdrant", ["Qdrant"]),
    ("sqlite", "SQLite", ["SQLite"]),
    ("fastapi", "FastAPI", ["FastAPI"]),
    ("flask", "Flask", ["Flask"]),
    ("nodedotjs", "Node.js", ["Node.js"]),
    ("express", "Express", ["Express"]),
    ("docker", "Docker", ["Docker"]),
    # Row 3 (before arrow key): Web, Frontend, Cloud & Workflow (15 skills)
    ("html5", "HTML5", ["HTML", "HTML5"]),
    ("css", "CSS3", ["CSS", "CSS3"]),
    ("javascript", "JavaScript", ["JavaScript"]),
    ("typescript", "TypeScript", ["TypeScript"]),
    ("react", "React", ["React"]),
    ("nextdotjs", "Next.js", ["Next.js"]),
    ("tailwindcss", "Tailwind CSS", ["Tailwind CSS"]),
    ("supabase", "Supabase", ["Supabase"]),
    ("streamlit", "Streamlit", ["Streamlit"]),
    ("vercel", "Vercel", ["Vercel"]),
    ("linux", "Linux", ["Linux", "Ubuntu"]),
    ("nginx", "Nginx", ["Nginx"]),
    ("git", "Git", ["Git"]),
    ("githubactions", "GitHub Actions", ["GitHub Actions"]),
    ("cloudflare", "Cloudflare", ["Cloudflare"]),
]

# Fallback tooltip subtitle & vault category when a core skill isn't tagged directly on a project card.
SKILL_META = {
    "nvidia": ("GPU computing", "ai"),
    "onnx": ("Model serving", "ai"),
    "mlflow": ("MLOps tracking", "ai"),
    "html5": ("Core web", "web"),
    "css": ("Core web", "web"),
    "typescript": ("Core web", "web"),
    "linux": ("Production OS", "web"),
    "nginx": ("Reverse proxy", "web"),
    "git": ("Version control", "all"),
    "githubactions": ("CI / CD", "all"),
}
