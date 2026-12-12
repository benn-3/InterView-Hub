// Canonical Shared Curriculum Catalog (22 Subjects, 114 Study Guides, 5 Coding, 5 SQL, Career Roles)
// Single shared metadata source consumed by both server/ readiness services and client/.

export const CANONICAL_SUBJECTS = [
  {
    "id": "oop",
    "slug": "oop",
    "title": "Object-Oriented Programming (OOP)",
    "shortTitle": "OOP",
    "category": "Core Computer Science",
    "icon": "Boxes",
    "color": "#6366f1",
    "description": "Encapsulation, Inheritance, Polymorphism, Abstraction, SOLID principles, and design patterns in Java & C++."
  },
  {
    "id": "dsa",
    "slug": "dsa",
    "title": "Data Structures & Algorithms",
    "shortTitle": "DSA",
    "category": "Core Computer Science",
    "icon": "Binary",
    "color": "#10b981",
    "description": "Arrays, Strings, Linked Lists, Trees, Graphs, Dynamic Programming, Big-O analysis and problem-solving patterns."
  },
  {
    "id": "dbms",
    "slug": "dbms",
    "title": "Database Management Systems (DBMS)",
    "shortTitle": "DBMS",
    "category": "Core Computer Science",
    "icon": "Database",
    "color": "#06b6d4",
    "description": "Relational model, ACID properties, Transactions, Concurrency Control, Normalization (1NF-BCNF), and Indexing."
  },
  {
    "id": "sql",
    "slug": "sql",
    "title": "SQL & Relational Databases",
    "shortTitle": "SQL",
    "category": "Databases & Querying",
    "icon": "Table",
    "color": "#3b82f6",
    "description": "Complex Joins, Aggregations, Window Functions, CTEs, Subqueries, Query Optimization and Schema Design."
  },
  {
    "id": "os",
    "slug": "os",
    "title": "Operating Systems",
    "shortTitle": "OS",
    "category": "Core Computer Science",
    "icon": "Cpu",
    "color": "#f59e0b",
    "description": "Process management, Threads, CPU Scheduling, Deadlocks, Virtual Memory, Paging, and File Systems."
  },
  {
    "id": "networks",
    "slug": "networks",
    "title": "Computer Networks",
    "shortTitle": "Networks",
    "category": "Core Computer Science",
    "icon": "Network",
    "color": "#8b5cf6",
    "description": "OSI 7 Layers, TCP/IP, HTTP/HTTPS, DNS, WebSockets, TLS Handshake, Routing, and Network Security."
  },
  {
    "id": "webdev",
    "slug": "webdev",
    "title": "Web Development & APIs",
    "shortTitle": "Web Dev",
    "category": "Software Engineering",
    "icon": "Globe",
    "color": "#14b8a6",
    "description": "REST APIs, GraphQL, Frontend architecture, Event Loop, DOM rendering, CORS, Web Security, and Authentication."
  },
  {
    "id": "linux",
    "slug": "linux",
    "title": "Linux & Shell Scripting",
    "shortTitle": "Linux",
    "category": "Systems & Tools",
    "icon": "Terminal",
    "color": "#eab308",
    "description": "Linux architecture, File permissions (chmod/chown), Process signals, Bash scripting, pipes, and system diagnostics."
  },
  {
    "id": "aws",
    "slug": "aws",
    "title": "AWS & Cloud Computing",
    "shortTitle": "AWS",
    "category": "Cloud & Infrastructure",
    "icon": "Cloud",
    "color": "#f97316",
    "description": "EC2, S3, IAM, VPC, Lambda, RDS, DynamoDB, CloudFront, Route53, and Well-Architected Framework."
  },
  {
    "id": "devops",
    "slug": "devops",
    "title": "DevOps & CI/CD Pipelines",
    "shortTitle": "DevOps",
    "category": "DevOps & Cloud",
    "icon": "Workflow",
    "color": "#ec4899",
    "description": "Continuous Integration, Continuous Delivery, GitHub Actions, Jenkins, GitOps, and release strategies."
  },
  {
    "id": "docker",
    "slug": "docker",
    "title": "Docker & Containerization",
    "shortTitle": "Docker",
    "category": "DevOps & Cloud",
    "icon": "Layers",
    "color": "#0284c7",
    "description": "Dockerfile instructions, Multi-stage builds, Container lifecycle, Networking, Volumes, and Docker Compose."
  },
  {
    "id": "kubernetes",
    "slug": "kubernetes",
    "title": "Kubernetes & Orchestration",
    "shortTitle": "Kubernetes",
    "category": "DevOps & Cloud",
    "icon": "Anchor",
    "color": "#3b82f6",
    "description": "Pods, Deployments, Services, Ingress, ConfigMaps, Secrets, HPA, Architecture, and production troubleshooting."
  },
  {
    "id": "terraform",
    "slug": "terraform",
    "title": "Terraform & Infrastructure as Code",
    "shortTitle": "Terraform",
    "category": "DevOps & Cloud",
    "icon": "Code2",
    "color": "#7c3aed",
    "description": "HCL syntax, Providers, State management, Remote backends, Modules, Variables, and Terraform workflow."
  },
  {
    "id": "devsecops",
    "slug": "devsecops",
    "title": "DevSecOps & Observability",
    "shortTitle": "DevSecOps",
    "category": "DevOps & Cloud",
    "icon": "ShieldCheck",
    "color": "#ef4444",
    "description": "Vulnerability scanning (SAST/DAST), Secrets management, Prometheus, Grafana, ELK stack, Tracing, and SRE metrics."
  },
  {
    "id": "system-design",
    "slug": "system-design",
    "title": "System Design & Distributed Systems",
    "shortTitle": "System Design",
    "category": "Software Engineering",
    "icon": "Server",
    "color": "#059669",
    "description": "Scalability, Load balancing, Caching (Redis), CAP theorem, Sharding, Message Queues (Kafka/RabbitMQ), and Microservices."
  },
  {
    "id": "ai",
    "slug": "ai",
    "title": "Artificial Intelligence (AI)",
    "shortTitle": "AI",
    "category": "AI & Data Science",
    "icon": "Cpu",
    "color": "#8b5cf6",
    "description": "Intelligent agents, A* search, Minimax, Constraint Satisfaction (CSP), Knowledge Representation, PDDL Planning, and AI ethics."
  },
  {
    "id": "ml",
    "slug": "ml",
    "title": "Machine Learning (ML)",
    "shortTitle": "Machine Learning",
    "category": "AI & Data Science",
    "icon": "Layers",
    "color": "#3b82f6",
    "description": "Supervised & unsupervised learning, Random Forests, XGBoost, SVMs, PCA, regularization, bias-variance tradeoff, and evaluation metrics."
  },
  {
    "id": "data-science",
    "slug": "data-science",
    "title": "Data Science & Analytics",
    "shortTitle": "Data Science",
    "category": "AI & Data Science",
    "icon": "Table",
    "color": "#10b981",
    "description": "Exploratory Data Analysis, statistics, hypothesis testing, A/B testing, causal inference, Pandas, SQL analytics, and business KPIs."
  },
  {
    "id": "data-engineering",
    "slug": "data-engineering",
    "title": "Data Engineering & Big Data",
    "shortTitle": "Data Engineering",
    "category": "AI & Data Science",
    "icon": "Database",
    "color": "#06b6d4",
    "description": "ETL vs ELT, Apache Spark, Kafka streaming, dimensional modeling, Delta Lakehouse, Snowflake/BigQuery, and pipeline idempotency."
  },
  {
    "id": "deep-learning",
    "slug": "deep-learning",
    "title": "Deep Learning & Neural Networks",
    "shortTitle": "Deep Learning",
    "category": "AI & Data Science",
    "icon": "Binary",
    "color": "#ec4899",
    "description": "Backpropagation, PyTorch, CNNs, LSTMs, Transformers, Attention mechanisms, weight initialization, and distributed GPU training."
  },
  {
    "id": "llms-genai",
    "slug": "llms-genai",
    "title": "LLMs & Generative AI",
    "shortTitle": "LLMs & GenAI",
    "category": "AI & Data Science",
    "icon": "Boxes",
    "color": "#f59e0b",
    "description": "Transformer decoders, LoRA/QLoRA fine-tuning, RAG, hybrid search, vector databases, MCP protocol, LLM agents, and guardrails."
  },
  {
    "id": "mlops",
    "slug": "mlops",
    "title": "MLOps & AI Engineering",
    "shortTitle": "MLOps",
    "category": "AI & Data Science",
    "icon": "Workflow",
    "color": "#14b8a6",
    "description": "ML lifecycle, MLflow registries, DVC versioning, Feast feature stores, Triton inference serving, data/concept drift, and LLMOps."
  }
];

