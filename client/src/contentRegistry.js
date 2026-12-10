// src/contentRegistry.js
// Centralized registry for all curriculum learning content.
// Maps 15 subject areas to study materials (Markdown), interview questions, MCQs, and flashcards.

import { interviewQuestionsData } from './data/interviewQuestions.js';
import { mcqsData } from './data/mcqs.js';
import { flashcardsData } from './data/flashcards.js';
import { codingProblemsData } from './data/codingProblems.js';
import { sqlProblemsData } from './data/sqlProblems.js';
import { parseFrontmatter, extractHeadings } from './utils/markdownParser.js';

// Safe Vite import with '?raw' and eager loading
const rawMarkdownModules = import.meta.glob('/src/content/**/*.md', {
  eager: true,
  query: '?raw',
  import: 'default'
});

/**
 * Normalizes text to URL slug
 */
export const toSlug = (text) => {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/^-+|-+$/g, '');
};

// Canonical 15 Subjects Definition
export const CURRICULUM_SUBJECTS = [
  {
    id: 'oop',
    slug: 'oop',
    title: 'Object-Oriented Programming (OOP)',
    shortTitle: 'OOP',
    category: 'Core Computer Science',
    icon: 'Boxes',
    color: '#6366f1',
    description: 'Encapsulation, Inheritance, Polymorphism, Abstraction, SOLID principles, and design patterns in Java & C++.'
  },
  {
    id: 'dsa',
    slug: 'dsa',
    title: 'Data Structures & Algorithms',
    shortTitle: 'DSA',
    category: 'Core Computer Science',
    icon: 'Binary',
    color: '#10b981',
    description: 'Arrays, Strings, Linked Lists, Trees, Graphs, Dynamic Programming, Big-O analysis and problem-solving patterns.'
  },
  {
    id: 'dbms',
    slug: 'dbms',
    title: 'Database Management Systems (DBMS)',
    shortTitle: 'DBMS',
    category: 'Core Computer Science',
    icon: 'Database',
    color: '#06b6d4',
    description: 'Relational model, ACID properties, Transactions, Concurrency Control, Normalization (1NF-BCNF), and Indexing.'
  },
  {
    id: 'sql',
    slug: 'sql',
    title: 'SQL & Relational Databases',
    shortTitle: 'SQL',
    category: 'Databases & Querying',
    icon: 'Table',
    color: '#3b82f6',
    description: 'Complex Joins, Aggregations, Window Functions, CTEs, Subqueries, Query Optimization and Schema Design.'
  },
  {
    id: 'os',
    slug: 'os',
    title: 'Operating Systems',
    shortTitle: 'OS',
    category: 'Core Computer Science',
    icon: 'Cpu',
    color: '#f59e0b',
    description: 'Process management, Threads, CPU Scheduling, Deadlocks, Virtual Memory, Paging, and File Systems.'
  },
  {
    id: 'networks',
    slug: 'networks',
    title: 'Computer Networks',
    shortTitle: 'Networks',
    category: 'Core Computer Science',
    icon: 'Network',
    color: '#8b5cf6',
    description: 'OSI 7 Layers, TCP/IP, HTTP/HTTPS, DNS, WebSockets, TLS Handshake, Routing, and Network Security.'
  },
  {
    id: 'webdev',
    slug: 'webdev',
    title: 'Web Development & APIs',
    shortTitle: 'Web Dev',
    category: 'Software Engineering',
    icon: 'Globe',
    color: '#14b8a6',
    description: 'REST APIs, GraphQL, Frontend architecture, Event Loop, DOM rendering, CORS, Web Security, and Authentication.'
  },
  {
    id: 'linux',
    slug: 'linux',
    title: 'Linux & Shell Scripting',
    shortTitle: 'Linux',
    category: 'Systems & Tools',
    icon: 'Terminal',
    color: '#eab308',
    description: 'Linux architecture, File permissions (chmod/chown), Process signals, Bash scripting, pipes, and system diagnostics.'
  },
  {
    id: 'aws',
    slug: 'aws',
    title: 'AWS & Cloud Computing',
    shortTitle: 'AWS',
    category: 'Cloud & Infrastructure',
    icon: 'Cloud',
    color: '#f97316',
    description: 'EC2, S3, IAM, VPC, Lambda, RDS, DynamoDB, CloudFront, Route53, and Well-Architected Framework.'
  },
  {
    id: 'devops',
    slug: 'devops',
    title: 'DevOps & CI/CD Pipelines',
    shortTitle: 'DevOps',
    category: 'DevOps & Cloud',
    icon: 'Workflow',
    color: '#ec4899',
    description: 'Continuous Integration, Continuous Delivery, GitHub Actions, Jenkins, GitOps, and release strategies.'
  },
  {
    id: 'docker',
    slug: 'docker',
    title: 'Docker & Containerization',
    shortTitle: 'Docker',
    category: 'DevOps & Cloud',
    icon: 'Layers',
    color: '#0284c7',
    description: 'Dockerfile instructions, Multi-stage builds, Container lifecycle, Networking, Volumes, and Docker Compose.'
  },
  {
    id: 'kubernetes',
    slug: 'kubernetes',
    title: 'Kubernetes & Orchestration',
    shortTitle: 'Kubernetes',
    category: 'DevOps & Cloud',
    icon: 'Anchor',
    color: '#3b82f6',
    description: 'Pods, Deployments, Services, Ingress, ConfigMaps, Secrets, HPA, Architecture, and production troubleshooting.'
  },
  {
    id: 'terraform',
    slug: 'terraform',
    title: 'Terraform & Infrastructure as Code',
    shortTitle: 'Terraform',
    category: 'DevOps & Cloud',
    icon: 'Code2',
    color: '#7c3aed',
    description: 'HCL syntax, Providers, State management, Remote backends, Modules, Variables, and Terraform workflow.'
  },
  {
    id: 'devsecops',
    slug: 'devsecops',
    title: 'DevSecOps & Observability',
    shortTitle: 'DevSecOps',
    category: 'DevOps & Cloud',
    icon: 'ShieldCheck',
    color: '#ef4444',
    description: 'Vulnerability scanning (SAST/DAST), Secrets management, Prometheus, Grafana, ELK stack, Tracing, and SRE metrics.'
  },
  {
    id: 'system-design',
    slug: 'system-design',
    title: 'System Design & Distributed Systems',
    shortTitle: 'System Design',
    category: 'Software Engineering',
    icon: 'Server',
    color: '#059669',
    description: 'Scalability, Load balancing, Caching (Redis), CAP theorem, Sharding, Message Queues (Kafka/RabbitMQ), and Microservices.'
  },
  {
    id: 'ai',
    slug: 'ai',
    title: 'Artificial Intelligence (AI)',
    shortTitle: 'AI',
    category: 'AI & Data Science',
    icon: 'Cpu',
    color: '#8b5cf6',
    description: 'Intelligent agents, A* search, Minimax, Constraint Satisfaction (CSP), Knowledge Representation, PDDL Planning, and AI ethics.'
  },
  {
    id: 'ml',
    slug: 'ml',
    title: 'Machine Learning (ML)',
    shortTitle: 'Machine Learning',
    category: 'AI & Data Science',
    icon: 'Layers',
    color: '#3b82f6',
    description: 'Supervised & unsupervised learning, Random Forests, XGBoost, SVMs, PCA, regularization, bias-variance tradeoff, and evaluation metrics.'
  },
  {
    id: 'data-science',
    slug: 'data-science',
    title: 'Data Science & Analytics',
    shortTitle: 'Data Science',
    category: 'AI & Data Science',
    icon: 'Table',
    color: '#10b981',
    description: 'Exploratory Data Analysis, statistics, hypothesis testing, A/B testing, causal inference, Pandas, SQL analytics, and business KPIs.'
  },
  {
    id: 'data-engineering',
    slug: 'data-engineering',
    title: 'Data Engineering & Big Data',
    shortTitle: 'Data Engineering',
    category: 'AI & Data Science',
    icon: 'Database',
    color: '#06b6d4',
    description: 'ETL vs ELT, Apache Spark, Kafka streaming, dimensional modeling, Delta Lakehouse, Snowflake/BigQuery, and pipeline idempotency.'
  },
  {
    id: 'deep-learning',
    slug: 'deep-learning',
    title: 'Deep Learning & Neural Networks',
    shortTitle: 'Deep Learning',
    category: 'AI & Data Science',
    icon: 'Binary',
    color: '#ec4899',
    description: 'Backpropagation, PyTorch, CNNs, LSTMs, Transformers, Attention mechanisms, weight initialization, and distributed GPU training.'
  },
  {
    id: 'llms-genai',
    slug: 'llms-genai',
    title: 'LLMs & Generative AI',
    shortTitle: 'LLMs & GenAI',
    category: 'AI & Data Science',
    icon: 'Boxes',
    color: '#f59e0b',
    description: 'Transformer decoders, LoRA/QLoRA fine-tuning, RAG, hybrid search, vector databases, MCP protocol, LLM agents, and guardrails.'
  },
  {
    id: 'mlops',
    slug: 'mlops',
    title: 'MLOps & AI Engineering',
    shortTitle: 'MLOps',
    category: 'AI & Data Science',
    icon: 'Workflow',
    color: '#14b8a6',
    description: 'ML lifecycle, MLflow registries, DVC versioning, Feast feature stores, Triton inference serving, data/concept drift, and LLMOps.'
  }
];

