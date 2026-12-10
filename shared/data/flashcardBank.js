// Canonical Master Flashcard Bank (225 Flashcards across 22 technical subjects)
// Single source of truth consumed by both client/ and server/.

export const canonicalFlashcardsData = [
  {
    "id": "fc_1",
    "subject": "OOP",
    "front": "What are the four core pillars of Object-Oriented Programming (OOP)?",
    "back": "1. Encapsulation: Bundling data and methods, hiding internal state.\n2. Abstraction: Hiding implementation details and exposing only essential interfaces.\n3. Inheritance: Reusing parent class properties and behaviors in derived classes.\n4. Polymorphism: Ability of an object or method to take multiple forms (overloading & overriding).",
    "category": "Core Concepts",
    "difficulty": "easy",
    "relatedTopicId": "oop_oop-interview-study-material",
    "explanation": "Interviewers often follow up by asking for real code examples of encapsulation vs abstraction.",
    "tags": [
      "oop",
      "pillars",
      "fundamentals"
    ]
  },
  {
    "id": "fc_2",
    "subject": "OOP",
    "front": "What is the key difference between Method Overloading and Method Overriding?",
    "back": "• Overloading (Compile-Time / Static Polymorphism): Same method name, different parameters within the same class. Return type can differ.\n• Overriding (Runtime / Dynamic Polymorphism): Subclass provides specific implementation of a parent method with the exact same name, arguments, and compatible return type.",
    "category": "Polymorphism",
    "difficulty": "easy",
    "relatedTopicId": "oop_polymorphism",
    "explanation": "Overloading is bound by the compiler (static dispatch); overriding uses the runtime vtable (dynamic dispatch).",
    "tags": [
      "oop",
      "polymorphism",
      "java"
    ]
  },
  {
    "id": "oop_fc_3",
    "subject": "OOP",
    "front": "Why doesn't Java allow multiple inheritance with classes?",
    "back": "To avoid the Diamond Problem ambiguity. If class D extends B and C, and both override a method from A, the compiler cannot know which method implementation D should inherit.",
    "category": "Inheritance",
    "difficulty": "medium",
    "relatedTopicId": "oop_oop-part-4-to-9",
    "explanation": "Java interfaces avoid state ambiguity; since Java 8 default methods, colliding defaults require explicit resolution.",
    "tags": [
      "oop",
      "inheritance",
      "diamond-problem"
    ]
  },
  {
    "id": "oop_fc_4",
    "subject": "OOP",
    "front": "What are the SOLID design principles?",
    "back": "• S: Single Responsibility (one reason to change)\n• O: Open/Closed (open for extension, closed for modification)\n• L: Liskov Substitution (subclasses substitutable for base classes)\n• I: Interface Segregation (specific interfaces over fat ones)\n• D: Dependency Inversion (depend on abstractions, not concretions)",
    "category": "Design Principles",
    "difficulty": "medium",
    "relatedTopicId": "oop_oop-part-13-and-14",
    "explanation": "SOLID keeps modules loosely coupled and easy to unit test by depending on interfaces rather than concrete classes.",
    "tags": [
      "oop",
      "solid",
      "architecture"
    ]
  },
  {
    "id": "oop_fc_5",
    "subject": "OOP",
    "front": "What is the difference between Aggregation and Composition?",
    "back": "• Aggregation: Weak HAS-A relationship where child can exist independently of parent (e.g., Department and Teacher).\n• Composition: Strong HAS-A relationship with shared lifecycle; child cannot exist without parent (e.g., House and Room).",
    "category": "Relationships",
    "difficulty": "medium",
    "relatedTopicId": "oop_oop-part-10-and-11",
    "explanation": "Favor composition over inheritance when behavior needs to vary independently at runtime.",
    "tags": [
      "oop",
      "composition",
      "uml"
    ]
  },
  {
    "id": "dsa_fc_1",
    "subject": "DSA",
    "front": "Why are arrays faster than linked lists for sequential traversal?",
    "back": "Cache Locality (Spatial Locality). Array elements reside in contiguous memory, allowing CPU hardware prefetchers to load entire 64-byte cache lines. Linked list nodes are scattered across the heap, causing frequent L1/L2 cache misses.",
    "category": "Memory & Arrays",
    "difficulty": "easy",
    "relatedTopicId": "dsa_arrays-and-memory",
    "explanation": "Contiguous memory maximizes L1 cache hit rates compared to pointer-chasing heap allocations.",
    "tags": [
      "arrays",
      "cache-locality",
      "memory"
    ]
  },
  {
    "id": "dsa_fc_2",
    "subject": "DSA",
    "front": "What are the average and worst-case time complexities of QuickSort?",
    "back": "• Average: O(n log n)\n• Worst-case: O(n²) (occurs when chosen pivot is repeatedly the extreme minimum or maximum element on an already sorted array).",
    "category": "Sorting",
    "difficulty": "medium",
    "relatedTopicId": "dsa_sorting-and-searching",
    "explanation": "Randomized pivot selection or median-of-three reduces worst-case O(n^2) risk in production implementations.",
    "tags": [
      "quicksort",
      "sorting",
      "complexity"
    ]
  },
  {
    "id": "dsa_fc_3",
    "subject": "DSA",
    "front": "What are the two requirements for a problem to be solvable via Dynamic Programming?",
    "back": "1. Optimal Substructure: Optimal solution to problem contains optimal solutions to subproblems.\n2. Overlapping Subproblems: The recursive formulation repeatedly solves identical subproblems.",
    "category": "Algorithms",
    "difficulty": "medium",
    "relatedTopicId": "dsa_dynamic-programming",
    "explanation": "Look for repeated recursive states to decide between top-down memoization and bottom-up tabulation.",
    "tags": [
      "dp",
      "memoization",
      "algorithms"
    ]
  },
  {
    "id": "dsa_fc_4",
    "subject": "DSA",
    "front": "What is the time complexity to search, insert, and delete in an AVL or Red-Black Tree?",
    "back": "Guaranteed O(log n) worst-case time for all three operations, due to self-balancing tree height invariants.",
    "category": "Trees",
    "difficulty": "medium",
    "relatedTopicId": "dsa_trees-and-graphs",
    "explanation": "AVL trees maintain stricter height balance for faster reads; Red-Black trees perform fewer rotations on inserts.",
    "tags": [
      "trees",
      "avl",
      "red-black"
    ]
  },
  {
    "id": "dsa_fc_5",
    "subject": "DSA",
    "front": "How do you detect a cycle in a singly linked list in O(1) space?",
    "back": "Floyd's Cycle-Finding Algorithm (Tortoise and Hare). Advance slow pointer by 1 step and fast pointer by 2 steps. If they ever point to the same node, a cycle exists.",
    "category": "Linked Lists",
    "difficulty": "easy",
    "relatedTopicId": "dsa_arrays-and-memory",
    "explanation": "Once slow and fast meet, resetting one pointer to head and moving both at step 1 finds the cycle entry node.",
    "tags": [
      "linked-list",
      "two-pointers",
      "floyd"
    ]
  },
  {
    "id": "fc_4",
    "subject": "DBMS",
    "front": "What does ACID stand for in DBMS transactions?",
    "back": "• Atomicity: All operations succeed or none do (all-or-nothing rollback via undo log).\n• Consistency: Database transitions only between valid states enforcing constraints.\n• Isolation: Concurrent transactions execute without interfering (via locks/MVCC).\n• Durability: Committed updates survive system crashes (via redo log/WAL).",
    "category": "Transactions",
    "difficulty": "easy",
    "relatedTopicId": "dbms_transactions-and-concurrency",
    "explanation": "Understanding WAL (Write-Ahead Logging) explains how databases enforce Atomicity and Durability after crashes.",
    "tags": [
      "acid",
      "transactions",
      "dbms"
    ]
  },
  {
    "id": "fc_5",
    "subject": "DBMS",
    "front": "What is the difference between Clustered and Non-Clustered Indexes?",
    "back": "• Clustered Index: Determines physical storage order of rows on disk. Only ONE per table (typically Primary Key). Leaf nodes contain actual row data.\n• Non-Clustered Index: Stored in separate B+ tree. Leaf nodes contain index keys and row pointers (row locator / PK). Multiple allowed per table.",
    "category": "Indexing",
    "difficulty": "medium",
    "relatedTopicId": "dbms_indexing-and-storage",
    "explanation": "Covering non-clustered indexes include all queried columns so the engine avoids extra clustered key lookups.",
    "tags": [
      "b-tree",
      "clustered-index",
      "storage"
    ]
  },
  {
    "id": "dbms_fc_3",
    "subject": "DBMS",
    "front": "What is the difference between 2NF and 3NF?",
    "back": "• 2NF: Eliminates Partial Functional Dependencies (all non-prime attributes must depend on the FULL candidate key).\n• 3NF: Eliminates Transitive Dependencies (non-prime attributes cannot depend on other non-prime attributes).",
    "category": "Normalization",
    "difficulty": "medium",
    "relatedTopicId": "dbms_normalization",
    "explanation": "Denormalization is sometimes applied intentionally in OLAP read-heavy schemas after normalizing to 3NF.",
    "tags": [
      "normalization",
      "2nf",
      "3nf"
    ]
  },
  {
    "id": "dbms_fc_4",
    "subject": "DBMS",
    "front": "What is MVCC and what is its primary benefit?",
    "back": "Multi-Version Concurrency Control maintains multiple point-in-time versions of rows with transaction IDs. Benefit: Readers never block writers, and writers never block readers.",
    "category": "Concurrency",
    "difficulty": "hard",
    "relatedTopicId": "dbms_transactions-and-concurrency",
    "explanation": "PostgreSQL and InnoDB use snapshot isolation with version chains to serve consistent non-blocking reads.",
    "tags": [
      "mvcc",
      "concurrency",
      "isolation"
    ]
  },
  {
    "id": "dbms_fc_5",
    "subject": "DBMS",
    "front": "What does the CAP Theorem state for distributed databases?",
    "back": "Under a Network Partition (P), a distributed system can guarantee Consistency (C) or Availability (A), but NEVER both simultaneously.",
    "category": "Distributed DB",
    "difficulty": "medium",
    "relatedTopicId": "dbms_distributed-databases",
    "explanation": "In practice, PACELC extends CAP by modeling latency vs consistency trade-offs even when no partition exists.",
    "tags": [
      "cap-theorem",
      "distributed-db",
      "consistency"
    ]
  },
  {
    "id": "fc_7",
    "subject": "SQL",
    "front": "What is the difference between WHERE and HAVING in SQL?",
    "back": "• WHERE filters individual records BEFORE grouping or aggregation takes place.\n• HAVING filters aggregated groups AFTER the GROUP BY clause has evaluated.",
    "category": "SQL Filtering",
    "difficulty": "easy",
    "relatedTopicId": "sql_aggregations-and-grouping",
    "explanation": "Filtering rows in WHERE before GROUP BY avoids scanning and grouping irrelevant records.",
    "tags": [
      "where",
      "having",
      "aggregation"
    ]
  },
  {
    "id": "sql_fc_2",
    "subject": "SQL",
    "front": "What is the difference between RANK() and DENSE_RANK()?",
    "back": "• RANK() leaves gaps in rank numbering after ties (e.g., 1, 2, 2, 4).\n• DENSE_RANK() does NOT leave gaps (e.g., 1, 2, 2, 3).",
    "category": "Window Functions",
    "difficulty": "easy",
    "relatedTopicId": "sql_window-functions",
    "explanation": "Pair DENSE_RANK() with a CTE or subquery to retrieve Nth highest salaries cleanly without tie skips.",
    "tags": [
      "window-functions",
      "ranking",
      "sql"
    ]
  },
  {
    "id": "sql_fc_3",
    "subject": "SQL",
    "front": "What does a CROSS JOIN produce?",
    "back": "The Cartesian Product of both tables. Pairs every row of table A with every row of table B (M * N total output rows).",
    "category": "Joins",
    "difficulty": "easy",
    "relatedTopicId": "sql_joins",
    "explanation": "Accidentally omitting an ON condition turns a join into an expensive Cartesian product.",
    "tags": [
      "joins",
      "cross-join",
      "sql"
    ]
  },
  {
    "id": "sql_fc_4",
    "subject": "SQL",
    "front": "Why does `SELECT * FROM tbl WHERE col = NULL` return 0 rows?",
    "back": "SQL uses Three-Valued Logic where equality comparison with NULL evaluates to UNKNOWN, not TRUE. You must write `col IS NULL`.",
    "category": "NULL Semantics",
    "difficulty": "easy",
    "relatedTopicId": "sql_joins-and-queries",
    "explanation": "COALESCE() and IS NOT DISTINCT FROM help handle NULLs safely in expressions and joins.",
    "tags": [
      "null",
      "three-valued-logic",
      "sql"
    ]
  },
  {
    "id": "sql_fc_5",
    "subject": "SQL",
    "front": "What is the execution order of standard SQL clauses?",
    "back": "1. FROM & JOINs\n2. WHERE\n3. GROUP BY\n4. HAVING\n5. SELECT\n6. DISTINCT\n7. ORDER BY\n8. LIMIT / OFFSET",
    "category": "Query Execution",
    "difficulty": "medium",
    "relatedTopicId": "sql_indexing-and-explain-plans",
    "explanation": "Because SELECT executes after WHERE, column aliases defined in SELECT cannot be referenced inside WHERE.",
    "tags": [
      "execution-order",
      "sql-engine",
      "aliases"
    ]
  },
  {
    "id": "os_fc_1",
    "subject": "OS",
    "front": "What is the difference between a Process and a Thread?",
    "back": "• Process: Independent program with its own private virtual memory space. High context switch cost (TLB flush).\n• Thread: Lightweight execution unit within a process sharing heap, global variables, and open files with other threads in the process.",
    "category": "Processes",
    "difficulty": "easy",
    "relatedTopicId": "os_process-management",
    "explanation": "Threads require synchronization primitives (mutexes, atomics) because they share mutable heap state.",
    "tags": [
      "process",
      "thread",
      "context-switch"
    ]
  },
  {
    "id": "os_fc_2",
    "subject": "OS",
    "front": "What is a Page Fault?",
    "back": "A hardware interrupt trap raised by the MMU when a program tries to access a virtual memory page whose page table valid bit is 0 (not currently loaded in physical RAM).",
    "category": "Virtual Memory",
    "difficulty": "medium",
    "relatedTopicId": "os_memory-and-virtual-memory",
    "explanation": "Soft (minor) page faults resolve in RAM; hard (major) page faults require slow disk swap I/O.",
    "tags": [
      "virtual-memory",
      "page-fault",
      "mmu"
    ]
  },
  {
    "id": "os_fc_3",
    "subject": "OS",
    "front": "What are the 4 Coffman conditions for Deadlock?",
    "back": "1. Mutual Exclusion\n2. Hold and Wait\n3. No Preemption\n4. Circular Wait (breaking any one prevents deadlock).",
    "category": "Deadlocks",
    "difficulty": "easy",
    "relatedTopicId": "os_concurrency-and-deadlocks",
    "explanation": "Ordering lock acquisitions globally breaks Circular Wait, the most common practical deadlock prevention pattern.",
    "tags": [
      "deadlock",
      "coffman",
      "concurrency"
    ]
  },
  {
    "id": "os_fc_4",
    "subject": "OS",
    "front": "What is Thrashing?",
    "back": "When physical RAM is overcommitted and the OS spends virtually all CPU cycles swapping pages in and out of disk rather than executing application code.",
    "category": "Memory Management",
    "difficulty": "medium",
    "relatedTopicId": "os_memory-and-virtual-memory",
    "explanation": "Tracking process working sets prevents the OS from allocating frames to too many concurrent processes.",
    "tags": [
      "thrashing",
      "paging",
      "working-set"
    ]
  },
  {
    "id": "os_fc_5",
    "subject": "OS",
    "front": "What is the difference between User Mode and Kernel Mode?",
    "back": "• User Mode (Ring 3): Restricted CPU instructions; cannot directly access hardware or modify MMU.\n• Kernel Mode (Ring 0): Unrestricted CPU instructions and complete memory access.",
    "category": "Security",
    "difficulty": "medium",
    "relatedTopicId": "os_process-management",
    "explanation": "System calls execute a controlled software trap to switch from Ring 3 user space into kernel handlers.",
    "tags": [
      "kernel-mode",
      "syscalls",
      "rings"
    ]
  },
  {
    "id": "net_fc_1",
    "subject": "Networks",
    "front": "What packets make up the TCP Three-Way Handshake?",
    "back": "1. Client -> Server: SYN (synchronize seq number)\n2. Server -> Client: SYN-ACK (acknowledge client seq, send server seq)\n3. Client -> Server: ACK (acknowledge server seq)",
    "category": "Transport Layer",
    "difficulty": "easy",
    "relatedTopicId": "networks_tcp-ip-and-osi",
    "explanation": "Both sides negotiate initial sequence numbers to prevent stale duplicate segments from corrupting streams.",
    "tags": [
      "tcp",
      "handshake",
      "syn-ack"
    ]
  },
  {
    "id": "net_fc_2",
    "subject": "Networks",
    "front": "Why is UDP faster than TCP?",
    "back": "UDP has no connection handshake, no retransmission delays, no congestion window throttling, and a tiny 8-byte header (compared to 20+ bytes in TCP).",
    "category": "Protocols",
    "difficulty": "easy",
    "relatedTopicId": "networks_tcp-ip-and-osi",
    "explanation": "QUIC (HTTP/3) builds TLS + multiplexed streams atop UDP to avoid TCP head-of-line blocking.",
    "tags": [
      "udp",
      "tcp",
      "latency"
    ]
  },
  {
    "id": "net_fc_3",
    "subject": "Networks",
    "front": "What is the difference between TCP TIME_WAIT and CLOSE_WAIT?",
    "back": "• TIME_WAIT: Client waits 2MSL after sending final ACK to ensure duplicate packets die out.\n• CLOSE_WAIT: Server has received FIN from client and is waiting for its own local application to close the socket.",
    "category": "TCP States",
    "difficulty": "hard",
    "relatedTopicId": "networks_routing-and-switching",
    "explanation": "Many sockets stuck in CLOSE_WAIT typically indicate a connection leak where application code forgets to close sockets.",
    "tags": [
      "tcp-states",
      "time-wait",
      "close-wait"
    ]
  },
  {
    "id": "net_fc_4",
    "subject": "Networks",
    "front": "What is a CORS Preflight request?",
    "back": "An automated HTTP OPTIONS request sent by browsers before complex cross-origin requests to check allowed origins, methods, and headers.",
    "category": "Web Security",
    "difficulty": "medium",
    "relatedTopicId": "networks_http-and-tls",
    "explanation": "Custom headers (like Authorization) or non-simple methods trigger an OPTIONS preflight check.",
    "tags": [
      "cors",
      "preflight",
      "http"
    ]
  },
  {
    "id": "net_fc_5",
    "subject": "Networks",
    "front": "How many usable hosts exist in a /24 IPv4 subnet?",
    "back": "254 usable hosts. (32 - 24 = 8 host bits. 2^8 = 256. Subtract 2 for network address .0 and broadcast address .255 = 254).",
    "category": "Subnetting",
    "difficulty": "medium",
    "relatedTopicId": "networks_routing-and-switching",
    "explanation": "Cloud VPCs (like AWS) often reserve 5 IP addresses per subnet rather than 2.",
    "tags": [
      "cidr",
      "subnetting",
      "ipv4"
    ]
  },
  {
    "id": "web_fc_1",
    "subject": "WebDev",
    "front": "What are Microtasks vs Macrotasks in the JavaScript Event Loop?",
    "back": "• Microtasks: Promises (.then/.catch), queueMicrotask, MutationObserver. Drained completely until empty before any new macrotask.\n• Macrotasks: setTimeout, setInterval, setImmediate, I/O callbacks.",
    "category": "JavaScript",
    "difficulty": "medium",
    "relatedTopicId": "webdev_frontend-architecture",
    "explanation": "Infinite recursive Promise chains starve macrotasks and freeze UI rendering.",
    "tags": [
      "event-loop",
      "microtasks",
      "javascript"
    ]
  },
  {
    "id": "web_fc_2",
    "subject": "WebDev",
    "front": "What is the difference between XSS and CSRF?",
    "back": "• XSS (Cross-Site Scripting): Attacker executes malicious JavaScript inside the victim's browser.\n• CSRF (Cross-Site Request Forgery): Malicious site tricks victim's browser into sending authenticated requests using ambient session cookies.",
    "category": "Security",
    "difficulty": "medium",
    "relatedTopicId": "webdev_web-security",
    "explanation": "HttpOnly cookies protect tokens from XSS reading; CSRF tokens + SameSite prevent cross-origin forged submissions.",
    "tags": [
      "xss",
      "csrf",
      "security"
    ]
  },
  {
    "id": "web_fc_3",
    "subject": "WebDev",
    "front": "What are the 3 values for the SameSite cookie attribute?",
    "back": "• Strict: Cookie never sent in cross-site requests (even following links).\n• Lax: Cookie sent on top-level GET navigations (default in modern browsers).\n• None: Cookie sent with all cross-site requests (requires Secure/HTTPS flag).",
    "category": "Security",
    "difficulty": "medium",
    "relatedTopicId": "webdev_authentication-and-sessions",
    "explanation": "Cross-origin SPA + separate API domain requires SameSite=None; Secure over HTTPS.",
    "tags": [
      "cookies",
      "samesite",
      "auth"
    ]
  },
  {
    "id": "web_fc_4",
    "subject": "WebDev",
    "front": "What is the Critical Rendering Path?",
    "back": "The sequence of steps browsers take to convert HTML/CSS/JS into pixels: DOM Tree -> CSSOM Tree -> Render Tree -> Layout (Reflow) -> Paint -> Composite.",
    "category": "Browser Performance",
    "difficulty": "hard",
    "relatedTopicId": "webdev_caching-and-cdns",
    "explanation": "Render-blocking CSS and synchronous scripts delay First Contentful Paint on the critical rendering path.",
    "tags": [
      "crp",
      "browser",
      "performance"
    ]
  },
  {
    "id": "web_fc_5",
    "subject": "WebDev",
    "front": "What are Over-fetching and Under-fetching in REST APIs?",
    "back": "• Over-fetching: Receiving unwanted excess data fields in API response.\n• Under-fetching: Endpoint returns too little data, requiring multiple sequential N+1 network requests (solved by GraphQL).",
    "category": "API Design",
    "difficulty": "easy",
    "relatedTopicId": "webdev_rest-and-graphql",
    "explanation": "GraphQL avoids N+1 over HTTP but introduces backend DataLoader requirements to avoid DB N+1 queries.",
    "tags": [
      "rest",
      "graphql",
      "api-design"
    ]
  },
  {
    "id": "fc_8",
    "subject": "Linux",
    "front": "What do file permission digits 754 represent in Linux chmod?",
    "back": "• 7 (Owner): Read (4) + Write (2) + Execute (1) = rwx\n• 5 (Group): Read (4) + Execute (1) = r-x\n• 4 (Others): Read (4) = r--",
    "category": "Permissions",
    "difficulty": "easy",
    "relatedTopicId": "linux_permissions-and-file-management",
    "explanation": "Executable bit (x) on a directory allows traversing into it (`cd`), whereas on a file it allows executing it.",
    "tags": [
      "chmod",
      "permissions",
      "linux"
    ]
  },
  {
    "id": "linux_fc_2",
    "subject": "Linux",
    "front": "What is the difference between SIGTERM (15) and SIGKILL (9)?",
    "back": "• SIGTERM (15): Graceful termination request. Can be caught, allowing the process to close DB connections and cleanup.\n• SIGKILL (9): Uncatchable immediate kill enforced by the kernel.",
    "category": "Process Signals",
    "difficulty": "easy",
    "relatedTopicId": "linux_process-and-system-monitoring",
    "explanation": "Kubernetes sends SIGTERM first and waits for terminationGracePeriodSeconds before sending SIGKILL.",
    "tags": [
      "signals",
      "sigterm",
      "sigkill"
    ]
  },
  {
    "id": "linux_fc_3",
    "subject": "Linux",
    "front": "What is the difference between a Hard Link and a Soft Link (Symlink)?",
    "back": "• Hard Link: Points directly to existing Inode. Same file permissions/ID. Survives deletion of original file.\n• Soft Link: Separate file containing the text path to target file. Breaks if target file is deleted.",
    "category": "Filesystems",
    "difficulty": "medium",
    "relatedTopicId": "linux_permissions-and-file-management",
    "explanation": "Hard links increment the inode link count (`stat`); data blocks are freed only when link count and open FDs hit zero.",
    "tags": [
      "inode",
      "symlinks",
      "hardlinks"
    ]
  },
  {
    "id": "linux_fc_4",
    "subject": "Linux",
    "front": "What is the OOM Killer in Linux?",
    "back": "Out-Of-Memory Killer is an emergency kernel mechanism that calculates an oom_score for running processes when RAM+swap are exhausted and terminates the highest-scoring process with SIGKILL.",
    "category": "Memory",
    "difficulty": "hard",
    "relatedTopicId": "linux_process-and-system-monitoring",
    "explanation": "Check `dmesg -T | grep -i oom` to verify if critical services were terminated by the kernel OOM killer.",
    "tags": [
      "oom-killer",
      "memory",
      "kernel"
    ]
  },
  {
    "id": "linux_fc_5",
    "subject": "Linux",
    "front": "What does `2>&1` mean in shell redirection?",
    "back": "It redirects standard error (file descriptor 2) into wherever standard output (file descriptor 1) is currently directed.",
    "category": "Shell Redirection",
    "difficulty": "medium",
    "relatedTopicId": "linux_shell-scripting-and-automation",
    "explanation": "Order matters: `> file.log 2>&1` sends both stdout and stderr to file.log; `2>&1 > file.log` does not.",
    "tags": [
      "bash",
      "redirection",
      "stderr"
    ]
  },
  {
    "id": "aws_fc_1",
    "subject": "AWS",
    "front": "What is the difference between an IAM User and an IAM Role?",
    "back": "• IAM User: Permanent long-term credentials (password, access key ID + secret) for human users.\n• IAM Role: Temporary security credentials obtained via AWS STS with automatic rotation, intended for EC2/Lambda services.",
    "category": "IAM",
    "difficulty": "easy",
    "relatedTopicId": "aws_iam-and-security",
    "explanation": "Always prefer IAM Roles attached to instances or OIDC federation over hardcoded long-lived access keys.",
    "tags": [
      "iam",
      "sts",
      "security"
    ]
  },
  {
    "id": "aws_fc_2",
    "subject": "AWS",
    "front": "What is the difference between S3 Standard and S3 Glacier Deep Archive?",
    "back": "• S3 Standard: Low latency, 11 9s durability, designed for active frequent access.\n• Glacier Deep Archive: Lowest cost storage in AWS (approx $0.00099/GB/mo) with retrieval times between 12-48 hours.",
    "category": "S3 Storage",
    "difficulty": "easy",
    "relatedTopicId": "aws_storage-s3-ebs",
    "explanation": "S3 Lifecycle policies automate transitioning infrequent data to Glacier tiers to optimize cloud spend.",
    "tags": [
      "s3",
      "glacier",
      "lifecycle"
    ]
  },
  {
    "id": "aws_fc_3",
    "subject": "AWS",
    "front": "What is the role of a NAT Gateway in an AWS VPC?",
    "back": "Enables EC2 instances in a private subnet to make outbound connections to the internet (e.g. for OS patches) without allowing incoming internet traffic to reach them directly.",
    "category": "VPC Networking",
    "difficulty": "medium",
    "relatedTopicId": "aws_networking-vpc",
    "explanation": "Unlike an Internet Gateway, a NAT Gateway is placed in a public subnet and has its own Elastic IP.",
    "tags": [
      "vpc",
      "nat-gateway",
      "subnets"
    ]
  },
  {
    "id": "aws_fc_4",
    "subject": "AWS",
    "front": "What is the difference between Security Groups and Network ACLs (NACLs)?",
    "back": "• Security Group: Stateful virtual firewall at instance ENI level (inbound response automatically allowed out).\n• NACL: Stateless subnet-level firewall evaluating numbered rules in order.",
    "category": "VPC Security",
    "difficulty": "medium",
    "relatedTopicId": "aws_iam-and-security",
    "explanation": "Security Groups support allow rules only; NACLs support explicit Deny rules against malicious IPs.",
    "tags": [
      "security-group",
      "nacl",
      "firewall"
    ]
  },
  {
    "id": "aws_fc_5",
    "subject": "AWS",
    "front": "What is an AWS Lambda Cold Start?",
    "back": "The initialization latency incurred when Lambda spins up a brand-new execution environment container, downloads code, and initializes runtime before executing your handler.",
    "category": "Serverless",
    "difficulty": "medium",
    "relatedTopicId": "aws_compute-ec2-lambda",
    "explanation": "Provisioned Concurrency and SnapStart eliminate cold start latency for SLA-sensitive endpoints.",
    "tags": [
      "lambda",
      "cold-start",
      "serverless"
    ]
  },
  {
    "id": "devops_fc_1",
    "subject": "DevOps",
    "front": "What is Continuous Delivery vs Continuous Deployment?",
    "back": "• Continuous Delivery: Code is automatically tested and packaged into deployable artifacts; production deployment requires a manual approval trigger.\n• Continuous Deployment: Every commit that passes automated pipeline tests is deployed directly to production with zero human intervention.",
    "category": "CI/CD",
    "difficulty": "easy",
    "relatedTopicId": "devops_cicd-pipelines",
    "explanation": "Strong automated canary analysis and rollback gates make Continuous Deployment safe at scale.",
    "tags": [
      "ci-cd",
      "delivery",
      "deployment"
    ]
  },
  {
    "id": "devops_fc_2",
    "subject": "DevOps",
    "front": "What is a Canary Deployment?",
    "back": "Routing a small percentage of real production traffic (e.g., 2% -> 10% -> 100%) to a new release while monitoring error rates to limit the blast radius of unexpected regressions.",
    "category": "Deployments",
    "difficulty": "medium",
    "relatedTopicId": "devops_deployment-strategies",
    "explanation": "Combine canary routing with automated error-rate and latency SLO checks before shifting 100% traffic.",
    "tags": [
      "canary",
      "rollout",
      "deployment"
    ]
  },
  {
    "id": "devops_fc_3",
    "subject": "DevOps",
    "front": "What is Configuration Drift in infrastructure?",
    "back": "The gradual accumulation of undocumented manual changes made to live servers, causing development, staging, and production environments to diverge.",
    "category": "Infrastructure",
    "difficulty": "medium",
    "relatedTopicId": "devops_gitops-argocd",
    "explanation": "GitOps controllers like ArgoCD continuously reconcile cluster state back to Git manifests when drift occurs.",
    "tags": [
      "drift",
      "gitops",
      "iac"
    ]
  },
  {
    "id": "devops_fc_4",
    "subject": "DevOps",
    "front": "What is Immutable Infrastructure?",
    "back": "Servers are never modified in-place. If changes or security patches are needed, an entirely new machine image or container is built, tested, deployed, and the old server terminated.",
    "category": "IaC",
    "difficulty": "medium",
    "relatedTopicId": "devops_docker-essentials",
    "explanation": "Eliminates \"snowflake servers\" and ensures identical artifacts move from staging to production.",
    "tags": [
      "immutable",
      "containers",
      "iac"
    ]
  },
  {
    "id": "devops_fc_5",
    "subject": "DevOps",
    "front": "What are the 4 DORA engineering metrics?",
    "back": "1. Deployment Frequency\n2. Lead Time for Changes\n3. Change Failure Rate\n4. Mean Time to Recovery (MTTR)",
    "category": "SRE",
    "difficulty": "easy",
    "relatedTopicId": "devops_sre-dora-metrics",
    "explanation": "DORA metrics pair throughput (Deployment Frequency, Lead Time) with stability (CFR, MTTR).",
    "tags": [
      "dora",
      "sre",
      "metrics"
    ]
  },
  {
    "id": "doc_fc_1",
    "subject": "Docker",
    "front": "What Linux kernel mechanisms make Docker containers possible?",
    "back": "• Namespaces: Provide process, network, filesystem, and user isolation.\n• cgroups (Control Groups): Enforce CPU, memory, and I/O resource limits.",
    "category": "Architecture",
    "difficulty": "medium",
    "relatedTopicId": "docker_docker-architecture",
    "explanation": "Containers share the host Linux kernel while isolating process trees, networks, and CPU/RAM quotas.",
    "tags": [
      "namespaces",
      "cgroups",
      "linux"
    ]
  },
  {
    "id": "doc_fc_2",
    "subject": "Docker",
    "front": "What is a Multi-Stage Dockerfile build?",
    "back": "Using multiple FROM statements to separate the heavy compilation/build environment from the final slim runtime image (copying only the compiled binary to shrink image size).",
    "category": "Dockerfile",
    "difficulty": "easy",
    "relatedTopicId": "docker_dockerfile-best-practices",
    "explanation": "Pairing multi-stage builds with distroless or Alpine base images dramatically reduces CVE attack surface.",
    "tags": [
      "multi-stage",
      "dockerfile",
      "image-size"
    ]
  },
  {
    "id": "doc_fc_3",
    "subject": "Docker",
    "front": "How does Docker Layer Caching work?",
    "back": "Each line in a Dockerfile creates an immutable layer. Docker reuses cached layers unless the instruction or files copied in that step have changed, in which case all subsequent layers are invalidated.",
    "category": "Optimization",
    "difficulty": "easy",
    "relatedTopicId": "docker_dockerfile-best-practices",
    "explanation": "Copy package.json and run npm ci BEFORE copying frequently changing source code to preserve dependency cache.",
    "tags": [
      "caching",
      "layers",
      "dockerfile"
    ]
  },
  {
    "id": "doc_fc_4",
    "subject": "Docker",
    "front": "What is the difference between Docker Volumes and Bind Mounts?",
    "back": "• Volumes: Managed by Docker in host storage (/var/lib/docker/volumes/). Best practice for database persistence.\n• Bind Mounts: Map arbitrary host file paths directly into the container.",
    "category": "Storage",
    "difficulty": "easy",
    "relatedTopicId": "docker_volumes-and-storage",
    "explanation": "Bind mounts are great for local hot-reload development; named volumes are preferred for production persistence.",
    "tags": [
      "volumes",
      "bind-mounts",
      "persistence"
    ]
  },
  {
    "id": "doc_fc_5",
    "subject": "Docker",
    "front": "What is the difference between ENTRYPOINT and CMD?",
    "back": "• ENTRYPOINT: Sets the fixed executable command.\n• CMD: Sets default arguments for ENTRYPOINT that can be overridden by arguments passed to `docker run`.",
    "category": "Dockerfile",
    "difficulty": "medium",
    "relatedTopicId": "docker_dockerfile-best-practices",
    "explanation": "Always use JSON exec form (`[\"node\", \"server.js\"]`) so PID 1 receives SIGTERM directly without shell wrapping.",
    "tags": [
      "entrypoint",
      "cmd",
      "dockerfile"
    ]
  },
  {
    "id": "k8s_fc_1",
    "subject": "Kubernetes",
    "front": "What is etcd in a Kubernetes cluster?",
    "back": "The consistent, highly available distributed key-value store implementing Raft consensus that holds all cluster state, object manifests, and metadata.",
    "category": "Control Plane",
    "difficulty": "medium",
    "relatedTopicId": "kubernetes_architecture-and-control-plane",
    "explanation": "Periodic etcd snapshots are critical for disaster recovery because etcd holds the entire cluster source of truth.",
    "tags": [
      "etcd",
      "raft",
      "control-plane"
    ]
  },
  {
    "id": "k8s_fc_2",
    "subject": "Kubernetes",
    "front": "What is the difference between Liveness and Readiness probes?",
    "back": "• Liveness: If failed, kubelet kills and restarts the container.\n• Readiness: If failed, the pod is removed from Service traffic endpoints (not restarted).",
    "category": "Health Checks",
    "difficulty": "easy",
    "relatedTopicId": "kubernetes_pods-deployments-services",
    "explanation": "Startup probes protect slow-booting apps from being killed by premature liveness checks.",
    "tags": [
      "liveness",
      "readiness",
      "probes"
    ]
  },
  {
    "id": "k8s_fc_3",
    "subject": "Kubernetes",
    "front": "What is an Ingress Controller?",
    "back": "A Layer 7 reverse proxy (e.g. NGINX) that routes external HTTP/HTTPS traffic to internal cluster Services based on hostnames and URL paths.",
    "category": "Networking",
    "difficulty": "easy",
    "relatedTopicId": "kubernetes_ingress-and-networking",
    "explanation": "Gateway API is evolving alongside Ingress to provide richer role-oriented traffic splitting.",
    "tags": [
      "ingress",
      "networking",
      "l7"
    ]
  },
  {
    "id": "k8s_fc_4",
    "subject": "Kubernetes",
    "front": "What is a Pod in Kubernetes?",
    "back": "The smallest deployable unit in Kubernetes. Encapsulates one or more containers sharing the same network IP, ports, and storage volumes.",
    "category": "Core Concepts",
    "difficulty": "easy",
    "relatedTopicId": "kubernetes_pods-deployments-services",
    "explanation": "Sidecar containers (proxies, log shippers) run inside the same Pod and share localhost + volumes.",
    "tags": [
      "pod",
      "containers",
      "k8s"
    ]
  },
  {
    "id": "k8s_fc_5",
    "subject": "Kubernetes",
    "front": "What does Exit Code 137 mean in Kubernetes pod crashes?",
    "back": "The container was OOMKilled (Out of Memory) by the Linux kernel cgroups because it exceeded its configured memory limit.",
    "category": "Troubleshooting",
    "difficulty": "medium",
    "relatedTopicId": "kubernetes_troubleshooting-and-scaling",
    "explanation": "Exit 137 = 128 + 9 (SIGKILL). Inspect `kubectl describe pod` Last State to confirm OOMKilled.",
    "tags": [
      "oomkilled",
      "exit-137",
      "cgroups"
    ]
  },
  {
    "id": "tf_fc_1",
    "subject": "Terraform",
    "front": "What is the function of the terraform.tfstate file?",
    "back": "It records the mapping between declarative HCL code resources and real-world cloud resource IDs and attributes, and tracks resource dependency graphs.",
    "category": "State Management",
    "difficulty": "easy",
    "relatedTopicId": "terraform_state-management-locking",
    "explanation": "Never commit terraform.tfstate to Git because it frequently stores plaintext secrets and DB passwords.",
    "tags": [
      "tfstate",
      "iac",
      "terraform"
    ]
  },
  {
    "id": "tf_fc_2",
    "subject": "Terraform",
    "front": "Why is DynamoDB used alongside S3 for Terraform backends?",
    "back": "To provide distributed state locking. When terraform plan/apply runs, it locks the state in DynamoDB to prevent teammates from running concurrent conflicting apply operations.",
    "category": "State Locking",
    "difficulty": "medium",
    "relatedTopicId": "terraform_state-management-locking",
    "explanation": "Terraform 1.10+ also supports S3 native lockfiles (`use_lockfile = true`) alongside DynamoDB locking.",
    "tags": [
      "s3",
      "dynamodb",
      "state-locking"
    ]
  },
  {
    "id": "tf_fc_3",
    "subject": "Terraform",
    "front": "What does `terraform plan` do?",
    "back": "Refreshes state against cloud APIs, compares desired HCL code with live state, and shows resources to add (+), change (~), or destroy (-) without executing changes.",
    "category": "Workflow",
    "difficulty": "easy",
    "relatedTopicId": "terraform_iac-fundamentals-hcl",
    "explanation": "Always inspect `terraform plan` carefully for unexpected resource replacements (`-/+`) before applying.",
    "tags": [
      "terraform-plan",
      "workflow",
      "hcl"
    ]
  },
  {
    "id": "tf_fc_4",
    "subject": "Terraform",
    "front": "What is the difference between root module and child module?",
    "back": "• Root module: The primary working directory where terraform commands run.\n• Child module: A parameterized reusable component called via a `module` block in the root module.",
    "category": "Modules",
    "difficulty": "easy",
    "relatedTopicId": "terraform_modules-and-reusability",
    "explanation": "Pin child module versions from registries or Git tags to keep environments deterministic.",
    "tags": [
      "modules",
      "reusability",
      "hcl"
    ]
  },
  {
    "id": "tf_fc_5",
    "subject": "Terraform",
    "front": "What happens when an input variable is marked `sensitive = true`?",
    "back": "Terraform redacts the value in stdout console logs and plan output summaries, preventing credentials from leaking in build logs.",
    "category": "Variables",
    "difficulty": "medium",
    "relatedTopicId": "terraform_best-practices-and-secrets",
    "explanation": "Values marked `sensitive = true` are hidden from CLI output but are STILL stored plaintext inside tfstate.",
    "tags": [
      "secrets",
      "sensitive",
      "security"
    ]
  },
  {
    "id": "sec_fc_1",
    "subject": "DevSecOps",
    "front": "What is the difference between SAST and DAST?",
    "back": "• SAST: White-box static source code analysis without running the app (finds vulnerabilities in code early).\n• DAST: Black-box dynamic testing attacking the running application from outside HTTP endpoints.",
    "category": "Security Testing",
    "difficulty": "easy",
    "relatedTopicId": "devsecops_sast-dast-sca",
    "explanation": "SCA (Software Composition Analysis) complements both by detecting known CVEs in third-party dependencies.",
    "tags": [
      "sast",
      "dast",
      "appsec"
    ]
  },
  {
    "id": "sec_fc_2",
    "subject": "DevSecOps",
    "front": "What is the Pull model in Prometheus monitoring?",
    "back": "Prometheus periodically scrapes (HTTP GET) the `/metrics` endpoint exposed by target applications/exporters, allowing Prometheus to control ingestion rate.",
    "category": "Prometheus",
    "difficulty": "medium",
    "relatedTopicId": "devsecops_prometheus-and-metrics",
    "explanation": "For ephemeral batch jobs that exit before scraping, Prometheus Pushgateway temporarily bridges push metrics.",
    "tags": [
      "prometheus",
      "metrics",
      "monitoring"
    ]
  },
  {
    "id": "sec_fc_3",
    "subject": "DevSecOps",
    "front": "What are the 3 Pillars of Observability?",
    "back": "1. Metrics (aggregated numeric time-series)\n2. Logs (detailed contextual event strings)\n3. Traces (end-to-end request journeys across microservices via Trace IDs)",
    "category": "Observability",
    "difficulty": "easy",
    "relatedTopicId": "devsecops_distributed-tracing",
    "explanation": "OpenTelemetry standardizes instrumentation so traces carry context headers across service boundaries.",
    "tags": [
      "observability",
      "metrics",
      "tracing"
    ]
  },
  {
    "id": "sec_fc_4",
    "subject": "DevSecOps",
    "front": "What is an Error Budget in SRE?",
    "back": "The allowable failure headroom defined as `100% - SLO`. If SLO is 99.9%, the error budget is 0.1% of requests or approx 43 minutes of downtime per month.",
    "category": "SRE",
    "difficulty": "medium",
    "relatedTopicId": "devsecops_prometheus-and-metrics",
    "explanation": "Exhausting the error budget triggers feature freezes in favor of reliability hardening work.",
    "tags": [
      "error-budget",
      "slo",
      "sre"
    ]
  },
  {
    "id": "sec_fc_5",
    "subject": "DevSecOps",
    "front": "What is Shift-Left Security?",
    "back": "Integrating security checks (SAST, secret detection, container scanning) early into developer IDEs and CI pipelines instead of testing only before production release.",
    "category": "DevSecOps Culture",
    "difficulty": "easy",
    "relatedTopicId": "devsecops_sast-dast-sca",
    "explanation": "Pre-commit secret scanning + automated PR vulnerability gates catch leaks before they reach main.",
    "tags": [
      "shift-left",
      "ci-cd",
      "devsecops"
    ]
  },
  {
    "id": "sys_fc_1",
    "subject": "System Design",
    "front": "Why is Consistent Hashing used instead of `hash(key) % N`?",
    "back": "Adding or removing a server in modulo hashing remaps ~100% of keys. Consistent Hashing remaps only `K / N` keys on average, preventing massive database cache stampedes.",
    "category": "Distributed Systems",
    "difficulty": "medium",
    "relatedTopicId": "system-design_consistent-hashing",
    "explanation": "Virtual nodes distribute keys uniformly around the hash ring even across heterogeneous server capacities.",
    "tags": [
      "consistent-hashing",
      "sharding",
      "caching"
    ]
  },
  {
    "id": "sys_fc_2",
    "subject": "System Design",
    "front": "What is the difference between Cache-Aside and Write-Through caching?",
    "back": "• Cache-Aside: App reads from cache; on miss, reads DB, writes to cache. Writes go directly to DB, invalidating cache.\n• Write-Through: App writes to cache, which synchronously writes to DB before confirming.",
    "category": "Caching",
    "difficulty": "medium",
    "relatedTopicId": "system-design_caching-and-redis",
    "explanation": "Write-Back improves write latency by flushing asynchronously to DB, at the cost of small data-loss risk on crash.",
    "tags": [
      "caching",
      "redis",
      "write-through"
    ]
  },
  {
    "id": "sys_fc_3",
    "subject": "System Design",
    "front": "What are the 3 states of a Circuit Breaker?",
    "back": "1. Closed: Normal operation, requests pass through.\n2. Open: High failure rate trips circuit; requests fail immediately with fallback without calling dependency.\n3. Half-Open: Trial requests sent to test if dependency recovered.",
    "category": "Resilience",
    "difficulty": "medium",
    "relatedTopicId": "system-design_rate-limiting-and-circuit-breakers",
    "explanation": "Prevents cascading thread-pool exhaustion across upstream callers when a downstream service hangs.",
    "tags": [
      "circuit-breaker",
      "resilience",
      "microservices"
    ]
  },
  {
    "id": "sys_fc_4",
    "subject": "System Design",
    "front": "How does Kafka differ from RabbitMQ regarding consumed messages?",
    "back": "RabbitMQ deletes messages once acknowledged by consumers. Kafka retains messages on an immutable disk log for days, allowing consumers to replay historical events.",
    "category": "Message Brokers",
    "difficulty": "medium",
    "relatedTopicId": "system-design_message-brokers-kafka",
    "explanation": "Consumer offsets in Kafka allow independent consumer groups to read the same topic at different speeds.",
    "tags": [
      "kafka",
      "rabbitmq",
      "messaging"
    ]
  },
  {
    "id": "sys_fc_5",
    "subject": "System Design",
    "front": "What is the Token Bucket rate limiting algorithm?",
    "back": "Tokens are added to a bucket at a fixed rate up to a max capacity. Each request consumes 1 token. Allows traffic bursts up to capacity while enforcing average rate limits.",
    "category": "Rate Limiting",
    "difficulty": "medium",
    "relatedTopicId": "system-design_rate-limiting-and-circuit-breakers",
    "explanation": "Leaky Bucket smooths bursts into constant output flow, while Token Bucket permits controlled short bursts.",
    "tags": [
      "rate-limiting",
      "token-bucket",
      "api"
    ]
  },
  {
    "id": "ai_fc_1",
    "subject": "Artificial Intelligence",
    "front": "What are the four components of the PEAS agent framework?",
    "back": "• Performance Measure: Objective metric of success\n• Environment: External context the agent operates in\n• Actuators: Mechanisms used to perform actions\n• Sensors: Inputs used to perceive the environment",
    "category": "Agent Foundations",
    "difficulty": "easy",
    "relatedTopicId": "ai_intelligent-agents-and-search",
    "explanation": "Focuses on Agent Foundations. Review the connected Artificial Intelligence guide for derivations and production trade-offs.",
    "tags": [
      "artificial-intelligence",
      "agent-foundations"
    ]
  },
  {
    "id": "ai_fc_2",
    "subject": "Artificial Intelligence",
    "front": "What is the A* Search evaluation function, and what makes a heuristic admissible?",
    "back": "• f(n) = g(n) + h(n), where g(n) is path cost so far and h(n) is heuristic estimate to goal.\n• Admissibility: h(n) never overestimates the true cost to reach the goal (0 <= h(n) <= h*(n)). Guarantees optimal path in tree search.",
    "category": "Search Algorithms",
    "difficulty": "medium",
    "relatedTopicId": "ai_intelligent-agents-and-search",
    "explanation": "Focuses on Search Algorithms. Review the connected Artificial Intelligence guide for derivations and production trade-offs.",
    "tags": [
      "artificial-intelligence",
      "search-algorithms"
    ]
  },
  {
    "id": "ai_fc_3",
    "subject": "Artificial Intelligence",
    "front": "What is the pruning condition in Alpha-Beta adversarial search?",
    "back": "Prune when α >= β.\n• α: Best score MAX is guaranteed along path (initially -∞).\n• β: Best score MIN is guaranteed along path (initially +∞).",
    "category": "Adversarial Search",
    "difficulty": "medium",
    "relatedTopicId": "ai_adversarial-search-minimax-and-mcts",
    "explanation": "Focuses on Adversarial Search. Review the connected Artificial Intelligence guide for derivations and production trade-offs.",
    "tags": [
      "artificial-intelligence",
      "adversarial-search"
    ]
  },
  {
    "id": "ai_fc_4",
    "subject": "Artificial Intelligence",
    "front": "What does the AC-3 algorithm do in Constraint Satisfaction Problems?",
    "back": "Enforces Arc Consistency on binary constraints. For every pair (Xi, Xj), it prunes values from Domain(Xi) that have no satisfying match in Domain(Xj), reducing the search space before backtracking.",
    "category": "Constraint Satisfaction",
    "difficulty": "medium",
    "relatedTopicId": "ai_constraint-satisfaction-problems-and-backtracking",
    "explanation": "Focuses on Constraint Satisfaction. Review the connected Artificial Intelligence guide for derivations and production trade-offs.",
    "tags": [
      "artificial-intelligence",
      "constraint-satisfaction"
    ]
  },
  {
    "id": "ai_fc_5",
    "subject": "Artificial Intelligence",
    "front": "How does Simulated Annealing escape local optima?",
    "back": "It accepts worse moves probabilistically with probability P = exp(ΔE / T). High initial temperature T promotes broad exploration; as T cools toward 0, it behaves like greedy hill climbing.",
    "category": "Local Search",
    "difficulty": "medium",
    "relatedTopicId": "ai_intelligent-agents-and-search",
    "explanation": "Focuses on Local Search. Review the connected Artificial Intelligence guide for derivations and production trade-offs.",
    "tags": [
      "artificial-intelligence",
      "local-search"
    ]
  },
  {
    "id": "ai_fc_6",
    "subject": "Artificial Intelligence",
    "front": "What is Resolution Refutation in First-Order Logic?",
    "back": "An automated proof method operating on Conjunctive Normal Form (CNF). Negate the goal sentence, add it to the knowledge base, and resolve complementary literals until deriving the empty clause (contradiction).",
    "category": "Knowledge & Logic",
    "difficulty": "medium",
    "relatedTopicId": "ai_knowledge-representation-and-planning",
    "explanation": "Focuses on Knowledge & Logic. Review the connected Artificial Intelligence guide for derivations and production trade-offs.",
    "tags": [
      "artificial-intelligence",
      "knowledge-logic"
    ]
  },
  {
    "id": "ai_fc_7",
    "subject": "Artificial Intelligence",
    "front": "What are the three components of a PDDL / STRIPS planning action?",
    "back": "1. Preconditions: Fluents that must be TRUE to execute action.\n2. Add Effects: Fluents made TRUE by the action.\n3. Delete Effects: Fluents made FALSE by the action.",
    "category": "Automated Planning",
    "difficulty": "medium",
    "relatedTopicId": "ai_knowledge-representation-and-planning",
    "explanation": "Focuses on Automated Planning. Review the connected Artificial Intelligence guide for derivations and production trade-offs.",
    "tags": [
      "artificial-intelligence",
      "automated-planning"
    ]
  },
  {
    "id": "ai_fc_8",
    "subject": "Artificial Intelligence",
    "front": "What is the difference between Forward Chaining and Backward Chaining?",
    "back": "• Forward Chaining: Data-driven. Starts with known facts and fires rules to deduce new conclusions.\n• Backward Chaining: Goal-driven. Starts with hypothesis and searches backwards to find supporting rules.",
    "category": "Expert Systems",
    "difficulty": "medium",
    "relatedTopicId": "ai_knowledge-representation-and-planning",
    "explanation": "Focuses on Expert Systems. Review the connected Artificial Intelligence guide for derivations and production trade-offs.",
    "tags": [
      "artificial-intelligence",
      "expert-systems"
    ]
  },
  {
    "id": "ai_fc_9",
    "subject": "Artificial Intelligence",
    "front": "State the Bellman Optimality Equation for state value V*(s).",
    "back": "V*(s) = max_a Σ_{s'} P(s' | s, a) [ R(s, a, s') + γ V*(s') ]\nBalances immediate reward with discounted future return γ.",
    "category": "Markov Decision Processes",
    "difficulty": "hard",
    "relatedTopicId": "ai_probabilistic-reasoning-and-bayesian-networks",
    "explanation": "Focuses on Markov Decision Processes. Review the connected Artificial Intelligence guide for derivations and production trade-offs.",
    "tags": [
      "artificial-intelligence",
      "markov-decision-processes"
    ]
  },
  {
    "id": "ai_fc_10",
    "subject": "Artificial Intelligence",
    "front": "In a Bayesian Network, what happens at a Collider node (A -> B <- C) when B is observed?",
    "back": "Observing the collider B (or its descendants) makes previously independent parents A and C conditionally DEPENDENT (the \"explaining away\" effect).",
    "category": "Probabilistic Reasoning",
    "difficulty": "hard",
    "relatedTopicId": "ai_probabilistic-reasoning-and-bayesian-networks",
    "explanation": "Focuses on Probabilistic Reasoning. Review the connected Artificial Intelligence guide for derivations and production trade-offs.",
    "tags": [
      "artificial-intelligence",
      "probabilistic-reasoning"
    ]
  },
  {
    "id": "ai_fc_11",
    "subject": "Artificial Intelligence",
    "front": "What is the MRV heuristic in CSP backtracking search?",
    "back": "Minimum Remaining Values (\"Fail-First\"). Chooses the unassigned variable with the fewest legal values left in its domain, pruning branches that are doomed to fail early.",
    "category": "Constraint Satisfaction",
    "difficulty": "medium",
    "relatedTopicId": "ai_constraint-satisfaction-problems-and-backtracking",
    "explanation": "Focuses on Constraint Satisfaction. Review the connected Artificial Intelligence guide for derivations and production trade-offs.",
    "tags": [
      "artificial-intelligence",
      "constraint-satisfaction"
    ]
  },
  {
    "id": "ai_fc_12",
    "subject": "Artificial Intelligence",
    "front": "What is a Nash Equilibrium in multi-agent game theory?",
    "back": "A profile of strategies where no player has an incentive to unilaterally deviate while other players maintain their chosen strategies.",
    "category": "Game Theory",
    "difficulty": "medium",
    "relatedTopicId": "ai_adversarial-search-minimax-and-mcts",
    "explanation": "Focuses on Game Theory. Review the connected Artificial Intelligence guide for derivations and production trade-offs.",
    "tags": [
      "artificial-intelligence",
      "game-theory"
    ]
  },
  {
    "id": "ai_fc_13",
    "subject": "Artificial Intelligence",
    "front": "What is the difference between Demographic Parity and Equalized Odds in AI ethics?",
    "back": "• Demographic Parity: Acceptance rates are equal across protected groups P(Ŷ=1 | A=0) = P(Ŷ=1 | A=1).\n• Equalized Odds: True positive and false positive rates are equal across groups conditioning on true outcome Y.",
    "category": "AI Ethics",
    "difficulty": "easy",
    "relatedTopicId": "ai_intelligent-agents-and-search",
    "explanation": "Focuses on AI Ethics. Review the connected Artificial Intelligence guide for derivations and production trade-offs.",
    "tags": [
      "artificial-intelligence",
      "ai-ethics"
    ]
  },
  {
    "id": "ai_fc_14",
    "subject": "Artificial Intelligence",
    "front": "Why is Iterative Deepening DFS (IDDFS) optimal for large unweighted search spaces?",
    "back": "Combines the linear memory efficiency of DFS (O(bd)) with the completeness and shallow-path optimality of BFS (O(b^d)), with minimal overhead on repeated early levels.",
    "category": "Search Algorithms",
    "difficulty": "medium",
    "relatedTopicId": "ai_intelligent-agents-and-search",
    "explanation": "Focuses on Search Algorithms. Review the connected Artificial Intelligence guide for derivations and production trade-offs.",
    "tags": [
      "artificial-intelligence",
      "search-algorithms"
    ]
  },
  {
    "id": "ai_fc_15",
    "subject": "Artificial Intelligence",
    "front": "What is the Frame Problem in classical AI?",
    "back": "The computational challenge of representing everything that DOES NOT change when an action occurs without enumerating millions of non-effects in logical state representations.",
    "category": "Knowledge Representation",
    "difficulty": "hard",
    "relatedTopicId": "ai_knowledge-representation-and-planning",
    "explanation": "Focuses on Knowledge Representation. Review the connected Artificial Intelligence guide for derivations and production trade-offs.",
    "tags": [
      "artificial-intelligence",
      "knowledge-representation"
    ]
  },
  {
    "id": "ml_fc_1",
    "subject": "Machine Learning",
    "front": "What is the Bias-Variance Decomposition formula for MSE?",
    "back": "MSE(x) = Bias[f̂(x)]² + Var(f̂(x)) + σ²\n• High Bias: Underfitting (model too simple)\n• High Variance: Overfitting (model too sensitive to training noise)\n• σ²: Irreducible noise",
    "category": "Core Theory",
    "difficulty": "easy",
    "relatedTopicId": "ml_model-evaluation-bias-variance-and-cross-validation",
    "explanation": "Focuses on Core Theory. Review the connected Machine Learning guide for derivations and production trade-offs.",
    "tags": [
      "machine-learning",
      "core-theory"
    ]
  },
  {
    "id": "ml_fc_2",
    "subject": "Machine Learning",
    "front": "Why does L1 Lasso regularization produce sparse models while L2 Ridge does not?",
    "back": "• L1 has diamond-shaped constraints with sharp corners at axes (w_i=0), forcing coefficients to exactly 0.\n• L2 has spherical circular constraints, shrinking weights toward zero proportionally without setting them to 0.",
    "category": "Regularization",
    "difficulty": "hard",
    "relatedTopicId": "ml_supervised-learning-and-regression",
    "explanation": "Focuses on Regularization. Review the connected Machine Learning guide for derivations and production trade-offs.",
    "tags": [
      "machine-learning",
      "regularization"
    ]
  },
  {
    "id": "ml_fc_3",
    "subject": "Machine Learning",
    "front": "When should PR-AUC be chosen over ROC-AUC?",
    "back": "In severe class imbalance (e.g. fraud < 0.5%). ROC-AUC uses False Positive Rate which includes True Negatives, masking huge false positive spikes. PR-AUC focuses exclusively on the minority positive class.",
    "category": "Evaluation Metrics",
    "difficulty": "easy",
    "relatedTopicId": "ml_model-evaluation-bias-variance-and-cross-validation",
    "explanation": "Focuses on Evaluation Metrics. Review the connected Machine Learning guide for derivations and production trade-offs.",
    "tags": [
      "machine-learning",
      "evaluation-metrics"
    ]
  },
  {
    "id": "ml_fc_4",
    "subject": "Machine Learning",
    "front": "What is the core difference between Random Forests (Bagging) and XGBoost (Boosting)?",
    "back": "• Random Forest: Trains independent deep trees in parallel on bootstrap samples, reducing VARIANCE.\n• XGBoost: Trains shallow trees sequentially to fit the negative gradients of previous trees, reducing BIAS.",
    "category": "Ensemble Learning",
    "difficulty": "hard",
    "relatedTopicId": "ml_trees-ensembles-and-clustering",
    "explanation": "Focuses on Ensemble Learning. Review the connected Machine Learning guide for derivations and production trade-offs.",
    "tags": [
      "machine-learning",
      "ensemble-learning"
    ]
  },
  {
    "id": "ml_fc_5",
    "subject": "Machine Learning",
    "front": "What is the Kernel Trick in Support Vector Machines (SVM)?",
    "back": "Computes inner products in high-dimensional feature space directly in input space K(x, z) = ⟨Φ(x), Φ(z)⟩ without explicitly computing high-dimensional coordinates Φ(x).",
    "category": "Support Vector Machines",
    "difficulty": "hard",
    "relatedTopicId": "ml_support-vector-machines-and-kernel-methods",
    "explanation": "Focuses on Support Vector Machines. Review the connected Machine Learning guide for derivations and production trade-offs.",
    "tags": [
      "machine-learning",
      "support-vector-machines"
    ]
  },
  {
    "id": "ml_fc_6",
    "subject": "Machine Learning",
    "front": "How does K-Means++ improve centroid initialization over standard K-Means?",
    "back": "Picks the first centroid randomly, then chooses subsequent centroids with probability proportional to their squared distance D(x)² from the closest existing centroid, ensuring O(log k) competitive optimality.",
    "category": "Clustering",
    "difficulty": "medium",
    "relatedTopicId": "ml_trees-ensembles-and-clustering",
    "explanation": "Focuses on Clustering. Review the connected Machine Learning guide for derivations and production trade-offs.",
    "tags": [
      "machine-learning",
      "clustering"
    ]
  },
  {
    "id": "ml_fc_7",
    "subject": "Machine Learning",
    "front": "Why must features be standardized before applying PCA?",
    "back": "PCA projects along directions of maximum variance. Features with large numerical scales will dominate covariance calculations regardless of informational value.",
    "category": "Dimensionality Reduction",
    "difficulty": "medium",
    "relatedTopicId": "ml_dimensionality-reduction-and-feature-engineering",
    "explanation": "Focuses on Dimensionality Reduction. Review the connected Machine Learning guide for derivations and production trade-offs.",
    "tags": [
      "machine-learning",
      "dimensionality-reduction"
    ]
  },
  {
    "id": "ml_fc_8",
    "subject": "Machine Learning",
    "front": "How does SMOTE generate synthetic minority samples?",
    "back": "For a minority instance, it finds its k-nearest minority neighbors and synthesizes new points along the connecting line segment: x_new = x_i + λ * (x_neighbor - x_i) where λ ∈ [0, 1].",
    "category": "Class Imbalance",
    "difficulty": "medium",
    "relatedTopicId": "ml_model-evaluation-bias-variance-and-cross-validation",
    "explanation": "Focuses on Class Imbalance. Review the connected Machine Learning guide for derivations and production trade-offs.",
    "tags": [
      "machine-learning",
      "class-imbalance"
    ]
  },
  {
    "id": "ml_fc_9",
    "subject": "Machine Learning",
    "front": "What is Target Leakage in target encoding, and how is it prevented?",
    "back": "Using the ground-truth target label to calculate categorical means leaks labels into training features. Prevented via Out-Of-Fold (OOF) encoding, smoothing priors, and adding noise.",
    "category": "Feature Engineering",
    "difficulty": "medium",
    "relatedTopicId": "ml_dimensionality-reduction-and-feature-engineering",
    "explanation": "Focuses on Feature Engineering. Review the connected Machine Learning guide for derivations and production trade-offs.",
    "tags": [
      "machine-learning",
      "feature-engineering"
    ]
  },
  {
    "id": "ml_fc_10",
    "subject": "Machine Learning",
    "front": "Why is standard K-Fold invalid for time-series data, and what is the fix?",
    "back": "Standard K-Fold randomly shuffles data, leaking future observations into past training folds. Fix: Use TimeSeriesSplit (rolling/expanding window forward splits).",
    "category": "Cross-Validation",
    "difficulty": "medium",
    "relatedTopicId": "ml_model-evaluation-bias-variance-and-cross-validation",
    "explanation": "Focuses on Cross-Validation. Review the connected Machine Learning guide for derivations and production trade-offs.",
    "tags": [
      "machine-learning",
      "cross-validation"
    ]
  },
  {
    "id": "ml_fc_11",
    "subject": "Machine Learning",
    "front": "Compare Gini Impurity and Entropy in decision trees.",
    "back": "• Gini: 1 - Σ p_i² (computationally faster, no logarithms)\n• Entropy: -Σ p_i log2(p_i) (penalizes mixed classes slightly more)\nBoth yield nearly identical trees in practice.",
    "category": "Decision Trees",
    "difficulty": "medium",
    "relatedTopicId": "ml_trees-ensembles-and-clustering",
    "explanation": "Focuses on Decision Trees. Review the connected Machine Learning guide for derivations and production trade-offs.",
    "tags": [
      "machine-learning",
      "decision-trees"
    ]
  },
  {
    "id": "ml_fc_12",
    "subject": "Machine Learning",
    "front": "How does DBSCAN classify data points into three types?",
    "back": "• Core Point: Has >= MinPts within radius ε.\n• Border Point: Within ε of a core point but has < MinPts.\n• Noise: Neither core nor border point (treated as outlier).",
    "category": "Clustering",
    "difficulty": "medium",
    "relatedTopicId": "ml_trees-ensembles-and-clustering",
    "explanation": "Focuses on Clustering. Review the connected Machine Learning guide for derivations and production trade-offs.",
    "tags": [
      "machine-learning",
      "clustering"
    ]
  },
  {
    "id": "ml_fc_13",
    "subject": "Machine Learning",
    "front": "What is the log-odds (logit) formulation in Logistic Regression?",
    "back": "ln(p / (1 - p)) = w^T x\nInverting yields p = 1 / (1 + exp(-w^T x)), squashing unbounded linear outputs into the range (0, 1).",
    "category": "Classification",
    "difficulty": "medium",
    "relatedTopicId": "ml_supervised-learning-and-regression",
    "explanation": "Focuses on Classification. Review the connected Machine Learning guide for derivations and production trade-offs.",
    "tags": [
      "machine-learning",
      "classification"
    ]
  },
  {
    "id": "ml_fc_14",
    "subject": "Machine Learning",
    "front": "What are SHAP values and what does the Efficiency property state?",
    "back": "Game-theoretic feature attribution based on Shapley values. Efficiency ensures feature contributions sum up exactly to the difference between prediction and baseline: f(x) = E[f(x)] + Σ φ_i.",
    "category": "Explainability",
    "difficulty": "hard",
    "relatedTopicId": "ml_model-evaluation-bias-variance-and-cross-validation",
    "explanation": "Focuses on Explainability. Review the connected Machine Learning guide for derivations and production trade-offs.",
    "tags": [
      "machine-learning",
      "explainability"
    ]
  },
  {
    "id": "ml_fc_15",
    "subject": "Machine Learning",
    "front": "What speedup techniques does LightGBM introduce over XGBoost?",
    "back": "1. Histogram Binning (bins continuous features into 256 discrete bins)\n2. GOSS (Gradient-based One-Side Sampling of instances)\n3. Leaf-wise (best-first) tree growth.",
    "category": "Boosting",
    "difficulty": "hard",
    "relatedTopicId": "ml_trees-ensembles-and-clustering",
    "explanation": "Focuses on Boosting. Review the connected Machine Learning guide for derivations and production trade-offs.",
    "tags": [
      "machine-learning",
      "boosting"
    ]
  },
  {
    "id": "ds_fc_1",
    "subject": "Data Science",
    "front": "What does the Central Limit Theorem (CLT) state?",
    "back": "Given independent and identically distributed (i.i.d.) random variables with finite mean μ and variance σ², the sample mean x̄ approaches a Normal distribution N(μ, σ²/n) as sample size n grows (n >= 30).",
    "category": "Inferential Statistics",
    "difficulty": "medium",
    "relatedTopicId": "data-science_probability-distributions-and-statistical-inference",
    "explanation": "Focuses on Inferential Statistics. Review the connected Data Science guide for derivations and production trade-offs.",
    "tags": [
      "data-science",
      "inferential-statistics"
    ]
  },
  {
    "id": "ds_fc_2",
    "subject": "Data Science",
    "front": "What is a p-value and what is p-hacking?",
    "back": "• p-value: Probability of obtaining test results at least as extreme as observed, assuming H0 is true.\n• p-hacking: Running multiple tests on subsets or variables until p < 0.05 without statistical correction.",
    "category": "Hypothesis Testing",
    "difficulty": "medium",
    "relatedTopicId": "data-science_hypothesis-testing-and-experimentation",
    "explanation": "Focuses on Hypothesis Testing. Review the connected Data Science guide for derivations and production trade-offs.",
    "tags": [
      "data-science",
      "hypothesis-testing"
    ]
  },
  {
    "id": "ds_fc_3",
    "subject": "Data Science",
    "front": "What four parameters determine the required sample size in an A/B test?",
    "back": "1. Baseline conversion rate (p1)\n2. Minimum Detectable Effect (MDE / Δ)\n3. Significance level α (Type I error, e.g. 0.05)\n4. Statistical Power 1 - β (Type II error, e.g. 0.80)",
    "category": "Experimentation",
    "difficulty": "medium",
    "relatedTopicId": "data-science_advanced-ab-testing-and-causal-inference",
    "explanation": "Focuses on Experimentation. Review the connected Data Science guide for derivations and production trade-offs.",
    "tags": [
      "data-science",
      "experimentation"
    ]
  },
  {
    "id": "ds_fc_4",
    "subject": "Data Science",
    "front": "What is Sample Ratio Mismatch (SRM) and how is it detected?",
    "back": "When observed traffic splits (e.g. 48,000 vs 52,000) deviate significantly from planned ratios (50:50). Detected using a Chi-Square Goodness-of-Fit test; invalidates experiment results.",
    "category": "A/B Testing",
    "difficulty": "medium",
    "relatedTopicId": "data-science_advanced-ab-testing-and-causal-inference",
    "explanation": "Focuses on A/B Testing. Review the connected Data Science guide for derivations and production trade-offs.",
    "tags": [
      "data-science",
      "ab-testing"
    ]
  },
  {
    "id": "ds_fc_5",
    "subject": "Data Science",
    "front": "What is Simpson’s Paradox?",
    "back": "A statistical phenomenon where a trend observed in aggregate data disappears or completely reverses when the data is separated into subgroups due to confounding variables.",
    "category": "Statistical Pitfalls",
    "difficulty": "hard",
    "relatedTopicId": "data-science_advanced-ab-testing-and-causal-inference",
    "explanation": "Focuses on Statistical Pitfalls. Review the connected Data Science guide for derivations and production trade-offs.",
    "tags": [
      "data-science",
      "statistical-pitfalls"
    ]
  },
  {
    "id": "ds_fc_6",
    "subject": "Data Science",
    "front": "Compare Pearson Correlation and Spearman Rank Correlation.",
    "back": "• Pearson: Evaluates linear relationships between continuous variables; sensitive to outliers.\n• Spearman: Evaluates monotonic relationships using ranked values; robust to non-linearity and outliers.",
    "category": "Correlation",
    "difficulty": "medium",
    "relatedTopicId": "data-science_probability-distributions-and-statistical-inference",
    "explanation": "Focuses on Correlation. Review the connected Data Science guide for derivations and production trade-offs.",
    "tags": [
      "data-science",
      "correlation"
    ]
  },
  {
    "id": "ds_fc_7",
    "subject": "Data Science",
    "front": "What are the Tukey outlier thresholds on a Box Plot?",
    "back": "• IQR = Q3 - Q1\n• Lower Outlier Boundary: Q1 - 1.5 * IQR\n• Upper Outlier Boundary: Q3 + 1.5 * IQR\nPoints outside these fences are plotted as outliers.",
    "category": "Exploratory Data Analysis",
    "difficulty": "easy",
    "relatedTopicId": "data-science_eda-and-statistics",
    "explanation": "Focuses on Exploratory Data Analysis. Review the connected Data Science guide for derivations and production trade-offs.",
    "tags": [
      "data-science",
      "exploratory-data-analysis"
    ]
  },
  {
    "id": "ds_fc_8",
    "subject": "Data Science",
    "front": "What is the difference between MCAR, MAR, and MNAR missing data?",
    "back": "• MCAR: Missing completely at random (deletion is safe).\n• MAR: Missingness depends on observed data (modelable via MICE).\n• MNAR: Missingness depends on the unobserved value itself (e.g. high earners omitting salary).",
    "category": "Data Cleaning",
    "difficulty": "easy",
    "relatedTopicId": "data-science_eda-and-statistics",
    "explanation": "Focuses on Data Cleaning. Review the connected Data Science guide for derivations and production trade-offs.",
    "tags": [
      "data-science",
      "data-cleaning"
    ]
  },
  {
    "id": "ds_fc_9",
    "subject": "Data Science",
    "front": "When should Welch’s t-test be used over Student’s t-test?",
    "back": "When group variances are unequal (heteroscedasticity) or sample sizes differ. Welch’s t-test drops the equal variance assumption and should be the default two-sample test.",
    "category": "Hypothesis Testing",
    "difficulty": "medium",
    "relatedTopicId": "data-science_hypothesis-testing-and-experimentation",
    "explanation": "Focuses on Hypothesis Testing. Review the connected Data Science guide for derivations and production trade-offs.",
    "tags": [
      "data-science",
      "hypothesis-testing"
    ]
  },
  {
    "id": "ds_fc_10",
    "subject": "Data Science",
    "front": "What is the Parallel Trends assumption in Difference-in-Differences (DiD)?",
    "back": "Assumes that in the absence of treatment, the treatment group’s outcome trajectory would have followed the exact same slope as the control group over time.",
    "category": "Causal Inference",
    "difficulty": "hard",
    "relatedTopicId": "data-science_advanced-ab-testing-and-causal-inference",
    "explanation": "Focuses on Causal Inference. Review the connected Data Science guide for derivations and production trade-offs.",
    "tags": [
      "data-science",
      "causal-inference"
    ]
  },
  {
    "id": "ds_fc_11",
    "subject": "Data Science",
    "front": "What does a Variance Inflation Factor (VIF) > 5 to 10 indicate?",
    "back": "Severe multicollinearity between independent features in regression. The feature’s coefficient will have high variance and instability; consider removing it or applying regularization.",
    "category": "Regression Diagnostics",
    "difficulty": "hard",
    "relatedTopicId": "data-science_probability-distributions-and-statistical-inference",
    "explanation": "Focuses on Regression Diagnostics. Review the connected Data Science guide for derivations and production trade-offs.",
    "tags": [
      "data-science",
      "regression-diagnostics"
    ]
  },
  {
    "id": "ds_fc_12",
    "subject": "Data Science",
    "front": "What is Customer Lifetime Value (LTV) and how is it calculated in subscription models?",
    "back": "LTV = (ARPU * Gross Margin %) / Churn Rate\nA healthy enterprise SaaS metric target is an LTV:CAC ratio of approximately 3:1.",
    "category": "Business Metrics",
    "difficulty": "medium",
    "relatedTopicId": "data-science_time-series-forecasting-and-metrics",
    "explanation": "Focuses on Business Metrics. Review the connected Data Science guide for derivations and production trade-offs.",
    "tags": [
      "data-science",
      "business-metrics"
    ]
  },
  {
    "id": "ds_fc_13",
    "subject": "Data Science",
    "front": "What is SUTVA and why does it fail in ride-sharing A/B tests?",
    "back": "Stable Unit Treatment Value Assumption: An individual’s treatment does not affect others. In ride-sharing, treating rider A affects driver supply for control rider B, violating SUTVA (network interference).",
    "category": "Experimentation",
    "difficulty": "medium",
    "relatedTopicId": "data-science_advanced-ab-testing-and-causal-inference",
    "explanation": "Focuses on Experimentation. Review the connected Data Science guide for derivations and production trade-offs.",
    "tags": [
      "data-science",
      "experimentation"
    ]
  },
  {
    "id": "ds_fc_14",
    "subject": "Data Science",
    "front": "What are SQL Window Function frames: ROWS vs RANGE?",
    "back": "• ROWS: Defines frame by physical row offsets (e.g. `ROWS BETWEEN 6 PRECEDING AND CURRENT ROW`).\n• RANGE: Defines frame by logical value/date offsets (e.g. `RANGE BETWEEN INTERVAL '7 DAYS' PRECEDING AND CURRENT ROW`).",
    "category": "SQL for Analytics",
    "difficulty": "medium",
    "relatedTopicId": "data-science_eda-and-statistics",
    "explanation": "Focuses on SQL for Analytics. Review the connected Data Science guide for derivations and production trade-offs.",
    "tags": [
      "data-science",
      "sql-for-analytics"
    ]
  },
  {
    "id": "ds_fc_15",
    "subject": "Data Science",
    "front": "What is the Base Rate Fallacy in rare event probability?",
    "back": "Ignoring the prior probability of an event. Even with a 99% accurate test, if a disease has 0.1% prevalence, the majority of positive results will still be false positives.",
    "category": "Probability",
    "difficulty": "medium",
    "relatedTopicId": "data-science_probability-distributions-and-statistical-inference",
    "explanation": "Focuses on Probability. Review the connected Data Science guide for derivations and production trade-offs.",
    "tags": [
      "data-science",
      "probability"
    ]
  },
  {
    "id": "de_fc_1",
    "subject": "Data Engineering",
    "front": "Compare ETL and ELT architectures.",
    "back": "• ETL: Extract -> Transform in dedicated pipeline engine -> Load into warehouse. (Traditional on-prem).\n• ELT: Extract -> Load raw data directly into cloud warehouse/lake -> Transform in-database with SQL/dbt. Enabled by cheap storage and scalable cloud MPP compute.",
    "category": "Architecture",
    "difficulty": "easy",
    "relatedTopicId": "data-engineering_etl-batch-and-streaming",
    "explanation": "Focuses on Architecture. Review the connected Data Engineering guide for derivations and production trade-offs.",
    "tags": [
      "data-engineering",
      "architecture"
    ]
  },
  {
    "id": "de_fc_2",
    "subject": "Data Engineering",
    "front": "In Apache Spark, what is the difference between Narrow and Wide Transformations?",
    "back": "• Narrow: Output partition depends only on one input partition (map, filter). Executes in-memory with zero network shuffle.\n• Wide: Output partition requires data from multiple input partitions (join, groupByKey). Causes a cluster network SHUFFLE and creates a new Stage.",
    "category": "Apache Spark",
    "difficulty": "medium",
    "relatedTopicId": "data-engineering_etl-batch-and-streaming",
    "explanation": "Focuses on Apache Spark. Review the connected Data Engineering guide for derivations and production trade-offs.",
    "tags": [
      "data-engineering",
      "apache-spark"
    ]
  },
  {
    "id": "de_fc_3",
    "subject": "Data Engineering",
    "front": "How does Apache Kafka guarantee high throughput and message ordering?",
    "back": "1. Zero-copy OS sendfile syscall and sequential append-only disk logging.\n2. Total message ordering is strictly guaranteed ONLY within an individual partition, not across the whole topic.",
    "category": "Apache Kafka",
    "difficulty": "medium",
    "relatedTopicId": "data-engineering_etl-batch-and-streaming",
    "explanation": "Focuses on Apache Kafka. Review the connected Data Engineering guide for derivations and production trade-offs.",
    "tags": [
      "data-engineering",
      "apache-kafka"
    ]
  },
  {
    "id": "de_fc_4",
    "subject": "Data Engineering",
    "front": "Why is Apache Parquet preferred over CSV for analytical queries?",
    "back": "Parquet is a columnar binary format with Snappy/ZSTD compression. Supports Projection Pushdown (reading only required columns) and Predicate Pushdown (skipping row groups using min/max stats).",
    "category": "File Formats",
    "difficulty": "easy",
    "relatedTopicId": "data-engineering_distributed-storage-parquet-and-partitioning",
    "explanation": "Focuses on File Formats. Review the connected Data Engineering guide for derivations and production trade-offs.",
    "tags": [
      "data-engineering",
      "file-formats"
    ]
  },
  {
    "id": "de_fc_5",
    "subject": "Data Engineering",
    "front": "What is Slowly Changing Dimension Type 2 (SCD Type 2)?",
    "back": "Preserves complete historical record changes by inserting a new dimension row with effective start date, effective end date, and an is_current flag, rather than overwriting historical values.",
    "category": "Dimensional Modeling",
    "difficulty": "medium",
    "relatedTopicId": "data-engineering_data-modeling-star-schema-and-scd",
    "explanation": "Focuses on Dimensional Modeling. Review the connected Data Engineering guide for derivations and production trade-offs.",
    "tags": [
      "data-engineering",
      "dimensional-modeling"
    ]
  },
  {
    "id": "de_fc_6",
    "subject": "Data Engineering",
    "front": "What problems do Lakehouse table formats (Delta Lake, Apache Iceberg) solve?",
    "back": "1. Provide ACID transactions over raw cloud object storage via serialized transaction logs.\n2. Support Time Travel, schema evolution, and row-level UPSERTs.\n3. Solve the S3 object listing metadata bottleneck.",
    "category": "Lakehouse",
    "difficulty": "medium",
    "relatedTopicId": "data-engineering_warehousing-lakehouses-and-governance",
    "explanation": "Focuses on Lakehouse. Review the connected Data Engineering guide for derivations and production trade-offs.",
    "tags": [
      "data-engineering",
      "lakehouse"
    ]
  },
  {
    "id": "de_fc_7",
    "subject": "Data Engineering",
    "front": "What is a Broadcast Hash Join in PySpark and when is it used?",
    "back": "Replicates a small table (e.g. <10MB default) to all worker nodes in memory (`broadcast(small_df)`), performing local lookups and completely eliminating expensive shuffles of the large table.",
    "category": "Spark Optimization",
    "difficulty": "medium",
    "relatedTopicId": "data-engineering_etl-batch-and-streaming",
    "explanation": "Focuses on Spark Optimization. Review the connected Data Engineering guide for derivations and production trade-offs.",
    "tags": [
      "data-engineering",
      "spark-optimization"
    ]
  },
  {
    "id": "de_fc_8",
    "subject": "Data Engineering",
    "front": "What is pipeline Idempotency and how do you achieve it?",
    "back": "Rerunning a pipeline with identical inputs produces the identical final state. Achieved via partition-level overwrites (`INSERT OVERWRITE`), staging atomic swaps, or unique-key upserts.",
    "category": "Pipeline Reliability",
    "difficulty": "medium",
    "relatedTopicId": "data-engineering_workflow-orchestration-and-data-quality",
    "explanation": "Focuses on Pipeline Reliability. Review the connected Data Engineering guide for derivations and production trade-offs.",
    "tags": [
      "data-engineering",
      "pipeline-reliability"
    ]
  },
  {
    "id": "de_fc_9",
    "subject": "Data Engineering",
    "front": "Why is Log-Based CDC (Debezium) superior to Query Polling?",
    "back": "Reads database Write-Ahead Logs (WAL/binlog) directly: captures every intermediate row change and hard DELETE with zero query execution overhead on the production database.",
    "category": "Change Data Capture",
    "difficulty": "hard",
    "relatedTopicId": "data-engineering_etl-batch-and-streaming",
    "explanation": "Focuses on Change Data Capture. Review the connected Data Engineering guide for derivations and production trade-offs.",
    "tags": [
      "data-engineering",
      "change-data-capture"
    ]
  },
  {
    "id": "de_fc_10",
    "subject": "Data Engineering",
    "front": "How does Zero-Copy Cloning work in Snowflake?",
    "back": "Duplicates metadata pointers to existing immutable micro-partitions without copying physical storage bytes. Takes seconds and incurs zero extra storage cost until modifications are made.",
    "category": "Cloud Warehouses",
    "difficulty": "medium",
    "relatedTopicId": "data-engineering_warehousing-lakehouses-and-governance",
    "explanation": "Focuses on Cloud Warehouses. Review the connected Data Engineering guide for derivations and production trade-offs.",
    "tags": [
      "data-engineering",
      "cloud-warehouses"
    ]
  },
  {
    "id": "de_fc_11",
    "subject": "Data Engineering",
    "front": "In Apache Airflow, what mode should long-running Sensors use?",
    "back": "`mode='reschedule'`. If criteria are not met, the sensor task releases its worker execution slot and sleeps, preventing worker thread pool exhaustion and deadlocks.",
    "category": "Orchestration",
    "difficulty": "medium",
    "relatedTopicId": "data-engineering_workflow-orchestration-and-data-quality",
    "explanation": "Focuses on Orchestration. Review the connected Data Engineering guide for derivations and production trade-offs.",
    "tags": [
      "data-engineering",
      "orchestration"
    ]
  },
  {
    "id": "de_fc_12",
    "subject": "Data Engineering",
    "front": "What is an Event Time Watermark in stream processing (Flink / Spark)?",
    "back": "A progress metric asserting that no further events with timestamp < W will arrive. When a watermark advances past a window end boundary, the window calculation is finalized and emitted.",
    "category": "Stream Processing",
    "difficulty": "hard",
    "relatedTopicId": "data-engineering_etl-batch-and-streaming",
    "explanation": "Focuses on Stream Processing. Review the connected Data Engineering guide for derivations and production trade-offs.",
    "tags": [
      "data-engineering",
      "stream-processing"
    ]
  },
  {
    "id": "de_fc_13",
    "subject": "Data Engineering",
    "front": "How does Key Salting resolve Data Skew in distributed joins?",
    "back": "Appends random integers (0 to N-1) to the skewed key on table A and replicates table B rows across all N keys, distributing the skewed partition evenly across N parallel tasks.",
    "category": "Spark Optimization",
    "difficulty": "hard",
    "relatedTopicId": "data-engineering_etl-batch-and-streaming",
    "explanation": "Focuses on Spark Optimization. Review the connected Data Engineering guide for derivations and production trade-offs.",
    "tags": [
      "data-engineering",
      "spark-optimization"
    ]
  },
  {
    "id": "de_fc_14",
    "subject": "Data Engineering",
    "front": "What is the \"Small Files Problem\" and how is it resolved?",
    "back": "Millions of tiny files overwhelm metadata catalogs and create task scheduling bottlenecks. Resolved by Compaction jobs (Delta OPTIMIZE) that merge small files into 128MB–1GB columnar blocks.",
    "category": "Storage Management",
    "difficulty": "medium",
    "relatedTopicId": "data-engineering_distributed-storage-parquet-and-partitioning",
    "explanation": "Focuses on Storage Management. Review the connected Data Engineering guide for derivations and production trade-offs.",
    "tags": [
      "data-engineering",
      "storage-management"
    ]
  },
  {
    "id": "de_fc_15",
    "subject": "Data Engineering",
    "front": "Compare BigQuery Partitioning and Clustering.",
    "back": "• Partitioning: Physically divides table segments by date/range, enabling partition pruning.\n• Clustering: Sorts data within partitions on up to 4 columns, co-locating related records to minimize scanned bytes.",
    "category": "BigQuery",
    "difficulty": "medium",
    "relatedTopicId": "data-engineering_warehousing-lakehouses-and-governance",
    "explanation": "Focuses on BigQuery. Review the connected Data Engineering guide for derivations and production trade-offs.",
    "tags": [
      "data-engineering",
      "bigquery"
    ]
  },
  {
    "id": "dl_fc_1",
    "subject": "Deep Learning",
    "front": "What causes the Vanishing Gradient problem and how do ResNet skip connections fix it?",
    "back": "Repeated chain rule multiplication of derivatives < 0.25 (Sigmoid/Tanh) shrinks early gradients to zero. ResNet skip connections a_{l+1} = F(a_l) + a_l introduce an additive +1 term, allowing gradients to propagate directly without decay.",
    "category": "Gradients & Optimization",
    "difficulty": "medium",
    "relatedTopicId": "deep-learning_optimization-regularization-and-normalization",
    "explanation": "Focuses on Gradients & Optimization. Review the connected Deep Learning guide for derivations and production trade-offs.",
    "tags": [
      "deep-learning",
      "gradients-optimization"
    ]
  },
  {
    "id": "dl_fc_2",
    "subject": "Deep Learning",
    "front": "How does AdamW improve on standard Adam with L2 weight decay?",
    "back": "AdamW decouples weight decay directly from gradient updates. In standard Adam, L2 penalties are divided by adaptive moving variance √v, which erroneously reduces decay for weights with large gradients.",
    "category": "Optimizers",
    "difficulty": "hard",
    "relatedTopicId": "deep-learning_optimization-regularization-and-normalization",
    "explanation": "Focuses on Optimizers. Review the connected Deep Learning guide for derivations and production trade-offs.",
    "tags": [
      "deep-learning",
      "optimizers"
    ]
  },
  {
    "id": "dl_fc_3",
    "subject": "Deep Learning",
    "front": "What is He (Kaiming) initialization and why is it used with ReLU?",
    "back": "Sets Var(W) = 2 / n_in. Doubles the variance compared to Xavier to compensate for the fact that ReLU zeroes out negative inputs (50% of activations), preventing signal collapse across deep layers.",
    "category": "Weight Initialization",
    "difficulty": "medium",
    "relatedTopicId": "deep-learning_neural-networks-and-backpropagation",
    "explanation": "Focuses on Weight Initialization. Review the connected Deep Learning guide for derivations and production trade-offs.",
    "tags": [
      "deep-learning",
      "weight-initialization"
    ]
  },
  {
    "id": "dl_fc_4",
    "subject": "Deep Learning",
    "front": "What is the Scaled Dot-Product Attention formula and why divide by √d_k?",
    "back": "Attention(Q, K, V) = softmax((Q K^T) / √d_k) V.\nDividing by √d_k normalizes dot product variance back to 1, preventing large magnitudes from saturating the softmax into near-zero gradient regions.",
    "category": "Attention Mechanism",
    "difficulty": "medium",
    "relatedTopicId": "deep-learning_self-attention-and-transformer-internals",
    "explanation": "Focuses on Attention Mechanism. Review the connected Deep Learning guide for derivations and production trade-offs.",
    "tags": [
      "deep-learning",
      "attention-mechanism"
    ]
  },
  {
    "id": "dl_fc_5",
    "subject": "Deep Learning",
    "front": "Why is Layer Normalization preferred over Batch Normalization in Transformers?",
    "back": "LayerNorm normalizes across feature dimensions for each sequence token independently without depending on other batch items. It handles variable-length sequences and works identically during streaming batch=1 inference.",
    "category": "Normalization",
    "difficulty": "medium",
    "relatedTopicId": "deep-learning_optimization-regularization-and-normalization",
    "explanation": "Focuses on Normalization. Review the connected Deep Learning guide for derivations and production trade-offs.",
    "tags": [
      "deep-learning",
      "normalization"
    ]
  },
  {
    "id": "dl_fc_6",
    "subject": "Deep Learning",
    "front": "What does Inverted Dropout do during training?",
    "back": "Multiplies active neurons by 1 / (1 - p) during the training forward pass. This preserves the expected value, allowing inference forward passes to run at full scale with no scaling or code changes.",
    "category": "Regularization",
    "difficulty": "easy",
    "relatedTopicId": "deep-learning_optimization-regularization-and-normalization",
    "explanation": "Focuses on Regularization. Review the connected Deep Learning guide for derivations and production trade-offs.",
    "tags": [
      "deep-learning",
      "regularization"
    ]
  },
  {
    "id": "dl_fc_7",
    "subject": "Deep Learning",
    "front": "What is the formula for the spatial output size of a 2D convolution?",
    "back": "Output size = floor((W - K + 2P) / S) + 1\n(where W is input size, K is kernel size, P is padding, and S is stride).",
    "category": "Computer Vision",
    "difficulty": "medium",
    "relatedTopicId": "deep-learning_cnns-rnns-and-transformers",
    "explanation": "Focuses on Computer Vision. Review the connected Deep Learning guide for derivations and production trade-offs.",
    "tags": [
      "deep-learning",
      "computer-vision"
    ]
  },
  {
    "id": "dl_fc_8",
    "subject": "Deep Learning",
    "front": "How do Vision Transformers (ViT) process images?",
    "back": "Splits 2D image into non-overlapping PxP patches (e.g. 16x16), flattens each patch, linearly projects them into 1D token embeddings, adds 1D positional encodings, and passes them to standard Transformer encoders.",
    "category": "Computer Vision",
    "difficulty": "medium",
    "relatedTopicId": "deep-learning_cnns-rnns-and-transformers",
    "explanation": "Focuses on Computer Vision. Review the connected Deep Learning guide for derivations and production trade-offs.",
    "tags": [
      "deep-learning",
      "computer-vision"
    ]
  },
  {
    "id": "dl_fc_9",
    "subject": "Deep Learning",
    "front": "Why is Cross-Entropy Loss preferred over MSE for multi-class classification?",
    "back": "Combined with Softmax, the gradient simplifies to (p_i - y_i). Large errors produce large gradients driving rapid correction, whereas MSE includes a p_i(1 - p_i) term that stalls learning when the model is wrong.",
    "category": "Loss Functions",
    "difficulty": "easy",
    "relatedTopicId": "deep-learning_neural-networks-and-backpropagation",
    "explanation": "Focuses on Loss Functions. Review the connected Deep Learning guide for derivations and production trade-offs.",
    "tags": [
      "deep-learning",
      "loss-functions"
    ]
  },
  {
    "id": "dl_fc_10",
    "subject": "Deep Learning",
    "front": "What are the three gates and memory mechanism in an LSTM?",
    "back": "• Forget Gate: decides what to drop from memory\n• Input Gate: decides what new info to add\n• Output Gate: decides hidden state output\n• Additive Cell State: enables linear gradient flow without vanishing.",
    "category": "Recurrent Models",
    "difficulty": "medium",
    "relatedTopicId": "deep-learning_cnns-rnns-and-transformers",
    "explanation": "Focuses on Recurrent Models. Review the connected Deep Learning guide for derivations and production trade-offs.",
    "tags": [
      "deep-learning",
      "recurrent-models"
    ]
  },
  {
    "id": "dl_fc_11",
    "subject": "Deep Learning",
    "front": "What is \"Dark Knowledge\" in Knowledge Distillation?",
    "back": "The relative probability information a trained Teacher assigns to incorrect classes (e.g. an image is 85% BMW, 14% Audi, 0.01% Truck). Softening logits via temperature T exposes this knowledge to the Student.",
    "category": "Model Compression",
    "difficulty": "medium",
    "relatedTopicId": "deep-learning_distributed-training-and-mixed-precision",
    "explanation": "Focuses on Model Compression. Review the connected Deep Learning guide for derivations and production trade-offs.",
    "tags": [
      "deep-learning",
      "model-compression"
    ]
  },
  {
    "id": "dl_fc_12",
    "subject": "Deep Learning",
    "front": "Compare Tensor Parallelism and Pipeline Parallelism.",
    "back": "• Tensor Parallelism: Splits individual weight matrices across GPUs intra-node via high-speed NVLink.\n• Pipeline Parallelism: Partitions sequential model layers across GPUs inter-node using micro-batching.",
    "category": "Distributed Training",
    "difficulty": "medium",
    "relatedTopicId": "deep-learning_distributed-training-and-mixed-precision",
    "explanation": "Focuses on Distributed Training. Review the connected Deep Learning guide for derivations and production trade-offs.",
    "tags": [
      "deep-learning",
      "distributed-training"
    ]
  },
  {
    "id": "dl_fc_13",
    "subject": "Deep Learning",
    "front": "How does Contrastive Learning (SimCLR / InfoNCE) learn without labels?",
    "back": "Pulls representations of two augmented views of the same image close together while pushing representations of all other batch images apart using InfoNCE loss.",
    "category": "Self-Supervised",
    "difficulty": "medium",
    "relatedTopicId": "deep-learning_neural-networks-and-backpropagation",
    "explanation": "Focuses on Self-Supervised. Review the connected Deep Learning guide for derivations and production trade-offs.",
    "tags": [
      "deep-learning",
      "self-supervised"
    ]
  },
  {
    "id": "dl_fc_14",
    "subject": "Deep Learning",
    "front": "Why call `model.eval()` before validation in PyTorch?",
    "back": "Disables Dropout (p=0) and switches BatchNorm layers to use accumulated population mean and variance instead of current mini-batch statistics.",
    "category": "PyTorch",
    "difficulty": "easy",
    "relatedTopicId": "deep-learning_neural-networks-and-backpropagation",
    "explanation": "Focuses on PyTorch. Review the connected Deep Learning guide for derivations and production trade-offs.",
    "tags": [
      "deep-learning",
      "pytorch"
    ]
  },
  {
    "id": "dl_fc_15",
    "subject": "Deep Learning",
    "front": "Why is learning rate Warmup critical when training deep Transformers?",
    "back": "In early steps, weights are unaligned and Adam momentum estimates have high variance. Warmup ramps the learning rate slowly, allowing momentum statistics to stabilize before applying large updates.",
    "category": "Training Schedules",
    "difficulty": "medium",
    "relatedTopicId": "deep-learning_optimization-regularization-and-normalization",
    "explanation": "Focuses on Training Schedules. Review the connected Deep Learning guide for derivations and production trade-offs.",
    "tags": [
      "deep-learning",
      "training-schedules"
    ]
  },
  {
    "id": "llm_fc_1",
    "subject": "LLMs and Generative AI",
    "front": "What is Grouped-Query Attention (GQA) and why is it used in LLaMA-2/3?",
    "back": "Groups Query heads into groups (e.g. 8 Q heads share 1 KV head). Bridges Multi-Head Attention and Multi-Query Attention, preserving quality while drastically reducing the KV cache memory footprint.",
    "category": "Architectures",
    "difficulty": "hard",
    "relatedTopicId": "llms-genai_llm-architectures-and-finetuning",
    "explanation": "Focuses on Architectures. Review the connected LLMs and Generative AI guide for derivations and production trade-offs.",
    "tags": [
      "llms-and-generative-ai",
      "architectures"
    ]
  },
  {
    "id": "llm_fc_2",
    "subject": "LLMs and Generative AI",
    "front": "How does LoRA (Low-Rank Adaptation) parameterize weight updates?",
    "back": "Freezes base weights W_0 and updates via ΔW = (α/r) * (B · A), where A and B are low-rank matrices (rank r ≪ d). Reduces trainable parameters by >99% and merges back into weights with zero inference latency overhead.",
    "category": "Fine-Tuning",
    "difficulty": "medium",
    "relatedTopicId": "llms-genai_llm-architectures-and-finetuning",
    "explanation": "Focuses on Fine-Tuning. Review the connected LLMs and Generative AI guide for derivations and production trade-offs.",
    "tags": [
      "llms-and-generative-ai",
      "fine-tuning"
    ]
  },
  {
    "id": "llm_fc_3",
    "subject": "LLMs and Generative AI",
    "front": "How does Direct Preference Optimization (DPO) simplify alignment?",
    "back": "Derives an exact analytical loss directly over chosen and rejected response pairs. Eliminates training a separate reward model and avoids unstable PPO reinforcement learning loops.",
    "category": "Alignment",
    "difficulty": "hard",
    "relatedTopicId": "llms-genai_llm-alignment-rlhf-dpo-and-peft",
    "explanation": "Focuses on Alignment. Review the connected LLMs and Generative AI guide for derivations and production trade-offs.",
    "tags": [
      "llms-and-generative-ai",
      "alignment"
    ]
  },
  {
    "id": "llm_fc_4",
    "subject": "LLMs and Generative AI",
    "front": "What is Reciprocal Rank Fusion (RRF) in Hybrid RAG Search?",
    "back": "Combines rankings from dense vector retrieval and sparse BM25 keyword search: RRF(d) = Σ 1 / (60 + rank(d)). Provides balanced lexical and semantic retrieval without needing score normalization.",
    "category": "RAG",
    "difficulty": "easy",
    "relatedTopicId": "llms-genai_rag-vector-databases-and-agents",
    "explanation": "Focuses on RAG. Review the connected LLMs and Generative AI guide for derivations and production trade-offs.",
    "tags": [
      "llms-and-generative-ai",
      "rag"
    ]
  },
  {
    "id": "llm_fc_5",
    "subject": "LLMs and Generative AI",
    "front": "What is Rotary Position Embedding (RoPE)?",
    "back": "Encodes positional information by rotating Query and Key vectors in 2D planes. The inner product preserves relative token distance (m - n), enabling natural context length extrapolation (YaRN).",
    "category": "Positional Embeddings",
    "difficulty": "hard",
    "relatedTopicId": "llms-genai_llm-architectures-and-finetuning",
    "explanation": "Focuses on Positional Embeddings. Review the connected LLMs and Generative AI guide for derivations and production trade-offs.",
    "tags": [
      "llms-and-generative-ai",
      "positional-embeddings"
    ]
  },
  {
    "id": "llm_fc_6",
    "subject": "LLMs and Generative AI",
    "front": "Compare Temperature and Top-p (Nucleus) sampling.",
    "back": "• Temperature: Scales logit sharpness before softmax. T→0 is deterministic/factual; higher T increases randomness.\n• Top-p: Truncates tail by dynamically keeping the smallest token set with cumulative probability >= p.",
    "category": "Sampling",
    "difficulty": "easy",
    "relatedTopicId": "llms-genai_prompt-engineering-and-structured-outputs",
    "explanation": "Focuses on Sampling. Review the connected LLMs and Generative AI guide for derivations and production trade-offs.",
    "tags": [
      "llms-and-generative-ai",
      "sampling"
    ]
  },
  {
    "id": "llm_fc_7",
    "subject": "LLMs and Generative AI",
    "front": "What is the Model Context Protocol (MCP)?",
    "back": "An open JSON-RPC standard that enables AI models and IDEs to securely connect to tools, local files, prompts, and remote resources via standardized client-server interfaces.",
    "category": "Agent Standards",
    "difficulty": "medium",
    "relatedTopicId": "llms-genai_rag-vector-databases-and-agents",
    "explanation": "Focuses on Agent Standards. Review the connected LLMs and Generative AI guide for derivations and production trade-offs.",
    "tags": [
      "llms-and-generative-ai",
      "agent-standards"
    ]
  },
  {
    "id": "llm_fc_8",
    "subject": "LLMs and Generative AI",
    "front": "How does the HNSW graph index achieve logarithmic vector search?",
    "back": "Constructs a multi-layer geometric graph (like a Skip List). Top layers execute fast long-range hops; bottom layers perform fine-grained nearest neighbor greedy routing in O(log N) time.",
    "category": "Vector Databases",
    "difficulty": "medium",
    "relatedTopicId": "llms-genai_rag-vector-databases-and-agents",
    "explanation": "Focuses on Vector Databases. Review the connected LLMs and Generative AI guide for derivations and production trade-offs.",
    "tags": [
      "llms-and-generative-ai",
      "vector-databases"
    ]
  },
  {
    "id": "llm_fc_9",
    "subject": "LLMs and Generative AI",
    "front": "How does PagedAttention (vLLM) resolve GPU memory fragmentation?",
    "back": "Manages the Key-Value (KV) cache like virtual memory pages, allocating non-contiguous physical blocks dynamically. Reduces memory waste from 70% to <4%, doubling serving concurrency.",
    "category": "Serving Optimization",
    "difficulty": "medium",
    "relatedTopicId": "llms-genai_llm-architectures-and-finetuning",
    "explanation": "Focuses on Serving Optimization. Review the connected LLMs and Generative AI guide for derivations and production trade-offs.",
    "tags": [
      "llms-and-generative-ai",
      "serving-optimization"
    ]
  },
  {
    "id": "llm_fc_10",
    "subject": "LLMs and Generative AI",
    "front": "What is Faithfulness in the Ragas evaluation framework?",
    "back": "Measures whether claims in the generated response can be directly inferred from retrieved context, serving as a quantifiable measure of the LLM hallucination rate.",
    "category": "Evaluation",
    "difficulty": "medium",
    "relatedTopicId": "llms-genai_llm-evaluation-benchmarks-and-hallucinations",
    "explanation": "Focuses on Evaluation. Review the connected LLMs and Generative AI guide for derivations and production trade-offs.",
    "tags": [
      "llms-and-generative-ai",
      "evaluation"
    ]
  },
  {
    "id": "llm_fc_11",
    "subject": "LLMs and Generative AI",
    "front": "What is Indirect Prompt Injection?",
    "back": "An attack where untrusted third-party content (e.g. web page or email retrieved via RAG) contains hidden adversarial instructions that hijack the LLM’s execution flow.",
    "category": "Security",
    "difficulty": "medium",
    "relatedTopicId": "llms-genai_llm-evaluation-benchmarks-and-hallucinations",
    "explanation": "Focuses on Security. Review the connected LLMs and Generative AI guide for derivations and production trade-offs.",
    "tags": [
      "llms-and-generative-ai",
      "security"
    ]
  },
  {
    "id": "llm_fc_12",
    "subject": "LLMs and Generative AI",
    "front": "How does Constrained Decoding guarantee valid JSON outputs?",
    "back": "Compiles the target schema into a Finite State Machine (FSM). At every step, tokens that violate the grammar are masked out in the logits vector before softmax, guaranteeing 100% valid syntax.",
    "category": "Structured Outputs",
    "difficulty": "medium",
    "relatedTopicId": "llms-genai_prompt-engineering-and-structured-outputs",
    "explanation": "Focuses on Structured Outputs. Review the connected LLMs and Generative AI guide for derivations and production trade-offs.",
    "tags": [
      "llms-and-generative-ai",
      "structured-outputs"
    ]
  },
  {
    "id": "llm_fc_13",
    "subject": "LLMs and Generative AI",
    "front": "What is the core discovery behind AWQ (Activation-aware Weight Quantization)?",
    "back": "Only ~1% of weights (salient channels with large activation magnitudes) protect model quality. Keeping this 1% in higher precision allows the remaining 99% to be quantized to INT4 safely.",
    "category": "Quantization",
    "difficulty": "hard",
    "relatedTopicId": "llms-genai_llm-architectures-and-finetuning",
    "explanation": "Focuses on Quantization. Review the connected LLMs and Generative AI guide for derivations and production trade-offs.",
    "tags": [
      "llms-and-generative-ai",
      "quantization"
    ]
  },
  {
    "id": "llm_fc_14",
    "subject": "LLMs and Generative AI",
    "front": "What is the ReAct loop in LLM agents?",
    "back": "Thought -> Action (Tool Call) -> Observation (Tool Output) -> Reflection/Final Answer. Interleaves reasoning with environmental feedback.",
    "category": "Agent Systems",
    "difficulty": "medium",
    "relatedTopicId": "llms-genai_rag-vector-databases-and-agents",
    "explanation": "Focuses on Agent Systems. Review the connected LLMs and Generative AI guide for derivations and production trade-offs.",
    "tags": [
      "llms-and-generative-ai",
      "agent-systems"
    ]
  },
  {
    "id": "llm_fc_15",
    "subject": "LLMs and Generative AI",
    "front": "How does Speculative Decoding speed up generation latency?",
    "back": "A fast draft model proposes K candidate tokens quickly; the large target model validates all K candidates simultaneously in a single forward pass, providing 2–3x wall-clock speedups.",
    "category": "Latency Optimization",
    "difficulty": "medium",
    "relatedTopicId": "llms-genai_llm-architectures-and-finetuning",
    "explanation": "Focuses on Latency Optimization. Review the connected LLMs and Generative AI guide for derivations and production trade-offs.",
    "tags": [
      "llms-and-generative-ai",
      "latency-optimization"
    ]
  },
  {
    "id": "mlops_fc_1",
    "subject": "MLOps and AI Engineering",
    "front": "Differentiate Data Drift vs. Concept Drift.",
    "back": "• Data Drift (Covariate Shift): Input distribution P(X) changes while P(Y|X) remains constant.\n• Concept Drift: The relationship P(Y|X) between inputs and targets changes over time.",
    "category": "Monitoring",
    "difficulty": "easy",
    "relatedTopicId": "mlops_model-serving-and-monitoring",
    "explanation": "Focuses on Monitoring. Review the connected MLOps and AI Engineering guide for derivations and production trade-offs.",
    "tags": [
      "mlops-and-ai-engineering",
      "monitoring"
    ]
  },
  {
    "id": "mlops_fc_2",
    "subject": "MLOps and AI Engineering",
    "front": "What Population Stability Index (PSI) values indicate drift?",
    "back": "• PSI < 0.1: No significant shift\n• PSI 0.1 – 0.2: Moderate shift (monitor closely)\n• PSI > 0.2: Significant shift (triggers automated retraining alert)",
    "category": "Drift Metrics",
    "difficulty": "hard",
    "relatedTopicId": "mlops_model-serving-and-monitoring",
    "explanation": "Focuses on Drift Metrics. Review the connected MLOps and AI Engineering guide for derivations and production trade-offs.",
    "tags": [
      "mlops-and-ai-engineering",
      "drift-metrics"
    ]
  },
  {
    "id": "mlops_fc_3",
    "subject": "MLOps and AI Engineering",
    "front": "How does a Feature Store prevent Training-Serving Skew?",
    "back": "Provides single source of feature definitions. Offline store creates point-in-time training sets without leakage; online store (Redis) serves identical feature values to inference APIs in <10ms.",
    "category": "Feature Stores",
    "difficulty": "hard",
    "relatedTopicId": "mlops_feature-stores-and-data-versioning",
    "explanation": "Focuses on Feature Stores. Review the connected MLOps and AI Engineering guide for derivations and production trade-offs.",
    "tags": [
      "mlops-and-ai-engineering",
      "feature-stores"
    ]
  },
  {
    "id": "mlops_fc_4",
    "subject": "MLOps and AI Engineering",
    "front": "What is Shadow Deployment in ML systems?",
    "back": "Incoming production traffic is mirrored asynchronously to the new candidate model. Predictions are logged and benchmarked against the active model without returning outputs to users (zero risk).",
    "category": "Deployment",
    "difficulty": "medium",
    "relatedTopicId": "mlops_ci-cd-for-ml-and-deployment-strategies",
    "explanation": "Focuses on Deployment. Review the connected MLOps and AI Engineering guide for derivations and production trade-offs.",
    "tags": [
      "mlops-and-ai-engineering",
      "deployment"
    ]
  },
  {
    "id": "mlops_fc_5",
    "subject": "MLOps and AI Engineering",
    "front": "What is Dynamic Batching in NVIDIA Triton?",
    "back": "Buffers incoming asynchronous requests for a configurable window (e.g. 5ms) to assemble a parallel GPU tensor batch, maximizing tensor core utilization and throughput.",
    "category": "Model Serving",
    "difficulty": "medium",
    "relatedTopicId": "mlops_model-serving-and-monitoring",
    "explanation": "Focuses on Model Serving. Review the connected MLOps and AI Engineering guide for derivations and production trade-offs.",
    "tags": [
      "mlops-and-ai-engineering",
      "model-serving"
    ]
  },
  {
    "id": "mlops_fc_6",
    "subject": "MLOps and AI Engineering",
    "front": "How does DVC integrate with Git for large dataset versioning?",
    "back": "Computes MD5 hashes of large datasets and writes tiny `.dvc` pointer files tracked in Git, while syncing actual binary data to cloud storage buckets (S3/GCS) via `dvc push/pull`.",
    "category": "Data Versioning",
    "difficulty": "easy",
    "relatedTopicId": "mlops_feature-stores-and-data-versioning",
    "explanation": "Focuses on Data Versioning. Review the connected MLOps and AI Engineering guide for derivations and production trade-offs.",
    "tags": [
      "mlops-and-ai-engineering",
      "data-versioning"
    ]
  },
  {
    "id": "mlops_fc_7",
    "subject": "MLOps and AI Engineering",
    "front": "Why are Python Pickle files dangerous for model serialization?",
    "back": "Pickle deserialization allows objects to execute arbitrary code via the `__reduce__` method, enabling attackers to inject operating system commands or remote shells into model files.",
    "category": "Security",
    "difficulty": "medium",
    "relatedTopicId": "mlops_model-serving-and-monitoring",
    "explanation": "Focuses on Security. Review the connected MLOps and AI Engineering guide for derivations and production trade-offs.",
    "tags": [
      "mlops-and-ai-engineering",
      "security"
    ]
  },
  {
    "id": "mlops_fc_8",
    "subject": "MLOps and AI Engineering",
    "front": "What is the Safetensors format and what are its advantages?",
    "back": "A pure tensor storage format by Hugging Face containing only numeric bytes with zero executable code (immune to code execution attacks) and supporting instant zero-copy mmap loading.",
    "category": "Model Serialization",
    "difficulty": "medium",
    "relatedTopicId": "mlops_model-serving-and-monitoring",
    "explanation": "Focuses on Model Serialization. Review the connected MLOps and AI Engineering guide for derivations and production trade-offs.",
    "tags": [
      "mlops-and-ai-engineering",
      "model-serialization"
    ]
  },
  {
    "id": "mlops_fc_9",
    "subject": "MLOps and AI Engineering",
    "front": "What is NVIDIA MIG (Multi-Instance GPU)?",
    "back": "Partitions an A100 or H100 GPU into up to 7 hardware-isolated instances with dedicated memory and compute cores, enabling predictable multi-tenant workloads without interference.",
    "category": "Hardware Management",
    "difficulty": "medium",
    "relatedTopicId": "mlops_model-optimization-quantization-and-edge-deployment",
    "explanation": "Focuses on Hardware Management. Review the connected MLOps and AI Engineering guide for derivations and production trade-offs.",
    "tags": [
      "mlops-and-ai-engineering",
      "hardware-management"
    ]
  },
  {
    "id": "mlops_fc_10",
    "subject": "MLOps and AI Engineering",
    "front": "What is TTFT (Time to First Token) in LLMOps?",
    "back": "The latency from request submission until the first output token streams back to the client. Critical for perceived responsiveness in streaming conversational applications.",
    "category": "LLMOps",
    "difficulty": "medium",
    "relatedTopicId": "mlops_model-serving-and-monitoring",
    "explanation": "Focuses on LLMOps. Review the connected MLOps and AI Engineering guide for derivations and production trade-offs.",
    "tags": [
      "mlops-and-ai-engineering",
      "llmops"
    ]
  },
  {
    "id": "mlops_fc_11",
    "subject": "MLOps and AI Engineering",
    "front": "How does Semantic Caching work for LLM APIs?",
    "back": "Embeds user queries and performs vector similarity search on cached questions. If cosine similarity >= threshold (e.g. 0.96), returns cached answer in <20ms at zero API token cost.",
    "category": "Cost Optimization",
    "difficulty": "medium",
    "relatedTopicId": "mlops_model-optimization-quantization-and-edge-deployment",
    "explanation": "Focuses on Cost Optimization. Review the connected MLOps and AI Engineering guide for derivations and production trade-offs.",
    "tags": [
      "mlops-and-ai-engineering",
      "cost-optimization"
    ]
  },
  {
    "id": "mlops_fc_12",
    "subject": "MLOps and AI Engineering",
    "front": "What is Kubeflow Pipelines (KFP)?",
    "back": "A cloud-native ML orchestrator on Kubernetes and Argo Workflows where each pipeline step runs in an isolated container with specific GPU/CPU resource limits and artifact lineage tracking.",
    "category": "Orchestration",
    "difficulty": "medium",
    "relatedTopicId": "mlops_ci-cd-for-ml-and-deployment-strategies",
    "explanation": "Focuses on Orchestration. Review the connected MLOps and AI Engineering guide for derivations and production trade-offs.",
    "tags": [
      "mlops-and-ai-engineering",
      "orchestration"
    ]
  },
  {
    "id": "mlops_fc_13",
    "subject": "MLOps and AI Engineering",
    "front": "What is an Invariance Test in the CheckList ML testing framework?",
    "back": "Applies perturbations to inputs that should NOT change the model output (e.g. changing names, typos, or locations in text classification).",
    "category": "Testing",
    "difficulty": "medium",
    "relatedTopicId": "mlops_ci-cd-for-ml-and-deployment-strategies",
    "explanation": "Focuses on Testing. Review the connected MLOps and AI Engineering guide for derivations and production trade-offs.",
    "tags": [
      "mlops-and-ai-engineering",
      "testing"
    ]
  },
  {
    "id": "mlops_fc_14",
    "subject": "MLOps and AI Engineering",
    "front": "What is Layer & Kernel Fusion in TensorRT?",
    "back": "Fuses adjacent operations (e.g. Convolution + Bias + ReLU) into a single optimized GPU CUDA kernel, eliminating expensive round-trip memory transfers between GPU VRAM and registers.",
    "category": "Model Compilation",
    "difficulty": "medium",
    "relatedTopicId": "mlops_model-optimization-quantization-and-edge-deployment",
    "explanation": "Focuses on Model Compilation. Review the connected MLOps and AI Engineering guide for derivations and production trade-offs.",
    "tags": [
      "mlops-and-ai-engineering",
      "model-compilation"
    ]
  },
  {
    "id": "mlops_fc_15",
    "subject": "MLOps and AI Engineering",
    "front": "What are the four lifecycle stages in MLflow Model Registry?",
    "back": "1. None / Development\n2. Staging (undergoing automated testing/shadow evaluation)\n3. Production (handling live production traffic)\n4. Archived (deprecated past versions)",
    "category": "Model Governance",
    "difficulty": "medium",
    "relatedTopicId": "mlops_ci-cd-for-ml-and-deployment-strategies",
    "explanation": "Focuses on Model Governance. Review the connected MLOps and AI Engineering guide for derivations and production trade-offs.",
    "tags": [
      "mlops-and-ai-engineering",
      "model-governance"
    ]
  },
  {
    "id": "oop_fc_6",
    "subject": "OOP",
    "category": "Design Patterns",
    "difficulty": "medium",
    "relatedTopicId": "oop_oop-part-15-16-17",
    "tags": [
      "design-patterns",
      "singleton",
      "thread-safety"
    ],
    "front": "How do you make a Singleton class thread-safe without sacrificing read performance?",
    "back": "Use Double-Checked Locking with `volatile` (prevents instruction reordering of partial object construction), or the Initialization-on-Demand Holder idiom / Java Enum Singleton.",
    "explanation": "Without `volatile` in Java or atomic barriers in C++, another thread can observe a non-null half-initialized reference."
  },
  {
    "id": "oop_fc_7",
    "subject": "OOP",
    "category": "Object Contracts",
    "difficulty": "medium",
    "relatedTopicId": "oop_oop-part-12-mcqs",
    "tags": [
      "equals",
      "hashcode",
      "collections"
    ],
    "front": "Why must overriding `equals()` always be paired with overriding `hashCode()`?",
    "back": "Hash-based collections (`HashMap`, `HashSet`) locate buckets using `hashCode()` before checking `equals()`. Two equal objects with different hash codes break lookup and duplicate detection.",
    "explanation": "Common interview bug: inserting a custom key object into a HashMap and failing to retrieve it."
  },
  {
    "id": "oop_fc_8",
    "subject": "OOP",
    "category": "Liskov Substitution",
    "difficulty": "hard",
    "relatedTopicId": "oop_oop-part-13-and-14",
    "tags": [
      "solid",
      "lsp",
      "oop"
    ],
    "front": "Why does the classic Square-extending-Rectangle hierarchy violate the Liskov Substitution Principle?",
    "back": "A caller setting `rect.setWidth(5)` and `rect.setHeight(4)` expects `area === 20`. If a Square overrides setters to mutate both dimensions, it violates parent postconditions (`area === 16`).",
    "explanation": "Prefer a shared immutable `Shape` interface rather than forced mutable inheritance."
  },
  {
    "id": "dsa_fc_6",
    "subject": "DSA",
    "category": "Graphs",
    "difficulty": "medium",
    "relatedTopicId": "dsa_trees-and-graphs",
    "tags": [
      "graphs",
      "dijkstra",
      "bfs"
    ],
    "front": "When does Dijkstra's Shortest Path algorithm fail, and what replaces it?",
    "back": "Dijkstra fails on graphs with negative edge weights because greedily finalized distances can later be shortened. Use Bellman-Ford (O(VE)) or SPFA instead.",
    "explanation": "For unweighted graphs, standard BFS finds shortest paths in linear O(V + E) time."
  },
  {
    "id": "dsa_fc_7",
    "subject": "DSA",
    "category": "Heaps & Queues",
    "difficulty": "easy",
    "relatedTopicId": "dsa_sorting-and-searching",
    "tags": [
      "heap",
      "priority-queue",
      "top-k"
    ],
    "front": "What is the optimal time complexity to find the Top-K largest elements in a stream of N items?",
    "back": "O(N log K) time and O(K) space using a Min-Heap of size K. Whenever a new element exceeds heap.peek(), replace the root and heapify.",
    "explanation": "Be careful: use a Min-Heap for Top-K largest and a Max-Heap for Top-K smallest."
  },
  {
    "id": "dsa_fc_8",
    "subject": "DSA",
    "category": "Hash Tables",
    "difficulty": "medium",
    "relatedTopicId": "dsa_hash-tables",
    "tags": [
      "hash-table",
      "load-factor",
      "collisions"
    ],
    "front": "How do Separate Chaining and Open Addressing resolve hash table collisions?",
    "back": "• Separate Chaining: Each bucket holds a linked list or balanced tree (Java 8 HashMap converts lists >= 8 nodes to Red-Black trees).\n• Open Addressing: All entries live inside the array via probing (Linear, Quadratic, Robin Hood).",
    "explanation": "Open addressing enjoys better cache locality at moderate load factors (<= 0.7) because it avoids extra pointer hops."
  },
  {
    "id": "dbms_fc_6",
    "subject": "DBMS",
    "category": "Isolation Levels",
    "difficulty": "hard",
    "relatedTopicId": "dbms_transactions-and-concurrency",
    "tags": [
      "isolation",
      "phantom-read",
      "transactions"
    ],
    "front": "What distinguishes a Non-Repeatable Read from a Phantom Read?",
    "back": "• Non-Repeatable Read: Re-reading the SAME existing row returns a different value due to an update.\n• Phantom Read: Re-running the SAME range query (`WHERE age > 20`) returns NEW rows inserted by another committed transaction.",
    "explanation": "Range/gap locks (Next-Key Locks in InnoDB) prevent phantom rows under Repeatable Read / Serializable."
  },
  {
    "id": "dbms_fc_7",
    "subject": "DBMS",
    "category": "Query Optimization",
    "difficulty": "medium",
    "relatedTopicId": "dbms_query-optimization-and-locks",
    "tags": [
      "b-plus-tree",
      "b-tree",
      "indexing"
    ],
    "front": "Why do relational database engines prefer B+ Trees over standard B-Trees for table indexes?",
    "back": "B+ Trees store data pointers ONLY in leaf nodes and link leaves sequentially. Internal nodes hold more keys (higher fan-out, shallower height), and range scans simply follow leaf pointers.",
    "explanation": "Fewer disk block reads per lookup and blazing-fast sequential `BETWEEN` range scans."
  },
  {
    "id": "dbms_fc_8",
    "subject": "DBMS",
    "category": "Recovery",
    "difficulty": "hard",
    "relatedTopicId": "dbms_transactions-and-concurrency",
    "tags": [
      "wal",
      "recovery",
      "durability"
    ],
    "front": "What is Write-Ahead Logging (WAL) and why is it essential for ACID databases?",
    "back": "Before modified data pages are flushed to disk, every change is appended sequentially to an immutable log file on disk. Allows fast crash recovery (Redo/Undo) and turns random disk writes into sequential log I/O.",
    "explanation": "Used in PostgreSQL WAL, MySQL Redo Log, SQLite WAL, and LSM-Tree engines."
  },
  {
    "id": "sql_fc_6",
    "subject": "SQL",
    "category": "CTEs",
    "difficulty": "medium",
    "relatedTopicId": "sql_window-functions",
    "tags": [
      "cte",
      "recursive-cte",
      "sql"
    ],
    "front": "When should you use a Recursive CTE in SQL?",
    "back": "For querying hierarchical or graph-like self-referencing tables (e.g., org charts, category trees, bill of materials) via an anchor member `UNION ALL` a recursive member.",
    "explanation": "Always include a depth guard or visited path check in cyclic graphs to prevent infinite recursion."
  },
  {
    "id": "sql_fc_7",
    "subject": "SQL",
    "category": "Query Tuning",
    "difficulty": "medium",
    "relatedTopicId": "sql_indexing-and-explain-plans",
    "tags": [
      "sargable",
      "indexes",
      "performance"
    ],
    "front": "Why does wrapping an indexed column in a function (`WHERE YEAR(created_at) = 2025`) disable index usage?",
    "back": "It makes the predicate non-SARGable: the database must compute `YEAR()` on every row instead of seeking the sorted B+ Tree. Rewrite as a range (`created_at >= '2025-01-01' AND created_at < '2026-01-01'`).",
    "explanation": "Checking `EXPLAIN ANALYZE` for Seq Scan vs Index Range Scan quickly reveals non-SARGable predicates."
  },
  {
    "id": "sql_fc_8",
    "subject": "SQL",
    "category": "Subqueries",
    "difficulty": "hard",
    "relatedTopicId": "sql_joins-and-queries",
    "tags": [
      "exists",
      "in",
      "nulls"
    ],
    "front": "Why can `NOT IN (subquery)` unexpectedly return zero rows when the subquery contains a NULL?",
    "back": "`x NOT IN (1, 2, NULL)` evaluates to `x <> 1 AND x <> 2 AND x <> NULL`. Since `x <> NULL` is `UNKNOWN`, the whole WHERE condition never evaluates to `TRUE`. Use `NOT EXISTS` or filter `IS NOT NULL`.",
    "explanation": "`NOT EXISTS` evaluates boolean existence cleanly and short-circuits on the first matching row."
  },
  {
    "id": "os_fc_6",
    "subject": "OS",
    "category": "CPU Scheduling",
    "difficulty": "medium",
    "relatedTopicId": "os_cpu-scheduling",
    "tags": [
      "scheduling",
      "cfs",
      "starvation"
    ],
    "front": "What is Priority Inversion and how do real-time OS kernels solve it?",
    "back": "Occurs when a high-priority task waits on a lock held by a low-priority task that keeps getting preempted by medium-priority tasks. Solved via Priority Inheritance (temporarily elevating the lock holder's priority).",
    "explanation": "Famous historical incident: Mars Pathfinder spacecraft watchdog resets caused by priority inversion."
  },
  {
    "id": "os_fc_7",
    "subject": "OS",
    "category": "Synchronization",
    "difficulty": "medium",
    "relatedTopicId": "os_concurrency-and-deadlocks",
    "tags": [
      "mutex",
      "semaphore",
      "synchronization"
    ],
    "front": "What is the core ownership difference between a Mutex and a Semaphore?",
    "back": "• Mutex: Mutual exclusion lock with strict thread ownership — only the thread that locked it may unlock it.\n• Semaphore: Signaling counter (N permits) without ownership — any thread can call `post()/signal()` to unblock a waiting thread.",
    "explanation": "Use mutexes for critical sections and semaphores for producer-consumer slot counting."
  },
  {
    "id": "os_fc_8",
    "subject": "OS",
    "category": "Virtual Memory",
    "difficulty": "medium",
    "relatedTopicId": "os_file-systems-and-io",
    "tags": [
      "tlb",
      "copy-on-write",
      "fork"
    ],
    "front": "How does Copy-on-Write (CoW) make Unix `fork()` fast?",
    "back": "Instead of eagerly copying all parent physical memory pages, `fork()` lets parent and child share the same physical pages marked read-only. A page is duplicated ONLY when either process writes to it.",
    "explanation": "Explains why Redis background `BGSAVE` snapshots rarely double RAM unless heavy writes hit during the snapshot."
  },
  {
    "id": "net_fc_6",
    "subject": "Networks",
    "category": "TLS & Security",
    "difficulty": "medium",
    "relatedTopicId": "networks_http-and-tls",
    "tags": [
      "tls",
      "asymmetric",
      "symmetric"
    ],
    "front": "Why does TLS use both asymmetric and symmetric cryptography during an HTTPS session?",
    "back": "Asymmetric cryptography (RSA / ECDHE) authenticates the server and exchanges a shared session key safely without prior trust, while fast symmetric cryptography (AES-GCM / ChaCha20) encrypts the bulk payload traffic.",
    "explanation": "TLS 1.3 reduces the handshake to 1-RTT by sending Diffie-Hellman key shares inside the very first ClientHello."
  },
  {
    "id": "net_fc_7",
    "subject": "Networks",
    "category": "Application Layer",
    "difficulty": "easy",
    "relatedTopicId": "networks_websockets-and-realtime",
    "tags": [
      "dns",
      "caching",
      "ttl"
    ],
    "front": "Trace the resolution path when an uncached domain is resolved by DNS.",
    "back": "Browser/OS Cache -> Recursive Resolver (ISP/1.1.1.1) -> Root Nameserver (`.`) -> TLD Nameserver (`.com`) -> Authoritative Nameserver -> Returns A/AAAA record cached per TTL.",
    "explanation": "Short TTLs speed up DNS failover migrations at the cost of slightly higher recursive DNS queries."
  },
  {
    "id": "net_fc_8",
    "subject": "Networks",
    "category": "Protocols",
    "difficulty": "hard",
    "relatedTopicId": "networks_network-security",
    "tags": [
      "websockets",
      "sse",
      "polling"
    ],
    "front": "When should you prefer Server-Sent Events (SSE) over WebSockets?",
    "back": "When updates flow strictly server-to-client (live feeds, LLM token streaming, notifications). SSE runs over standard HTTP, reconnects automatically with `Last-Event-ID`, and works easily with standard HTTP load balancers.",
    "explanation": "Choose WebSockets only when low-latency bidirectional frames (multiplayer games, collaborative editing) are required."
  },
  {
    "id": "web_fc_6",
    "subject": "WebDev",
    "category": "HTTP Caching",
    "difficulty": "medium",
    "relatedTopicId": "webdev_caching-and-cdns",
    "tags": [
      "etag",
      "cache-control",
      "cdn"
    ],
    "front": "How do `ETag` and `Cache-Control: max-age` work together cleanly for web assets?",
    "back": "`max-age` serves cached responses without contacting the origin. Once stale, the browser sends `If-None-Match: <ETag>`; if unchanged, the server returns lightweight `304 Not Modified` with no body.",
    "explanation": "Content-hashed JS/CSS bundles can safely set `Cache-Control: public, max-age=31536000, immutable`."
  },
  {
    "id": "web_fc_7",
    "subject": "WebDev",
    "category": "Authentication",
    "difficulty": "medium",
    "relatedTopicId": "webdev_authentication-and-sessions",
    "tags": [
      "jwt",
      "sessions",
      "auth"
    ],
    "front": "What is the biggest operational drawback of stateless JWT access tokens vs server sessions?",
    "back": "Stateless JWTs cannot be immediately revoked before `exp` expires (e.g., on compromised device or logout) without maintaining a server-side denylist or short TTL + rotatable Refresh Tokens.",
    "explanation": "Never store unencrypted sensitive PII inside a JWT payload because base64url is trivially decoded."
  },
  {
    "id": "web_fc_8",
    "subject": "WebDev",
    "category": "REST APIs",
    "difficulty": "easy",
    "relatedTopicId": "webdev_rest-and-graphql",
    "tags": [
      "idempotency",
      "http-methods",
      "rest"
    ],
    "front": "Why is `PUT` considered idempotent while `POST` is not?",
    "back": "Repeating the exact same `PUT /users/42` request produces the same final resource state. Repeating `POST /orders` without an `Idempotency-Key` creates multiple duplicate orders.",
    "explanation": "Payment and critical mutation APIs pair `POST` with client-generated `Idempotency-Key` headers."
  },
  {
    "id": "linux_fc_6",
    "subject": "Linux",
    "category": "Diagnostics",
    "difficulty": "medium",
    "relatedTopicId": "linux_process-and-system-monitoring",
    "tags": [
      "lsof",
      "file-descriptors",
      "troubleshooting"
    ],
    "front": "Why can `df -h` report a disk as 100% full even after deleting a huge log file with `rm`?",
    "back": "If a running process still holds an open file descriptor to that deleted file, the kernel cannot free the inode/blocks until that process closes the handle or restarts. Find it via `lsof +L1`.",
    "explanation": "Use `truncate -s 0 app.log` rather than `rm` when clearing active logs without restarting the daemon."
  },
  {
    "id": "linux_fc_7",
    "subject": "Linux",
    "category": "Networking",
    "difficulty": "easy",
    "relatedTopicId": "linux_networking-and-troubleshooting",
    "tags": [
      "ss",
      "ports",
      "networking"
    ],
    "front": "How do you inspect which process is listening on TCP port 8080 on modern Linux?",
    "back": "`ss -tulpn | grep 8080` (replaces deprecated `netstat`). Shows socket state, address/port, and PID/process name.",
    "explanation": "Add `-a` if you also want established and TIME_WAIT connections."
  },
  {
    "id": "linux_fc_8",
    "subject": "Linux",
    "category": "Commands",
    "difficulty": "easy",
    "relatedTopicId": "linux_commands",
    "tags": [
      "systemd",
      "journalctl",
      "services"
    ],
    "front": "How do you view only the logs from the most recent restart of a systemd service?",
    "back": "`journalctl -u <service-name> -n 100 --no-pager` (or `--since \"10 minutes ago\"` / `-f` to tail live logs).",
    "explanation": "Check `systemctl status <service-name>` simultaneously to see exit codes and cgroup memory usage."
  },
  {
    "id": "aws_fc_6",
    "subject": "AWS",
    "category": "Storage",
    "difficulty": "medium",
    "relatedTopicId": "aws_storage-s3-ebs",
    "tags": [
      "ebs",
      "efs",
      "s3"
    ],
    "front": "Compare AWS EBS, EFS, and S3 in terms of attachment scope and workload fit.",
    "back": "• EBS: Block storage attached to a single EC2 AZ (OS boot volumes, DB disks).\n• EFS: Elastic NFS shared filesystem mounted simultaneously across multiple EC2s/AZs.\n• S3: Object storage accessed over HTTP/API with infinite scale.",
    "explanation": "Note that gp3 EBS decouples IOPS/throughput provisioning from disk size, saving costs over gp2."
  },
  {
    "id": "aws_fc_7",
    "subject": "AWS",
    "category": "Core Services",
    "difficulty": "medium",
    "relatedTopicId": "aws_core-services",
    "tags": [
      "elb",
      "alb",
      "nlb"
    ],
    "front": "When do you choose an AWS Network Load Balancer (NLB) over an Application Load Balancer (ALB)?",
    "back": "Choose NLB (Layer 4) for ultra-low latency, millions of req/sec, static IPs, or non-HTTP TCP/UDP protocols. Choose ALB (Layer 7) for path/host routing, HTTP headers, WebSockets, and WAF integration.",
    "explanation": "nlb preserves client source IP transparently without modifying TCP payloads."
  },
  {
    "id": "aws_fc_8",
    "subject": "AWS",
    "category": "Databases",
    "difficulty": "medium",
    "relatedTopicId": "aws_core-services",
    "tags": [
      "rds",
      "multi-az",
      "read-replica"
    ],
    "front": "What is the difference between RDS Multi-AZ and an RDS Read Replica?",
    "back": "• Multi-AZ: Synchronous standby replica in another AZ purely for High Availability / automatic failover (cannot serve read queries).\n• Read Replica: Asynchronous replica that scales read-heavy workloads or cross-region DR.",
    "explanation": "Multi-AZ triggers DNS endpoint failover automatically in ~60-120 seconds without code changes."
  },
  {
    "id": "devops_fc_6",
    "subject": "DevOps",
    "category": "Deployments",
    "difficulty": "easy",
    "relatedTopicId": "devops_deployment-strategies",
    "tags": [
      "blue-green",
      "zero-downtime",
      "rollback"
    ],
    "front": "What is the biggest database pitfall during a Blue-Green deployment?",
    "back": "Breaking schema migrations! Both Blue and Green versions may briefly touch the DB concurrently during switchover/rollback. Always apply backward-compatible Expand-Contract schema migrations first.",
    "explanation": "Never drop a column or rename a table in the same release that switches application code."
  },
  {
    "id": "devops_fc_7",
    "subject": "DevOps",
    "category": "GitOps",
    "difficulty": "medium",
    "relatedTopicId": "devops_gitops-argocd",
    "tags": [
      "gitops",
      "pull-model",
      "argocd"
    ],
    "front": "Why is the GitOps Pull model safer than CI Push-based Kubernetes deployments?",
    "back": "With a Pull agent (ArgoCD/Flux) inside the cluster, external CI servers do NOT need long-lived cluster admin credentials, and continuous reconciliation auto-heals configuration drift.",
    "explanation": "CI only writes image tags to a Git repo, cleanly separating build trust from production deploy trust."
  },
  {
    "id": "devops_fc_8",
    "subject": "DevOps",
    "category": "CI/CD",
    "difficulty": "medium",
    "relatedTopicId": "devops_cicd-pipelines",
    "tags": [
      "cicd",
      "artifacts",
      "reproducibility"
    ],
    "front": "What does \"Build Once, Deploy Many\" mean in CI/CD pipelines?",
    "back": "Compile and package ONE immutable versioned artifact (e.g., tagged container digest `sha256:...`), then promote that identical artifact across dev -> staging -> prod with environment-specific config injected at runtime.",
    "explanation": "Rebuilding per environment risks dependency drift or broken tests between staging and production."
  },
  {
    "id": "doc_fc_6",
    "subject": "Docker",
    "category": "Networking",
    "difficulty": "medium",
    "relatedTopicId": "docker_networking-and-compose",
    "tags": [
      "docker-network",
      "dns",
      "bridge"
    ],
    "front": "Why do containers on a user-defined bridge network communicate by name while default `bridge` requires `--link` or IPs?",
    "back": "User-defined Docker bridge networks provide an embedded DNS resolver enabling automatic service-name discovery (e.g. `db:5432`) and better network isolation between stacks.",
    "explanation": "Docker Compose automatically creates a user-defined bridge network for every project."
  },
  {
    "id": "doc_fc_7",
    "subject": "Docker",
    "category": "Security",
    "difficulty": "medium",
    "relatedTopicId": "docker_container-security",
    "tags": [
      "docker",
      "non-root",
      "security"
    ],
    "front": "Why should production Dockerfiles explicitly configure a non-root `USER`?",
    "back": "By default, container processes run as UID 0 (`root`). If an attacker exploits an application vulnerability or escapes namespaces, running as an unprivileged UID limits host and filesystem blast radius.",
    "explanation": "Combine non-root `USER` with `read_only: true` root filesystem and `--cap-drop=ALL`."
  },
  {
    "id": "doc_fc_8",
    "subject": "Docker",
    "category": "Optimization",
    "difficulty": "easy",
    "relatedTopicId": "docker_dockerfile-best-practices",
    "tags": [
      "dockerignore",
      "build-context",
      "optimization"
    ],
    "front": "What problem does a `.dockerignore` file solve?",
    "back": "Prevents Docker CLI from tar-archiving and sending huge unneeded folders (`node_modules`, `.git`, `dist`, local `.env` secrets) as build context to the daemon, accelerating builds and preventing secret leaks.",
    "explanation": "Also improves layer caching because unrelated host edits won't invalidate `COPY . .` layers."
  },
  {
    "id": "k8s_fc_6",
    "subject": "Kubernetes",
    "category": "Scaling",
    "difficulty": "medium",
    "relatedTopicId": "kubernetes_troubleshooting-and-scaling",
    "tags": [
      "hpa",
      "requests-limits",
      "autoscaling"
    ],
    "front": "Why does the Horizontal Pod Autoscaler (HPA) require `resources.requests` to be defined on Pods?",
    "back": "HPA calculates utilization percentage relative to requested CPU/memory (`actual / request`). Without `requests` set on containers, HPA cannot compute utilization percentages and will refuse to scale.",
    "explanation": "Cluster Autoscaler reacts separately when Pods stay `Pending` due to insufficient node capacity."
  },
  {
    "id": "k8s_fc_7",
    "subject": "Kubernetes",
    "category": "Workloads",
    "difficulty": "medium",
    "relatedTopicId": "kubernetes_config-and-storage",
    "tags": [
      "statefulset",
      "deployment",
      "storage"
    ],
    "front": "When should you use a `StatefulSet` instead of a `Deployment` in Kubernetes?",
    "back": "For stateful databases or distributed systems (Kafka, etcd, PostgreSQL) requiring stable deterministic network hostnames (`pod-0`, `pod-1`), ordered startup/teardown, and persistent dedicated PVCs per replica.",
    "explanation": "StatefulSets require a Headless Service (`clusterIP: None`) for stable per-pod DNS records."
  },
  {
    "id": "k8s_fc_8",
    "subject": "Kubernetes",
    "category": "Troubleshooting",
    "difficulty": "hard",
    "relatedTopicId": "kubernetes_troubleshooting-and-scaling",
    "tags": [
      "crashloopbackoff",
      "pending",
      "debugging"
    ],
    "front": "How do you quickly differentiate why a Pod is stuck in `Pending` vs `CrashLoopBackOff`?",
    "back": "• `Pending`: Scheduler failed to place the Pod onto any node (insufficient CPU/RAM, node taint, unbound PVC) -> inspect `kubectl describe pod` Events.\n• `CrashLoopBackOff`: Container started and exited repeatedly -> inspect `kubectl logs <pod> --previous`.",
    "explanation": "Use `--previous` specifically to read stdout/stderr from the crashed container instance before restart."
  },
  {
    "id": "tf_fc_6",
    "subject": "Terraform",
    "category": "Lifecycle",
    "difficulty": "medium",
    "relatedTopicId": "terraform_lifecycle-and-drift",
    "tags": [
      "lifecycle",
      "create-before-destroy",
      "zero-downtime"
    ],
    "front": "What does `lifecycle { create_before_destroy = true }` accomplish in Terraform?",
    "back": "Reverses default replacement order: provisions the replacement resource (e.g., new EC2/ALB target or TLS certificate) BEFORE destroying the old one, preventing service outages during immutable replacements.",
    "explanation": "Combine with `prevent_destroy = true` on production RDS databases to block accidental drops."
  },
  {
    "id": "tf_fc_7",
    "subject": "Terraform",
    "category": "Iteration",
    "difficulty": "hard",
    "relatedTopicId": "terraform_iac-fundamentals-hcl",
    "tags": [
      "for-each",
      "count",
      "hcl"
    ],
    "front": "Why is `for_each` strongly preferred over `count` when creating multiple named cloud resources?",
    "back": "`count` keys state instances by numeric array index (`[0]`, `[1]`). Removing an element from the middle shifts indices and triggers destructive destroy/recreate cascades; `for_each` keys safely by map/set string keys.",
    "explanation": "Only use `count` for simple boolean toggles like `count = var.enable_waf ? 1 : 0`."
  },
  {
    "id": "tf_fc_8",
    "subject": "Terraform",
    "category": "Imports & Drift",
    "difficulty": "medium",
    "relatedTopicId": "terraform_lifecycle-and-drift",
    "tags": [
      "import",
      "drift",
      "state"
    ],
    "front": "How do you bring an existing manually created cloud resource under Terraform management without recreating it?",
    "back": "Declare an `import { to = ... id = \"...\" }` block (Terraform 1.5+) or run `terraform import`, write matching HCL resource config, and run `terraform plan` until zero changes remain.",
    "explanation": "Running `terraform plan -refresh-only` lets you inspect live drift cleanly before changing state."
  },
  {
    "id": "sec_fc_6",
    "subject": "DevSecOps",
    "category": "Secrets Management",
    "difficulty": "medium",
    "relatedTopicId": "devsecops_secrets-management",
    "tags": [
      "vault",
      "dynamic-secrets",
      "security"
    ],
    "front": "How do dynamic secrets in HashiCorp Vault improve security over static API keys?",
    "back": "Vault generates short-lived, per-workload credentials on demand (e.g., temporary Postgres credentials with 1h TTL) and automatically revokes them on lease expiry, eliminating shared stale passwords.",
    "explanation": "Even if an app pod leaks a lease token, its permissions expire quickly without manual rotation."
  },
  {
    "id": "sec_fc_7",
    "subject": "DevSecOps",
    "category": "Observability",
    "difficulty": "easy",
    "relatedTopicId": "devsecops_logging-and-elk",
    "tags": [
      "structured-logging",
      "elk",
      "correlation-id"
    ],
    "front": "Why should microservices emit structured JSON logs with a `correlationId` / `traceId`?",
    "back": "Machine-parseable JSON fields allow log aggregators (ELK / Loki) to index latency, status codes, and user IDs without fragile regexes, while `traceId` stitches logs across service hops cleanly.",
    "explanation": "Remember to scrub PII and authorization tokens inside centralized logger redaction middleware."
  },
  {
    "id": "sec_fc_8",
    "subject": "DevSecOps",
    "category": "Supply Chain Security",
    "difficulty": "medium",
    "relatedTopicId": "devsecops_sast-dast-sca",
    "tags": [
      "sbom",
      "cve",
      "supply-chain"
    ],
    "front": "What is an SBOM and why is it critical for incident response?",
    "back": "A Software Bill of Materials (SPDX / CycloneDX) inventories every direct and transitive library inside a build artifact. During zero-day outbreaks (like Log4j), teams query SBOMs immediately to find impacted services.",
    "explanation": "Pair SBOM generation with container signing (`cosign`) to guarantee provenance in CI/CD."
  },
  {
    "id": "sys_fc_6",
    "subject": "System Design",
    "category": "Scalability",
    "difficulty": "medium",
    "relatedTopicId": "system-design_horizontal-vs-vertical-scaling",
    "tags": [
      "sharding",
      "partitioning",
      "hotkey"
    ],
    "front": "What is the \"Hot Key\" (Celebrity) problem in database sharding and caching, and how do you mitigate it?",
    "back": "When one partition key (e.g., a celebrity profile or viral post) receives disproportionate traffic, one shard saturates. Mitigate via read-through L1 in-memory caches, key salting (`key#0..N`), or dedicated isolated shards.",
    "explanation": "Hash-based sharding distributes writes evenly overall but still concentrates single-ID bursts without key salting."
  },
  {
    "id": "sys_fc_7",
    "subject": "System Design",
    "category": "Distributed Consistency",
    "difficulty": "hard",
    "relatedTopicId": "system-design_message-brokers-kafka",
    "tags": [
      "outbox-pattern",
      "microservices",
      "consistency"
    ],
    "front": "How does the Transactional Outbox Pattern solve dual-write failures between a database and Kafka?",
    "back": "Instead of writing to DB and publishing to Kafka separately (which can half-fail), write the domain update AND an `outbox` event row inside the SAME local ACID DB transaction; a CDC relay (Debezium) publishes outbox rows reliably.",
    "explanation": "Guarantees at-least-once event delivery without slow distributed 2PC locks."
  },
  {
    "id": "sys_fc_8",
    "subject": "System Design",
    "category": "Caching",
    "difficulty": "hard",
    "relatedTopicId": "system-design_caching-and-redis",
    "tags": [
      "cache-stampede",
      "thundering-herd",
      "redis"
    ],
    "front": "What is a Cache Stampede (Thundering Herd) and two practical ways to prevent it?",
    "back": "When a popular cache key expires and thousands of concurrent requests miss and hit the database simultaneously. Prevent with single-flight request coalescing (per-key mutex lock), probabilistic early refresh, or stale-while-revalidate.",
    "explanation": "Also jitter cache TTLs (`baseTTL + random()`) so batch keys never expire simultaneously."
  }
];