export const SUBJECT_ALIASES_MAP = {
  "oop": [
    "oop",
    "programming",
    "java",
    "object-oriented-programming",
    "object-oriented-programming-oop"
  ],
  "dsa": [
    "dsa",
    "data-structures",
    "algorithms",
    "data-structures-and-algorithms",
    "data-structures-algorithms"
  ],
  "dbms": [
    "dbms",
    "database-management-systems",
    "database-management-systems-dbms"
  ],
  "sql": [
    "sql",
    "relational-databases",
    "sql-relational-databases"
  ],
  "os": [
    "os",
    "operating-systems"
  ],
  "networks": [
    "networks",
    "networking",
    "computer-networks"
  ],
  "webdev": [
    "webdev",
    "web-dev",
    "web-development",
    "web-development-apis"
  ],
  "linux": [
    "linux",
    "shell-scripting",
    "linux-shell-scripting"
  ],
  "aws": [
    "aws",
    "cloud-computing",
    "aws-cloud-computing"
  ],
  "devops": [
    "devops",
    "ci-cd",
    "devops-cicd-pipelines"
  ],
  "docker": [
    "docker",
    "containerization",
    "docker-containerization"
  ],
  "kubernetes": [
    "kubernetes",
    "k8s",
    "kubernetes-orchestration"
  ],
  "terraform": [
    "terraform",
    "iac",
    "terraform-infrastructure-as-code"
  ],
  "devsecops": [
    "devsecops",
    "observability",
    "devsecops-observability"
  ],
  "system-design": [
    "system-design",
    "distributed-systems",
    "system-design-distributed-systems"
  ],
  "ai": [
    "ai",
    "artificial-intelligence",
    "artificial-intelligence-ai"
  ],
  "ml": [
    "ml",
    "machine-learning",
    "machine-learning-ml"
  ],
  "data-science": [
    "data-science"
  ],
  "data-engineering": [
    "data-engineering"
  ],
  "deep-learning": [
    "deep-learning"
  ],
  "llms-genai": [
    "llms-genai",
    "llms-and-generative-ai",
    "generative-ai",
    "llms"
  ],
  "mlops": [
    "mlops",
    "mlops-and-ai-engineering"
  ]
};