// Canonical subject alias table (exact slug lookup — prevents cross-subject substring bleed)
const CANONICAL_SUBJECT_ALIASES = {
  oop: ['oop', 'oops', 'object-oriented-programming', 'java-oop', 'programming', 'java'],
  dsa: ['dsa', 'data-structures', 'algorithms', 'data-structures-algorithms'],
  dbms: ['dbms', 'database-management-systems', 'database'],
  sql: ['sql', 'rdbms', 'postgresql', 'mysql', 'sql-relational-databases'],
  os: ['os', 'operating-systems', 'operating-system'],
  networks: ['networks', 'computer-networks', 'cn', 'networking'],
  webdev: ['webdev', 'web-development', 'web-development-apis', 'web-dev', 'web', 'frontend', 'backend', 'api'],
  linux: ['linux', 'shell', 'bash', 'unix', 'linux-shell-scripting'],
  aws: ['aws', 'cloud', 'amazon-web-services', 'aws-cloud-computing'],
  devops: ['devops', 'cicd', 'ci-cd', 'devops-cicd-pipelines'],
  docker: ['docker', 'containers', 'containerization', 'docker-containerization'],
  kubernetes: ['kubernetes', 'k8s', 'orchestration', 'kubernetes-orchestration'],
  terraform: ['terraform', 'iac', 'infrastructure-as-code', 'terraform-infrastructure-as-code'],
  devsecops: ['devsecops', 'monitoring', 'observability', 'security', 'devsecops-observability'],
  'system-design': ['system-design', 'systemdesign', 'distributed-systems', 'architecture', 'system-design-distributed-systems'],
  ai: ['ai', 'artificial-intelligence', 'intelligent-agents'],
  ml: ['ml', 'machine-learning', 'supervised-learning'],
  'data-science': ['data-science', 'datascience', 'statistics', 'analytics', 'data-science-analytics'],
  'data-engineering': ['data-engineering', 'dataengineering', 'big-data', 'spark', 'kafka', 'data-engineering-big-data'],
  'deep-learning': ['deep-learning', 'deeplearning', 'neural-networks', 'dl', 'deep-learning-neural-networks'],
  'llms-genai': ['llms-genai', 'llm', 'llms', 'generative-ai', 'genai', 'llms-and-generative-ai'],
  mlops: ['mlops', 'ai-engineering', 'mlops-and-ai-engineering', 'ml-ops']
};