export function toCatalogSlug(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function normalizeSubjectSlug(input) {
  if (!input) return null;
  const clean = toCatalogSlug(input);
  for (const [slug, aliases] of Object.entries(SUBJECT_ALIASES_MAP)) {
    if (slug === clean || aliases.includes(clean)) return slug;
  }
  return clean;
}

export const CANONICAL_TOPICS = [
  {
    "id": "ai_adversarial-search-minimax-and-mcts",
    "subjectId": "ai",
    "title": "Adversarial Search, Minimax, Alpha-Beta Pruning, and Monte Carlo Tree Search",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 15,
    "tags": [
      "ai",
      "adversarial-search",
      "minimax",
      "alpha-beta-pruning",
      "mcts"
    ]
  },
  {
    "id": "ai_constraint-satisfaction-problems-and-backtracking",
    "subjectId": "ai",
    "title": "Constraint Satisfaction Problems (CSPs), Arc Consistency, and Backtracking",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 14,
    "tags": [
      "ai",
      "csp",
      "backtracking",
      "arc-consistency",
      "heuristics"
    ]
  },
  {
    "id": "ai_intelligent-agents-and-search",
    "subjectId": "ai",
    "title": "Intelligent Agents, State-Space Search, and Heuristic Algorithms",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "ai",
      "intelligent-agents",
      "search-algorithms",
      "a-star",
      "minimax",
      "heuristic-search"
    ]
  },
  {
    "id": "ai_knowledge-representation-and-planning",
    "subjectId": "ai",
    "title": "Knowledge Representation, Expert Systems, and Constraint Satisfaction",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "ai",
      "knowledge-representation",
      "first-order-logic",
      "expert-systems",
      "csp",
      "automated-planning"
    ]
  },
  {
    "id": "ai_probabilistic-reasoning-and-bayesian-networks",
    "subjectId": "ai",
    "title": "Probabilistic Reasoning, Bayesian Networks, and Markov Decision Processes",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 16,
    "tags": [
      "ai",
      "bayesian-networks",
      "probability",
      "mdp",
      "markov-chains"
    ]
  },
  {
    "id": "aws_compute-ec2-lambda",
    "subjectId": "aws",
    "title": "AWS Compute Services — EC2, ECS, and Serverless Lambda",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "aws",
      "ec2",
      "lambda",
      "serverless",
      "ecs",
      "compute"
    ]
  },
  {
    "id": "aws_core-services",
    "subjectId": "aws",
    "title": "AWS Core Cloud Architecture",
    "difficulty": "easy",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "aws",
      "cloud",
      "ec2",
      "s3",
      "vpc",
      "lambda"
    ]
  },
  {
    "id": "aws_iam-and-security",
    "subjectId": "aws",
    "title": "AWS Identity and Access Management (IAM) & Security",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "aws",
      "iam",
      "security",
      "roles",
      "policies",
      "principle-of-least-privilege"
    ]
  },
  {
    "id": "aws_networking-vpc",
    "subjectId": "aws",
    "title": "AWS Virtual Private Cloud (VPC) & Networking",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "aws",
      "vpc",
      "subnets",
      "nat-gateway",
      "security-groups",
      "nacl"
    ]
  },
  {
    "id": "aws_storage-s3-ebs",
    "subjectId": "aws",
    "title": "AWS Storage Architectures — S3, EBS, and EFS",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "aws",
      "s3",
      "ebs",
      "efs",
      "storage",
      "cloud"
    ]
  },
  {
    "id": "data-engineering_data-modeling-star-schema-and-scd",
    "subjectId": "data-engineering",
    "title": "Data Modeling, Star Schema, Snowflake Schema, and Slowly Changing Dimensions",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 14,
    "tags": [
      "data-engineering",
      "data-modeling",
      "star-schema",
      "scd",
      "dimensional-modeling"
    ]
  },
  {
    "id": "data-engineering_distributed-storage-parquet-and-partitioning",
    "subjectId": "data-engineering",
    "title": "Distributed Storage Internals, Parquet, Partitioning, and Compaction",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 15,
    "tags": [
      "data-engineering",
      "parquet",
      "partitioning",
      "columnar-storage",
      "compaction"
    ]
  },
  {
    "id": "data-engineering_etl-batch-and-streaming",
    "subjectId": "data-engineering",
    "title": "Data Engineering: ETL vs. ELT, Apache Spark, and Kafka Streaming",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "data-engineering",
      "etl",
      "elt",
      "apache-spark",
      "pyspark",
      "apache-kafka",
      "distributed-computing"
    ]
  },
  {
    "id": "data-engineering_warehousing-lakehouses-and-governance",
    "subjectId": "data-engineering",
    "title": "Data Warehousing, Delta Lakehouses, Data Modeling, and Governance",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 4,
    "tags": [
      "data-engineering",
      "data-warehousing",
      "dimensional-modeling",
      "star-schema",
      "snowflake",
      "bigquery",
      "databricks",
      "delta-lake",
      "data-governance"
    ]
  },
  {
    "id": "data-engineering_workflow-orchestration-and-data-quality",
    "subjectId": "data-engineering",
    "title": "Workflow Orchestration (Airflow), Idempotency, and Data Quality Contracts",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 14,
    "tags": [
      "data-engineering",
      "airflow",
      "orchestration",
      "idempotency",
      "data-quality"
    ]
  },
  {
    "id": "data-science_advanced-ab-testing-and-causal-inference",
    "subjectId": "data-science",
    "title": "Advanced A/B Testing, Variance Reduction (CUPED), and Causal Inference",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 16,
    "tags": [
      "data-science",
      "ab-testing",
      "causal-inference",
      "cuped",
      "experimentation"
    ]
  },
  {
    "id": "data-science_eda-and-statistics",
    "subjectId": "data-science",
    "title": "Exploratory Data Analysis (EDA), Inferential Statistics, and A/B Testing",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "data-science",
      "statistics",
      "hypothesis-testing",
      "eda",
      "ab-testing",
      "p-value"
    ]
  },
  {
    "id": "data-science_hypothesis-testing-and-experimentation",
    "subjectId": "data-science",
    "title": "Data Science: Hypothesis Testing, A/B Testing, and Business Metrics",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "data-science",
      "statistics",
      "hypothesis-testing",
      "ab-testing",
      "p-value",
      "p-hacking",
      "sample-size",
      "metrics"
    ]
  },
  {
    "id": "data-science_probability-distributions-and-statistical-inference",
    "subjectId": "data-science",
    "title": "Probability Distributions, Central Limit Theorem, and Statistical Inference",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 14,
    "tags": [
      "data-science",
      "probability",
      "distributions",
      "central-limit-theorem",
      "mle"
    ]
  },
  {
    "id": "data-science_time-series-forecasting-and-metrics",
    "subjectId": "data-science",
    "title": "Time-Series Forecasting, Stationarity, and Product KPI Design",
    "difficulty": "medium",
    "importance": "medium",
    "estimatedMinutes": 14,
    "tags": [
      "data-science",
      "time-series",
      "arima",
      "forecasting",
      "kpi-metrics"
    ]
  },
  {
    "id": "dbms_distributed-databases",
    "subjectId": "dbms",
    "title": "Distributed Databases and Sharding",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "dbms",
      "distributed",
      "cap-theorem",
      "sharding"
    ]
  },
  {
    "id": "dbms_indexing-and-storage",
    "subjectId": "dbms",
    "title": "Database Indexing and Storage Engines",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "dbms",
      "indexing",
      "b-plus-tree",
      "buffer-pool"
    ]
  },
  {
    "id": "dbms_normalization",
    "subjectId": "dbms",
    "title": "Database Normalization",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "dbms",
      "normalization",
      "1nf",
      "2nf",
      "3nf",
      "bcnf"
    ]
  },
  {
    "id": "dbms_query-optimization-and-locks",
    "subjectId": "dbms",
    "title": "Query Optimization and Lock Management",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "dbms",
      "query-planner",
      "locking",
      "deadlocks"
    ]
  },
  {
    "id": "dbms_transactions-and-concurrency",
    "subjectId": "dbms",
    "title": "Transactions and Concurrency Control",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "dbms",
      "acid",
      "mvcc",
      "isolation-levels",
      "concurrency"
    ]
  },
  {
    "id": "deep-learning_cnns-rnns-and-transformers",
    "subjectId": "deep-learning",
    "title": "CNNs, Recurrent Models (LSTMs/GRUs), and the Transformer Attention Mechanism",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "deep-learning",
      "cnn",
      "rnn",
      "lstm",
      "gru",
      "attention",
      "transformers",
      "computer-vision"
    ]
  },
  {
    "id": "deep-learning_distributed-training-and-mixed-precision",
    "subjectId": "deep-learning",
    "title": "Distributed Training, Mixed Precision (BF16/FP16), DDP, and FSDP/ZeRO",
    "difficulty": "hard",
    "importance": "medium",
    "estimatedMinutes": 15,
    "tags": [
      "deep-learning",
      "distributed-training",
      "mixed-precision",
      "ddp",
      "fsdp"
    ]
  },
  {
    "id": "deep-learning_neural-networks-and-backpropagation",
    "subjectId": "deep-learning",
    "title": "Neural Networks, Activation Functions, Loss Functions, and Backpropagation",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "deep-learning",
      "neural-networks",
      "perceptron",
      "backpropagation",
      "gradient-descent",
      "activation-functions",
      "optimizers",
      "pytorch"
    ]
  },
  {
    "id": "deep-learning_optimization-regularization-and-normalization",
    "subjectId": "deep-learning",
    "title": "Optimization, Normalization (BatchNorm, LayerNorm, RMSNorm), and Regularization",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 15,
    "tags": [
      "deep-learning",
      "optimizers",
      "adamw",
      "batchnorm",
      "layernorm"
    ]
  },
  {
    "id": "deep-learning_self-attention-and-transformer-internals",
    "subjectId": "deep-learning",
    "title": "Self-Attention, Transformer Internals, RoPE, KV Caching, and FlashAttention",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 16,
    "tags": [
      "deep-learning",
      "transformers",
      "self-attention",
      "kv-cache",
      "flash-attention"
    ]
  },
  {
    "id": "devops_cicd-pipelines",
    "subjectId": "devops",
    "title": "CI/CD Pipelines and Automated Delivery",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "devops",
      "cicd",
      "github-actions",
      "automation",
      "testing",
      "delivery"
    ]
  },
  {
    "id": "devops_deployment-strategies",
    "subjectId": "devops",
    "title": "Deployment Strategies — Rolling, Blue-Green, and Canary",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "devops",
      "deployments",
      "blue-green",
      "canary",
      "zero-downtime"
    ]
  },
  {
    "id": "devops_docker-essentials",
    "subjectId": "devops",
    "title": "Docker & Container Fundamentals",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "devops",
      "docker",
      "containers",
      "microservices"
    ]
  },
  {
    "id": "devops_gitops-argocd",
    "subjectId": "devops",
    "title": "GitOps Principles and ArgoCD",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "devops",
      "gitops",
      "argocd",
      "kubernetes",
      "declarative"
    ]
  },
  {
    "id": "devops_sre-dora-metrics",
    "subjectId": "devops",
    "title": "SRE Fundamentals and DORA Metrics",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "devops",
      "sre",
      "dora-metrics",
      "sli-slo-sla",
      "reliability"
    ]
  },
  {
    "id": "devsecops_distributed-tracing",
    "subjectId": "devsecops",
    "title": "Distributed Tracing and OpenTelemetry",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "devsecops",
      "tracing",
      "opentelemetry",
      "jaeger",
      "apm",
      "context-propagation"
    ]
  },
  {
    "id": "devsecops_logging-and-elk",
    "subjectId": "devsecops",
    "title": "Centralized Logging and the ELK / EFK Stack",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "devsecops",
      "logging",
      "elk",
      "elasticsearch",
      "fluentd",
      "logstash",
      "kibana"
    ]
  },
  {
    "id": "devsecops_prometheus-and-metrics",
    "subjectId": "devsecops",
    "title": "Infrastructure Monitoring with Prometheus and Grafana",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "devsecops",
      "prometheus",
      "grafana",
      "promql",
      "metrics",
      "monitoring"
    ]
  },
  {
    "id": "devsecops_sast-dast-sca",
    "subjectId": "devsecops",
    "title": "Application Security Testing — SAST, DAST, and SCA",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "devsecops",
      "sast",
      "dast",
      "sca",
      "security",
      "shift-left"
    ]
  },
  {
    "id": "devsecops_secrets-management",
    "subjectId": "devsecops",
    "title": "Enterprise Secrets Management and HashiCorp Vault",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "devsecops",
      "secrets",
      "vault",
      "encryption",
      "rotation",
      "zero-trust"
    ]
  },
  {
    "id": "docker_container-security",
    "subjectId": "docker",
    "title": "Container Security, Hardening, and Best Practices",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "docker",
      "security",
      "hardening",
      "non-root",
      "seccomp",
      "capabilities"
    ]
  },
  {
    "id": "docker_docker-architecture",
    "subjectId": "docker",
    "title": "Docker Architecture and Container Internals",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "docker",
      "containers",
      "namespaces",
      "cgroups",
      "containerd",
      "runc"
    ]
  },
  {
    "id": "docker_dockerfile-best-practices",
    "subjectId": "docker",
    "title": "Production Dockerfile Optimization and Multi-Stage Builds",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "docker",
      "dockerfile",
      "multi-stage",
      "optimization",
      "alpine",
      "distroless"
    ]
  },
  {
    "id": "docker_networking-and-compose",
    "subjectId": "docker",
    "title": "Docker Networking and Multi-Container Compose",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "docker",
      "docker-compose",
      "networking",
      "bridge",
      "dns"
    ]
  },
  {
    "id": "docker_volumes-and-storage",
    "subjectId": "docker",
    "title": "Docker Volumes, Bind Mounts, and Data Persistence",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "docker",
      "volumes",
      "storage",
      "bind-mounts",
      "persistence"
    ]
  },
  {
    "id": "dsa_arrays-and-memory",
    "subjectId": "dsa",
    "title": "Arrays and Memory Architecture",
    "difficulty": "easy",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "dsa",
      "arrays",
      "memory",
      "two-pointer",
      "sliding-window"
    ]
  },
  {
    "id": "dsa_dynamic-programming",
    "subjectId": "dsa",
    "title": "Dynamic Programming Patterns",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "dsa",
      "dynamic-programming",
      "memoization",
      "tabulation"
    ]
  },
  {
    "id": "dsa_hash-tables",
    "subjectId": "dsa",
    "title": "Hash Tables and Collision Resolution",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "dsa",
      "hashing",
      "hash-map",
      "collisions"
    ]
  },
  {
    "id": "dsa_sorting-and-searching",
    "subjectId": "dsa",
    "title": "Sorting and Searching Algorithms",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "dsa",
      "sorting",
      "binary-search",
      "quicksort",
      "mergesort"
    ]
  },
  {
    "id": "dsa_trees-and-graphs",
    "subjectId": "dsa",
    "title": "Trees and Graph Algorithms",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "dsa",
      "bst",
      "graphs",
      "bfs",
      "dfs"
    ]
  },
  {
    "id": "kubernetes_architecture-and-control-plane",
    "subjectId": "kubernetes",
    "title": "Kubernetes Architecture and Control Plane Internals",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "kubernetes",
      "k8s",
      "control-plane",
      "etcd",
      "apiserver",
      "scheduler"
    ]
  },
  {
    "id": "kubernetes_config-and-storage",
    "subjectId": "kubernetes",
    "title": "Kubernetes Storage and Configuration — PV, PVC, and Secrets",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "kubernetes",
      "storage",
      "pv",
      "pvc",
      "configmap",
      "secrets",
      "storageclass"
    ]
  },
  {
    "id": "kubernetes_ingress-and-networking",
    "subjectId": "kubernetes",
    "title": "Kubernetes Ingress, Network Policies, and CNI",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "kubernetes",
      "ingress",
      "cni",
      "network-policy",
      "calico",
      "cilium"
    ]
  },
  {
    "id": "kubernetes_pods-deployments-services",
    "subjectId": "kubernetes",
    "title": "Pods, Deployments, and Services in Kubernetes",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "kubernetes",
      "pods",
      "deployments",
      "services",
      "clusterip",
      "nodeport"
    ]
  },
  {
    "id": "kubernetes_troubleshooting-and-scaling",
    "subjectId": "kubernetes",
    "title": "Kubernetes Troubleshooting and Autoscaling (HPA & VPA)",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "kubernetes",
      "troubleshooting",
      "hpa",
      "vpa",
      "autoscaling",
      "crashloopbackoff"
    ]
  },
  {
    "id": "linux_commands",
    "subjectId": "linux",
    "title": "Linux Administration & Commands",
    "difficulty": "easy",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "linux",
      "terminal",
      "bash",
      "cli",
      "sysadmin"
    ]
  },
  {
    "id": "linux_networking-and-troubleshooting",
    "subjectId": "linux",
    "title": "Linux Networking and Production Troubleshooting",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "linux",
      "networking",
      "troubleshooting",
      "netstat",
      "curl",
      "ss",
      "tcpdump"
    ]
  },
  {
    "id": "linux_permissions-and-file-management",
    "subjectId": "linux",
    "title": "Linux Permissions, Ownership, and File Hierarchy",
    "difficulty": "easy",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "linux",
      "permissions",
      "chmod",
      "chown",
      "suid"
    ]
  },
  {
    "id": "linux_process-and-system-monitoring",
    "subjectId": "linux",
    "title": "Process Management, Signals, and System Monitoring",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "linux",
      "processes",
      "signals",
      "top",
      "load-average",
      "oom-killer"
    ]
  },
  {
    "id": "linux_shell-scripting-and-automation",
    "subjectId": "linux",
    "title": "Shell Scripting and Automation",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "linux",
      "bash",
      "scripting",
      "automation",
      "cron"
    ]
  },
  {
    "id": "llms-and-generative-ai_llm-alignment-rlhf-dpo-and-peft",
    "subjectId": "llms-and-generative-ai",
    "title": "LLM Alignment (RLHF, DPO) and Parameter-Efficient Fine-Tuning (LoRA & QLoRA)",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 16,
    "tags": [
      "llms",
      "rlhf",
      "dpo",
      "lora",
      "qlora"
    ]
  },
  {
    "id": "llms-and-generative-ai_llm-architectures-and-finetuning",
    "subjectId": "llms-and-generative-ai",
    "title": "LLM Architectures, Pretraining, Instruction Tuning, LoRA, and Quantization",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "llms",
      "generative-ai",
      "transformers",
      "lora",
      "qlora",
      "instruction-tuning",
      "quantization",
      "huggingface"
    ]
  },
  {
    "id": "llms-and-generative-ai_llm-evaluation-benchmarks-and-hallucinations",
    "subjectId": "llms-and-generative-ai",
    "title": "LLM Evaluation, RAGAS Metrics, LLM-as-a-Judge, and Hallucination Control",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 14,
    "tags": [
      "llms",
      "evaluation",
      "ragas",
      "llm-as-a-judge",
      "hallucinations"
    ]
  },
  {
    "id": "llms-and-generative-ai_prompt-engineering-and-structured-outputs",
    "subjectId": "llms-and-generative-ai",
    "title": "Prompt Engineering, Structured Outputs, and Prompt Injection Defenses",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 14,
    "tags": [
      "llms",
      "prompt-engineering",
      "structured-outputs",
      "guardrails",
      "prompt-injection"
    ]
  },
  {
    "id": "llms-and-generative-ai_rag-vector-databases-and-agents",
    "subjectId": "llms-and-generative-ai",
    "title": "Retrieval-Augmented Generation (RAG), Vector Databases, and LLM Agents",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "llms",
      "rag",
      "vector-databases",
      "embeddings",
      "hybrid-search",
      "agents",
      "mcp",
      "langchain",
      "llamaindex"
    ]
  },
  {
    "id": "ml_dimensionality-reduction-and-feature-engineering",
    "subjectId": "ml",
    "title": "Dimensionality Reduction (PCA, t-SNE, UMAP) and Feature Engineering",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 15,
    "tags": [
      "ml",
      "pca",
      "dimensionality-reduction",
      "feature-engineering",
      "svd"
    ]
  },
  {
    "id": "ml_model-evaluation-bias-variance-and-cross-validation",
    "subjectId": "ml",
    "title": "Model Evaluation, Bias-Variance Tradeoff, and Cross-Validation",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 15,
    "tags": [
      "ml",
      "bias-variance",
      "cross-validation",
      "roc-auc",
      "evaluation-metrics"
    ]
  },
  {
    "id": "ml_supervised-learning-and-regression",
    "subjectId": "ml",
    "title": "Supervised Learning, Linear Regression, and Regularization (L1 & L2)",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "ml",
      "machine-learning",
      "linear-regression",
      "logistic-regression",
      "regularization",
      "gradient-descent"
    ]
  },
  {
    "id": "ml_support-vector-machines-and-kernel-methods",
    "subjectId": "ml",
    "title": "Support Vector Machines (SVM), Margin Maximization, and the Kernel Trick",
    "difficulty": "hard",
    "importance": "medium",
    "estimatedMinutes": 14,
    "tags": [
      "ml",
      "svm",
      "kernel-trick",
      "hinge-loss",
      "optimization"
    ]
  },
  {
    "id": "ml_trees-ensembles-and-clustering",
    "subjectId": "ml",
    "title": "Decision Trees, Ensemble Methods (Random Forest, XGBoost), and Clustering",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "ml",
      "decision-trees",
      "random-forest",
      "xgboost",
      "gradient-boosting",
      "k-means",
      "pca"
    ]
  },
  {
    "id": "mlops-and-ai-engineering_ci-cd-for-ml-and-deployment-strategies",
    "subjectId": "mlops-and-ai-engineering",
    "title": "CI/CD/CT for Machine Learning and Safe Deployment Strategies",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 14,
    "tags": [
      "mlops",
      "cicd",
      "canary-deployment",
      "shadow-deployment",
      "continuous-training"
    ]
  },
  {
    "id": "mlops-and-ai-engineering_experiment-tracking-and-pipelines",
    "subjectId": "mlops-and-ai-engineering",
    "title": "MLOps: Experiment Tracking, Data Versioning, and Automated ML CI/CD Pipelines",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "mlops",
      "ai-engineering",
      "mlflow",
      "dvc",
      "model-registry",
      "cicd",
      "feature-store",
      "kubeflow"
    ]
  },
  {
    "id": "mlops-and-ai-engineering_feature-stores-and-data-versioning",
    "subjectId": "mlops-and-ai-engineering",
    "title": "Feature Stores, Training-Serving Skew, and Data Versioning (DVC & LakeFS)",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 15,
    "tags": [
      "mlops",
      "feature-store",
      "training-serving-skew",
      "point-in-time-join",
      "dvc"
    ]
  },
  {
    "id": "mlops-and-ai-engineering_model-optimization-quantization-and-edge-deployment",
    "subjectId": "mlops-and-ai-engineering",
    "title": "Model Optimization, Quantization (INT8/INT4), Distillation, and Edge Serving",
    "difficulty": "hard",
    "importance": "medium",
    "estimatedMinutes": 15,
    "tags": [
      "mlops",
      "quantization",
      "distillation",
      "onnx",
      "tensorrt"
    ]
  },
  {
    "id": "mlops-and-ai-engineering_model-serving-and-monitoring",
    "subjectId": "mlops-and-ai-engineering",
    "title": "Model Serving, Drift Detection, and LLMOps Monitoring",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "mlops",
      "model-serving",
      "triton",
      "vllm",
      "data-drift",
      "concept-drift",
      "evidently-ai",
      "llmops"
    ]
  },
  {
    "id": "networks_http-and-tls",
    "subjectId": "networks",
    "title": "HTTP Evolution, TLS 1.3, and DNS",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "networks",
      "http",
      "tls",
      "dns",
      "https"
    ]
  },
  {
    "id": "networks_network-security",
    "subjectId": "networks",
    "title": "Network Security, Firewalls, and DDoS Mitigation",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "networks",
      "security",
      "firewalls",
      "ddos",
      "vpn"
    ]
  },
  {
    "id": "networks_routing-and-switching",
    "subjectId": "networks",
    "title": "IP Routing, Subnetting, and Switching",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "networks",
      "routing",
      "cidr",
      "subnetting",
      "nat"
    ]
  },
  {
    "id": "networks_tcp-ip-and-osi",
    "subjectId": "networks",
    "title": "TCP/IP Model and OSI 7-Layer Architecture",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "networks",
      "osi-model",
      "tcp",
      "udp",
      "transport-layer"
    ]
  },
  {
    "id": "networks_websockets-and-realtime",
    "subjectId": "networks",
    "title": "WebSockets and Real-Time Communication",
    "difficulty": "easy",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "networks",
      "websockets",
      "sse",
      "real-time"
    ]
  },
  {
    "id": "os_concurrency-and-deadlocks",
    "subjectId": "os",
    "title": "Concurrency, Synchronization, and Deadlocks",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "os",
      "concurrency",
      "mutex",
      "semaphore",
      "deadlocks"
    ]
  },
  {
    "id": "os_cpu-scheduling",
    "subjectId": "os",
    "title": "CPU Scheduling Algorithms",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "os",
      "scheduling",
      "round-robin",
      "sjf",
      "mlfq"
    ]
  },
  {
    "id": "os_file-systems-and-io",
    "subjectId": "os",
    "title": "File Systems and I/O Architecture",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "os",
      "filesystems",
      "inodes",
      "file-descriptors",
      "io"
    ]
  },
  {
    "id": "os_memory-and-virtual-memory",
    "subjectId": "os",
    "title": "Memory Management and Virtual Memory",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "os",
      "virtual-memory",
      "paging",
      "page-fault",
      "tlb"
    ]
  },
  {
    "id": "os_process-management",
    "subjectId": "os",
    "title": "Process Management and Threading",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "os",
      "processes",
      "threads",
      "context-switch",
      "system-calls"
    ]
  },
  {
    "id": "oop_oop-interview-study-material",
    "subjectId": "oop",
    "title": "OOP Interview Study Material",
    "difficulty": "medium",
    "importance": "medium",
    "estimatedMinutes": 23,
    "tags": [
      "oop"
    ]
  },
  {
    "id": "oop_oop-part-10-and-11",
    "subjectId": "oop",
    "title": "OOP Part 10 And 11",
    "difficulty": "medium",
    "importance": "medium",
    "estimatedMinutes": 13,
    "tags": [
      "oop"
    ]
  },
  {
    "id": "oop_oop-part-12-mcqs",
    "subjectId": "oop",
    "title": "OOP Part 12 MCQs",
    "difficulty": "medium",
    "importance": "medium",
    "estimatedMinutes": 15,
    "tags": [
      "oop"
    ]
  },
  {
    "id": "oop_oop-part-13-and-14",
    "subjectId": "oop",
    "title": "OOP Part 13 And 14",
    "difficulty": "medium",
    "importance": "medium",
    "estimatedMinutes": 11,
    "tags": [
      "oop"
    ]
  },
  {
    "id": "oop_oop-part-15-16-17",
    "subjectId": "oop",
    "title": "OOP Part 15 16 17",
    "difficulty": "medium",
    "importance": "medium",
    "estimatedMinutes": 22,
    "tags": [
      "oop"
    ]
  },
  {
    "id": "oop_oop-part-18-and-final",
    "subjectId": "oop",
    "title": "OOP Part 18 And Final",
    "difficulty": "medium",
    "importance": "medium",
    "estimatedMinutes": 11,
    "tags": [
      "oop"
    ]
  },
  {
    "id": "oop_oop-part-4-to-9",
    "subjectId": "oop",
    "title": "OOP Part 4 To 9",
    "difficulty": "medium",
    "importance": "medium",
    "estimatedMinutes": 18,
    "tags": [
      "oop"
    ]
  },
  {
    "id": "oop_arrays",
    "subjectId": "oop",
    "title": "Arrays & Memory in Java",
    "difficulty": "easy",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "java",
      "arrays",
      "memory",
      "dsa"
    ]
  },
  {
    "id": "oop_polymorphism",
    "subjectId": "oop",
    "title": "Polymorphism",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "oop",
      "java",
      "polymorphism",
      "method overriding",
      "method overloading"
    ]
  },
  {
    "id": "sql_aggregations-and-grouping",
    "subjectId": "sql",
    "title": "Aggregations, Grouping, and Rollups",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "sql",
      "group-by",
      "having",
      "rollup",
      "cube"
    ]
  },
  {
    "id": "sql_indexing-and-explain-plans",
    "subjectId": "sql",
    "title": "Query Optimization and EXPLAIN Plans",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "sql",
      "explain",
      "execution-plans",
      "sargable",
      "indexes"
    ]
  },
  {
    "id": "sql_joins-and-queries",
    "subjectId": "sql",
    "title": "SQL Joins and Query Execution Order",
    "difficulty": "easy",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "sql",
      "joins",
      "execution-order",
      "inner-join",
      "outer-join"
    ]
  },
  {
    "id": "sql_joins",
    "subjectId": "sql",
    "title": "SQL Joins Master Guide",
    "difficulty": "easy",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "sql",
      "joins",
      "relational",
      "interview"
    ]
  },
  {
    "id": "sql_window-functions",
    "subjectId": "sql",
    "title": "SQL Window Functions Masterclass",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "sql",
      "window-functions",
      "row-number",
      "rank",
      "dense-rank"
    ]
  },
  {
    "id": "system-design_caching-and-redis",
    "subjectId": "system-design",
    "title": "Caching Strategies, Eviction Policies, and Redis Architecture",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "system-design",
      "caching",
      "redis",
      "lru",
      "cache-patterns",
      "distributed-cache"
    ]
  },
  {
    "id": "system-design_consistent-hashing",
    "subjectId": "system-design",
    "title": "Consistent Hashing and Distributed Partitioning",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "system-design",
      "consistent-hashing",
      "distributed-systems",
      "sharding",
      "ring-topology"
    ]
  },
  {
    "id": "system-design_horizontal-vs-vertical-scaling",
    "subjectId": "system-design",
    "title": "Horizontal vs Vertical Scaling and Load Balancing",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "system-design",
      "scalability",
      "load-balancing",
      "high-availability",
      "architecture"
    ]
  },
  {
    "id": "system-design_message-brokers-kafka",
    "subjectId": "system-design",
    "title": "Message Brokers and Event-Driven Architecture with Apache Kafka",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "system-design",
      "kafka",
      "message-queues",
      "event-driven",
      "pubsub",
      "stream-processing"
    ]
  },
  {
    "id": "system-design_rate-limiting-and-circuit-breakers",
    "subjectId": "system-design",
    "title": "Rate Limiting Algorithms and the Circuit Breaker Pattern",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "system-design",
      "rate-limiting",
      "circuit-breaker",
      "resilience",
      "token-bucket",
      "leaky-bucket"
    ]
  },
  {
    "id": "terraform_best-practices-and-secrets",
    "subjectId": "terraform",
    "title": "Terraform Enterprise Best Practices and Secrets Management",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "terraform",
      "secrets",
      "security",
      "tfsec",
      "tflint",
      "best-practices"
    ]
  },
  {
    "id": "terraform_iac-fundamentals-hcl",
    "subjectId": "terraform",
    "title": "Terraform Fundamentals and HashiCorp Configuration Language (HCL)",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "terraform",
      "iac",
      "hcl",
      "providers",
      "resources",
      "variables"
    ]
  },
  {
    "id": "terraform_lifecycle-and-drift",
    "subjectId": "terraform",
    "title": "Resource Lifecycle Rules and Infrastructure Drift",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "terraform",
      "lifecycle",
      "create-before-destroy",
      "prevent-destroy",
      "drift",
      "ignore-changes"
    ]
  },
  {
    "id": "terraform_modules-and-reusability",
    "subjectId": "terraform",
    "title": "Terraform Modules, Structure, and Reusability",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "terraform",
      "modules",
      "dry",
      "reusability",
      "variables"
    ]
  },
  {
    "id": "terraform_state-management-locking",
    "subjectId": "terraform",
    "title": "Terraform State Management, Remote Backends, and State Locking",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "terraform",
      "state",
      "tfstate",
      "s3",
      "dynamodb",
      "state-locking"
    ]
  },
  {
    "id": "webdev_authentication-and-sessions",
    "subjectId": "webdev",
    "title": "Authentication: JWT vs Session Cookies and OAuth2",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "webdev",
      "auth",
      "jwt",
      "sessions",
      "oauth2"
    ]
  },
  {
    "id": "webdev_caching-and-cdns",
    "subjectId": "webdev",
    "title": "Web Caching and Content Delivery Networks",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "webdev",
      "caching",
      "cdn",
      "http-headers"
    ]
  },
  {
    "id": "webdev_frontend-architecture",
    "subjectId": "webdev",
    "title": "Frontend Architecture, Event Loop, and Rendering",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "webdev",
      "event-loop",
      "critical-rendering-path",
      "virtual-dom",
      "performance"
    ]
  },
  {
    "id": "webdev_rest-and-graphql",
    "subjectId": "webdev",
    "title": "RESTful API Design and GraphQL",
    "difficulty": "medium",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "webdev",
      "rest",
      "graphql",
      "apis",
      "idempotency"
    ]
  },
  {
    "id": "webdev_web-security",
    "subjectId": "webdev",
    "title": "Web Security: XSS, CSRF, and Defense-in-Depth",
    "difficulty": "hard",
    "importance": "high",
    "estimatedMinutes": 3,
    "tags": [
      "webdev",
      "security",
      "xss",
      "csrf",
      "csp",
      "cors"
    ]
  }
];

export const CODING_CATALOG = [
  {
    "id": "code_1",
    "title": "Two Sum",
    "subject": "DSA",
    "subjectId": "dsa",
    "difficulty": "easy"
  },
  {
    "id": "code_2",
    "title": "Reverse a Linked List",
    "subject": "DSA",
    "subjectId": "dsa",
    "difficulty": "easy"
  },
  {
    "id": "code_3",
    "title": "LRU Cache (Design Pattern & DS)",
    "subject": "OOP",
    "subjectId": "oop",
    "difficulty": "medium"
  },
  {
    "id": "code_4",
    "title": "Thread-Safe Singleton Pattern",
    "subject": "Java",
    "subjectId": "oop",
    "difficulty": "medium"
  },
  {
    "id": "code_5",
    "title": "Detect Cycle in a Directed Graph",
    "subject": "DSA",
    "subjectId": "dsa",
    "difficulty": "hard"
  },
  {
    "id": "code_6",
    "title": "Valid Parentheses",
    "subject": "DSA",
    "subjectId": "dsa",
    "difficulty": "easy"
  },
  {
    "id": "code_7",
    "title": "Search in Rotated Sorted Array",
    "subject": "DSA",
    "subjectId": "dsa",
    "difficulty": "medium"
  },
  {
    "id": "code_8",
    "title": "Merge Overlapping Intervals",
    "subject": "DSA",
    "subjectId": "dsa",
    "difficulty": "medium"
  },
  {
    "id": "code_9",
    "title": "Binary Tree Level Order Traversal",
    "subject": "DSA",
    "subjectId": "dsa",
    "difficulty": "medium"
  },
  {
    "id": "code_10",
    "title": "Coin Change (Minimum Coins)",
    "subject": "DSA",
    "subjectId": "dsa",
    "difficulty": "medium"
  },
  {
    "id": "code_11",
    "title": "Group Anagrams",
    "subject": "DSA",
    "subjectId": "dsa",
    "difficulty": "medium"
  },
  {
    "id": "code_12",
    "title": "Top K Frequent Elements",
    "subject": "DSA",
    "subjectId": "dsa",
    "difficulty": "medium"
  }
];