const SUBJECT_ALIAS_TO_CANONICAL = Object.entries(CANONICAL_SUBJECT_ALIASES).reduce(
  (acc, [canonicalId, aliases]) => {
    acc[canonicalId] = canonicalId;
    for (const alias of aliases) {
      acc[alias] = canonicalId;
    }
    return acc;
  },
  {}
);

/**
 * Resolves any subject name, folder name, or alias to its canonical subject ID.
 */
export const resolveCanonicalSubjectId = (subjectOrAlias) => {
  if (!subjectOrAlias) return '';
  const slug = toSlug(subjectOrAlias);
  return SUBJECT_ALIAS_TO_CANONICAL[slug] || slug;
};

// Helper to match subject aliases strictly by canonical subject ID
export const matchesSubject = (itemSubject, targetSubjectId) => {
  if (!itemSubject || !targetSubjectId) return false;
  return resolveCanonicalSubjectId(itemSubject) === resolveCanonicalSubjectId(targetSubjectId);
};

/**
 * Index all markdown files into structured topics
 */
export const loadAllMarkdownTopics = () => {
  const topics = [];

  for (const [filePath, rawContent] of Object.entries(rawMarkdownModules)) {
    try {
      const { metadata, content } = parseFrontmatter(rawContent);

      // Infer subject from folder structure: e.g. "/src/content/programming/polymorphism.md"
      const pathParts = filePath.split('/');
      const fileNameWithExt = pathParts[pathParts.length - 1];
      const fileName = fileNameWithExt.replace(/\.md$/i, '');
      const folderSubject = pathParts.length >= 4 ? pathParts[pathParts.length - 2] : 'general';

      const inferredTitle = fileName
        .split(/[-_]+/)
        .map(w => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');

      let normalizedSubject = toSlug(metadata.subject || folderSubject);
      if (normalizedSubject === 'programming' || normalizedSubject === 'java') normalizedSubject = 'oop';
      else if (normalizedSubject === 'networking') normalizedSubject = 'networks';
      else if (normalizedSubject === 'operating-systems') normalizedSubject = 'os';
      else if (normalizedSubject === 'web-development') normalizedSubject = 'webdev';
      else if (normalizedSubject === 'artificial-intelligence') normalizedSubject = 'ai';
      else if (normalizedSubject === 'machine-learning') normalizedSubject = 'ml';
      else if (normalizedSubject === 'generative-ai' || normalizedSubject === 'llms') normalizedSubject = 'llms-genai';

      const subjectId = normalizedSubject;
      const title = metadata.title || inferredTitle;
      const slug = toSlug(fileName);
      const id = `${subjectId}_${slug}`;

      // Extract headings for table of contents
      const headings = extractHeadings(content);

      // Compute reading time from explicit frontmatter or ~200 WPM word-count fallback
      const explicitMinutes = Number.parseInt(metadata.estimatedMinutes, 10);
      const wordCount = content
        .replace(/```[\s\S]*?```/g, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean).length;
      const estimatedMinutes =
        Number.isFinite(explicitMinutes) && explicitMinutes > 0
          ? explicitMinutes
          : Math.max(3, Math.ceil(wordCount / 200));

      topics.push({
        id,
        title,
        slug,
        subjectId,
        subject: metadata.subject || folderSubject.toUpperCase(),
        category: metadata.category || metadata.subject || folderSubject,
        path: filePath,
        markdown: content,
        rawContent,
        difficulty: (metadata.difficulty || 'medium').toLowerCase(),
        importance: (metadata.importance || 'medium').toLowerCase(),
        estimatedMinutes,
        tags: Array.isArray(metadata.tags)
          ? metadata.tags
          : (metadata.tags ? [metadata.tags] : [subjectId]),
        headings
      });
    } catch (err) {
      console.error(`Error parsing markdown file at ${filePath}:`, err);
    }
  }

  return topics;
};

// Pre-computed topics list
export const allMarkdownTopics = loadAllMarkdownTopics();

/**
 * Returns structured content for a specific subject
 * @param {string} subjectIdOrSlug
 */
export const getSubjectContent = (subjectIdOrSlug) => {
  const cleanId = toSlug(subjectIdOrSlug);
  const subjectMeta = CURRICULUM_SUBJECTS.find(s => s.slug === cleanId || matchesSubject(s.slug, cleanId)) || {
    id: cleanId,
    slug: cleanId,
    title: cleanId.toUpperCase(),
    shortTitle: cleanId.toUpperCase(),
    category: 'General',
    icon: 'BookOpen',
    color: '#8b5cf6',
    description: `Interview preparation materials for ${cleanId.toUpperCase()}`
  };

  const topics = allMarkdownTopics.filter(t => matchesSubject(t.subjectId, subjectMeta.slug) || matchesSubject(t.subject, subjectMeta.slug));
  const questions = interviewQuestionsData.filter(q => matchesSubject(q.subject, subjectMeta.slug));
  const mcqs = mcqsData.filter(m => matchesSubject(m.subject, subjectMeta.slug));
  const flashcards = flashcardsData.filter(f => matchesSubject(f.subject, subjectMeta.slug));
  const coding = codingProblemsData.filter(c => matchesSubject(c.subject, subjectMeta.slug));
  const sql = sqlProblemsData.filter(() => subjectMeta.slug === 'sql');

  return {
    ...subjectMeta,
    studyMaterial: topics,
    topics,
    interviewQuestions: questions,
    mcqs,
    flashcards,
    codingProblems: coding,
    sqlProblems: sql,
    counts: {
      topics: topics.length,
      questions: questions.length,
      mcqs: mcqs.length,
      flashcards: flashcards.length,
      coding: coding.length,
      sql: sql.length,
      total: topics.length + questions.length + mcqs.length + flashcards.length
    }
  };
};

/**
 * Retrieves registry object mapping each curriculum subject
 */
export const contentRegistry = CURRICULUM_SUBJECTS.reduce((acc, subj) => {
  acc[subj.slug] = getSubjectContent(subj.slug);
  return acc;
}, {});

/**
 * Returns list of all subjects with real content counts
 */
export const getAllSubjects = () => {
  return CURRICULUM_SUBJECTS.map(s => getSubjectContent(s.slug));
};

/**
 * Retrieves a topic by ID or slug
 */
export const getTopicById = (idOrSlug) => {
  if (!idOrSlug) return null;
  const clean = toSlug(idOrSlug);
  return (
    allMarkdownTopics.find(t => t.id === idOrSlug || t.slug === idOrSlug || t.id.toLowerCase() === clean) ||
    allMarkdownTopics.find(t => t.slug.toLowerCase().includes(clean) || clean.includes(t.slug.toLowerCase())) ||
    null
  );
};

/**
 * Returns previous and next topic for seamless curriculum navigation
 */
export const getNextPreviousTopic = (topicId) => {
  const current = getTopicById(topicId);
  if (!current) return { prev: null, next: null };

  const subjectTopics = allMarkdownTopics.filter(t => matchesSubject(t.subjectId, current.subjectId));
  const currentIndex = subjectTopics.findIndex(t => t.id === current.id);

  return {
    prev: currentIndex > 0 ? subjectTopics[currentIndex - 1] : null,
    next: currentIndex < subjectTopics.length - 1 ? subjectTopics[currentIndex + 1] : null
  };
};

/**
 * Load raw markdown on demand (compatibility function)
 */
export async function loadMarkdown(path) {
  if (rawMarkdownModules[path]) {
    return rawMarkdownModules[path];
  }
  return '';
}