export const SQL_CATALOG = [
  {
    "id": "sql_1",
    "title": "Find Second Highest Salary",
    "subjectId": "sql",
    "difficulty": "easy"
  },
  {
    "id": "sql_2",
    "title": "Department Highest Salary",
    "subjectId": "sql",
    "difficulty": "medium"
  },
  {
    "id": "sql_3",
    "title": "Duplicate Emails & Records",
    "subjectId": "sql",
    "difficulty": "easy"
  },
  {
    "id": "sql_4",
    "title": "Consecutive Available Seats / Numbers",
    "subjectId": "sql",
    "difficulty": "medium"
  },
  {
    "id": "sql_5",
    "title": "N-th Highest Salary Function",
    "subjectId": "sql",
    "difficulty": "hard"
  }
];

export const CAREER_ROLES = [
  {
    id: 'swe',
    title: 'Software Engineer',
    shortTitle: 'SWE',
    description: 'Core computer science foundations, data structures & algorithms, system design, OOP, and SQL.',
    requiredSubjects: ['dsa', 'oop', 'dbms', 'sql', 'os', 'system-design'],
    sqlRequired: true,
    codingRequired: true
  },
  {
    id: 'java-dev',
    title: 'Java Developer',
    shortTitle: 'Java Dev',
    description: 'Deep Object-Oriented design, JVM fundamentals, DSA, relational DBMS, SQL tuning, and REST APIs.',
    requiredSubjects: ['oop', 'dsa', 'dbms', 'sql', 'webdev', 'system-design'],
    sqlRequired: true,
    codingRequired: true
  },
  {
    id: 'fullstack',
    title: 'Full-Stack Developer',
    shortTitle: 'Full-Stack',
    description: 'Frontend architecture, REST/GraphQL APIs, web security, databases, SQL, and scalable architecture.',
    requiredSubjects: ['webdev', 'oop', 'dsa', 'dbms', 'sql', 'networks', 'system-design'],
    sqlRequired: true,
    codingRequired: true
  },
  {
    id: 'backend',
    title: 'Backend Developer',
    shortTitle: 'Backend',
    description: 'High-throughput APIs, relational modeling, concurrency, caching, messaging, and distributed systems.',
    requiredSubjects: ['oop', 'dsa', 'dbms', 'sql', 'networks', 'webdev', 'system-design'],
    sqlRequired: true,
    codingRequired: true
  },
  {
    id: 'devops',
    title: 'DevOps Engineer',
    shortTitle: 'DevOps',
    description: 'CI/CD pipelines, Docker, Kubernetes, Terraform IaC, Linux systems, AWS, and SRE observability.',
    requiredSubjects: ['devops', 'docker', 'kubernetes', 'terraform', 'linux', 'aws', 'devsecops'],
    sqlRequired: false,
    codingRequired: false
  },
  {
    id: 'cloud-support',
    title: 'Cloud Support Engineer',
    shortTitle: 'Cloud Support',
    description: 'AWS cloud networking, IAM, Linux troubleshooting, TCP/IP/DNS/TLS diagnostics, containers, and monitoring.',
    requiredSubjects: ['aws', 'networks', 'linux', 'os', 'docker', 'devsecops'],
    sqlRequired: false,
    codingRequired: false
  },
  {
    id: 'infra-support',
    title: 'Infrastructure Support Engineer',
    shortTitle: 'Infra Support',
    description: 'Operating systems internals, Linux diagnostics, networking & firewalls, virtualization, and IaC.',
    requiredSubjects: ['linux', 'networks', 'os', 'aws', 'terraform', 'docker'],
    sqlRequired: false,
    codingRequired: false
  },
  {
    id: 'tech-support',
    title: 'Technical Support Engineer',
    shortTitle: 'Tech Support',
    description: 'HTTP/DNS/TLS debugging, Linux shell triage, relational SQL queries, web APIs, and log analysis.',
    requiredSubjects: ['networks', 'linux', 'sql', 'webdev', 'os', 'dbms'],
    sqlRequired: true,
    codingRequired: false
  },
  {
    id: 'data-eng',
    title: 'Data Engineer',
    shortTitle: 'Data Eng',
    description: 'Batch/streaming ETL, lakehouse storage, dimensional modeling, SQL optimization, and orchestration.',
    requiredSubjects: ['data-engineering', 'sql', 'dbms', 'dsa', 'linux'],
    sqlRequired: true,
    codingRequired: true
  },
  {
    id: 'data-sci',
    title: 'Data Scientist',
    shortTitle: 'Data Sci',
    description: 'Statistical inference, A/B experimentation, causal analysis, SQL analytics, and supervised ML.',
    requiredSubjects: ['data-science', 'ml', 'sql', 'ai'],
    sqlRequired: true,
    codingRequired: false
  },
  {
    id: 'mle',
    title: 'Machine Learning Engineer',
    shortTitle: 'MLE',
    description: 'Classical ML, Deep Learning architectures, MLOps serving/monitoring, DSA, and distributed training.',
    requiredSubjects: ['ml', 'deep-learning', 'mlops', 'dsa', 'data-science'],
    sqlRequired: false,
    codingRequired: true
  },
  {
    id: 'ai-llm',
    title: 'AI / LLM Engineer',
    shortTitle: 'AI / LLM',
    description: 'Transformer internals, RAG & agents, alignment/PEFT, LLM evaluation, MLOps, and system design.',
    requiredSubjects: ['llms-genai', 'deep-learning', 'ai', 'mlops', 'system-design'],
    sqlRequired: false,
    codingRequired: true
  }
];
