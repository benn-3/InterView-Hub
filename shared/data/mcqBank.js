// Canonical Master MCQ Question Bank (180 MCQs across 22 technical subjects)
// Single source of truth consumed by both client/ and server/.

export const canonicalMcqsData = [
  {
    "id": "mcq_1",
    "subject": "OOP",
    "question": "Which of the following concepts in OOP best describes the mechanism of wrapping code and data together into a single unit?",
    "options": [
      "Abstraction",
      "Encapsulation",
      "Polymorphism",
      "Inheritance"
    ],
    "answer": 1,
    "explanation": "Encapsulation is the process of binding data variables and methods together into a class, and restricting direct access using private access modifiers.",
    "difficulty": "easy",
    "tags": [
      "oop",
      "encapsulation",
      "fundamentals"
    ],
    "relatedTopicId": "oop_oop-interview-study-material"
  },
  {
    "id": "mcq_2",
    "subject": "OOP",
    "question": "What is runtime polymorphism achieved through in Java?",
    "options": [
      "Method Overloading",
      "Method Overriding",
      "Operator Overloading",
      "Static Binding"
    ],
    "answer": 1,
    "explanation": "In Java, runtime polymorphism (dynamic method dispatch) is achieved through Method Overriding, where a subclass provides a specific implementation of a method declared in its superclass.",
    "difficulty": "medium",
    "tags": [
      "oop",
      "polymorphism",
      "java"
    ],
    "relatedTopicId": "oop_polymorphism"
  },
  {
    "id": "mcq_9",
    "subject": "OOP",
    "question": "Can you override a static method in Java?",
    "options": [
      "Yes, it behaves identically to non-static methods",
      "No, static methods belong to the class and are hidden (method hiding), not overridden",
      "Yes, if you use the @Override annotation",
      "Only if the method is marked protected"
    ],
    "answer": 1,
    "explanation": "Static methods are resolved at compile time using static binding. Defining a static method with the same signature in a subclass hides the parent method rather than overriding it.",
    "difficulty": "hard",
    "tags": [
      "oop",
      "java",
      "static"
    ],
    "relatedTopicId": "oop_oop-interview-study-material"
  },
  {
    "id": "oop_mcq_4",
    "subject": "OOP",
    "question": "Which SOLID principle is violated when a derived class alters the expected behavior of a base class method such that callers break when the base reference points to the derived instance?",
    "options": [
      "Single Responsibility Principle",
      "Open/Closed Principle",
      "Liskov Substitution Principle",
      "Interface Segregation Principle"
    ],
    "answer": 2,
    "explanation": "The Liskov Substitution Principle states that objects of a superclass should be replaceable with objects of a subclass without breaking application correctness.",
    "difficulty": "medium",
    "tags": [
      "oop",
      "solid",
      "lsp"
    ],
    "relatedTopicId": "oop_oop-interview-study-material"
  },
  {
    "id": "oop_mcq_5",
    "subject": "OOP",
    "question": "Why is the \"volatile\" keyword required for the instance reference in the Double-Checked Locking Singleton pattern in Java?",
    "options": [
      "To force the JVM to keep the object in Metaspace",
      "To prevent the JVM and CPU from reordering instructions during object initialization",
      "To automatically invoke garbage collection when idle",
      "To make the object cloneable across threads"
    ],
    "answer": 1,
    "explanation": "Instruction reordering can cause thread B to observe a non-null reference before thread A has finished executing the constructor. The volatile keyword establishes a happens-before memory barrier.",
    "difficulty": "hard",
    "tags": [
      "oop",
      "singleton",
      "concurrency"
    ],
    "relatedTopicId": "oop_oop-interview-study-material"
  },
  {
    "id": "mcq_6",
    "subject": "DSA",
    "question": "What is the average time complexity of searching an element in a balanced Binary Search Tree (AVL / Red-Black Tree)?",
    "options": [
      "O(1)",
      "O(log n)",
      "O(n)",
      "O(n log n)"
    ],
    "answer": 1,
    "explanation": "In a self-balancing binary search tree, the height is guaranteed to be logarithmic (h = O(log n)), making search, insertion, and deletion O(log n).",
    "difficulty": "easy",
    "tags": [
      "dsa",
      "trees",
      "complexity"
    ],
    "relatedTopicId": "dsa_trees-and-graphs"
  },
  {
    "id": "dsa_mcq_2",
    "subject": "DSA",
    "category": "Hashing",
    "question": "What is the worst-case time complexity of lookup in a Hash Table if all n elements hash to the same bucket (using simple linked list separate chaining)?",
    "options": [
      "O(1)",
      "O(log n)",
      "O(n)",
      "O(n²)"
    ],
    "answer": 2,
    "explanation": "When all elements collide into the same bucket in a linked list, search degrades into a linear scan through the chain, taking O(n) time.",
    "difficulty": "easy",
    "tags": [
      "dsa",
      "hashing",
      "complexity"
    ],
    "relatedTopicId": "dsa_hash-tables"
  },
  {
    "id": "dsa_mcq_3",
    "subject": "DSA",
    "question": "Which sorting algorithm is guaranteed to have O(n log n) time complexity in the worst case AND is stable?",
    "options": [
      "QuickSort",
      "MergeSort",
      "HeapSort",
      "SelectionSort"
    ],
    "answer": 1,
    "explanation": "MergeSort guarantees O(n log n) in all cases (best, average, worst) and preserves the relative order of equal elements (stable). QuickSort is O(n²) worst-case; HeapSort is not stable.",
    "difficulty": "medium",
    "tags": [
      "dsa",
      "sorting",
      "mergesort"
    ],
    "relatedTopicId": "dsa_sorting-and-searching"
  },
  {
    "id": "dsa_mcq_4",
    "subject": "DSA",
    "question": "Which graph traversal algorithm guarantees finding the shortest path between two vertices in an UNWEIGHTED graph?",
    "options": [
      "Depth-First Search (DFS)",
      "Breadth-First Search (BFS)",
      "Kruskal's Algorithm",
      "Tarjan's Algorithm"
    ],
    "answer": 1,
    "explanation": "BFS explores vertices layer-by-layer in order of increasing distance from the source, guaranteeing that the first time a target vertex is reached, the path is shortest in an unweighted graph.",
    "difficulty": "easy",
    "tags": [
      "dsa",
      "graphs",
      "bfs"
    ],
    "relatedTopicId": "dsa_trees-and-graphs"
  },
  {
    "id": "dsa_mcq_5",
    "subject": "DSA",
    "question": "What is the time complexity to build a Binary Heap from an arbitrary array of n integers using the bottom-up Heapify approach?",
    "options": [
      "O(n log n)",
      "O(n)",
      "O(log n)",
      "O(n²)"
    ],
    "answer": 1,
    "explanation": "Building a heap bottom-up requires O(n) time because the majority of nodes are near the leaves and require few down-heap operations (converging mathematical series).",
    "difficulty": "medium",
    "tags": [
      "dsa",
      "heaps",
      "complexity"
    ],
    "relatedTopicId": "dsa_trees-and-graphs"
  },
  {
    "id": "mcq_4",
    "subject": "DBMS",
    "question": "Which normal form eliminates transitive functional dependencies?",
    "options": [
      "First Normal Form (1NF)",
      "Second Normal Form (2NF)",
      "Third Normal Form (3NF)",
      "Boyce-Codd Normal Form (BCNF)"
    ],
    "answer": 2,
    "explanation": "3NF requires that a relation is in 2NF and no non-prime attribute is transitively dependent on the primary key (X -> Y and Y -> Z where Z is non-prime).",
    "difficulty": "medium",
    "tags": [
      "dbms",
      "normalization",
      "3nf"
    ],
    "relatedTopicId": "dbms_normalization"
  },
  {
    "id": "dbms_mcq_2",
    "subject": "DBMS",
    "question": "Which property of ACID transactions is guaranteed by Write-Ahead Logging (WAL) and Redo Logs upon system reboot after a power crash?",
    "options": [
      "Atomicity",
      "Consistency",
      "Isolation",
      "Durability"
    ],
    "answer": 3,
    "explanation": "Durability ensures that once a transaction has committed, its changes survive system crashes. WAL guarantees all committed operations are stored sequentially on disk and replayed during recovery.",
    "difficulty": "medium",
    "tags": [
      "dbms",
      "acid",
      "durability"
    ],
    "relatedTopicId": "dbms_transactions-and-concurrency"
  },
  {
    "id": "dbms_mcq_3",
    "subject": "DBMS",
    "question": "In MySQL InnoDB and PostgreSQL, what does MVCC stand for and what is its primary benefit?",
    "options": [
      "Multi-Variable Column Check; improves schema validation",
      "Multi-Version Concurrency Control; readers do not block writers and writers do not block readers",
      "Maximum Velocity Cluster Cache; speeds up full table scans",
      "Memory Virtualized Consistency Controller; manages buffer pool RAM"
    ],
    "answer": 1,
    "explanation": "MVCC maintains multiple versions of database rows with transaction timestamps so readers see a consistent snapshot without acquiring exclusive locks on rows.",
    "difficulty": "medium",
    "tags": [
      "dbms",
      "mvcc",
      "concurrency"
    ],
    "relatedTopicId": "dbms_transactions-and-concurrency"
  },
  {
    "id": "dbms_mcq_4",
    "subject": "DBMS",
    "question": "How many Clustered Indexes can exist on a single database table in MySQL InnoDB / SQL Server?",
    "options": [
      "Only 1",
      "Up to 16",
      "Unlimited",
      "One per foreign key column"
    ],
    "answer": 0,
    "explanation": "Because a clustered index determines the physical storage ordering of data rows on disk, a table can only be physically ordered in one way, permitting only ONE clustered index.",
    "difficulty": "easy",
    "tags": [
      "dbms",
      "indexing",
      "clustered-index"
    ],
    "relatedTopicId": "dbms_indexing-and-storage"
  },
  {
    "id": "dbms_mcq_5",
    "subject": "DBMS",
    "question": "Which transaction isolation level prevents Dirty Reads and Non-Repeatable Reads, but is vulnerable to Phantom Reads under the ANSI SQL standard?",
    "options": [
      "Read Uncommitted",
      "Read Committed",
      "Repeatable Read",
      "Serializable"
    ],
    "answer": 2,
    "explanation": "Repeatable Read guarantees that data re-read within a transaction returns identical values, preventing dirty and non-repeatable reads. New matching rows inserted by other transactions (phantom reads) are traditionally possible.",
    "difficulty": "hard",
    "tags": [
      "dbms",
      "isolation-levels",
      "transactions"
    ],
    "relatedTopicId": "dbms_transactions-and-concurrency"
  },
  {
    "id": "mcq_5",
    "subject": "SQL",
    "question": "Which SQL clause is used to filter records resulting from an aggregate function like COUNT() or AVG()?",
    "options": [
      "WHERE",
      "HAVING",
      "GROUP BY",
      "ORDER BY"
    ],
    "answer": 1,
    "explanation": "The WHERE clause cannot be used with aggregate functions directly; HAVING is specifically designed to filter groups created by GROUP BY or aggregated expressions.",
    "difficulty": "easy",
    "tags": [
      "sql",
      "queries",
      "aggregates"
    ],
    "relatedTopicId": "sql_joins-and-queries"
  },
  {
    "id": "sql_mcq_2",
    "subject": "SQL",
    "question": "What is the result of evaluating the condition: `WHERE column_name = NULL` in SQL?",
    "options": [
      "TRUE for all rows where column_name has no value",
      "FALSE for all rows",
      "UNKNOWN for all rows (evaluates to non-matching)",
      "Syntax Error"
    ],
    "answer": 2,
    "explanation": "In SQL Three-Valued Logic, any equality comparison with NULL evaluates to UNKNOWN. To test for null values, you must use `IS NULL` or `IS NOT NULL`.",
    "difficulty": "medium",
    "tags": [
      "sql",
      "null",
      "logic"
    ],
    "relatedTopicId": "sql_joins-and-queries"
  },
  {
    "id": "sql_mcq_3",
    "subject": "SQL",
    "question": "Which Window Function assigns consecutive integers to rows sharing identical values without skipping any subsequent rank numbers?",
    "options": [
      "RANK()",
      "DENSE_RANK()",
      "ROW_NUMBER()",
      "NTILE()"
    ],
    "answer": 1,
    "explanation": "DENSE_RANK() assigns identical ranks to tied rows and numbers the next distinct value with the immediately following integer (e.g. 1, 2, 2, 3), whereas RANK() skips (e.g. 1, 2, 2, 4).",
    "difficulty": "medium",
    "tags": [
      "sql",
      "window-functions",
      "dense-rank"
    ],
    "relatedTopicId": "sql_window-functions"
  },
  {
    "id": "sql_mcq_4",
    "subject": "SQL",
    "question": "What type of JOIN returns all records when there is a match in either left or right table records, filling missing attributes with NULL?",
    "options": [
      "INNER JOIN",
      "CROSS JOIN",
      "FULL OUTER JOIN",
      "NATURAL JOIN"
    ],
    "answer": 2,
    "explanation": "FULL OUTER JOIN combines the results of both LEFT JOIN and RIGHT JOIN, returning all rows from both tables and filling missing sides with NULL.",
    "difficulty": "easy",
    "tags": [
      "sql",
      "joins",
      "outer-join"
    ],
    "relatedTopicId": "sql_joins-and-queries"
  },
  {
    "id": "sql_mcq_5",
    "subject": "SQL",
    "question": "What is the logical order of processing in a SQL SELECT statement?",
    "options": [
      "SELECT -> FROM -> WHERE -> GROUP BY -> HAVING -> ORDER BY",
      "FROM -> WHERE -> GROUP BY -> HAVING -> SELECT -> ORDER BY",
      "FROM -> SELECT -> WHERE -> HAVING -> GROUP BY -> ORDER BY",
      "WHERE -> FROM -> GROUP BY -> SELECT -> HAVING -> ORDER BY"
    ],
    "answer": 1,
    "explanation": "The logical order starts with FROM/JOINs, filters rows via WHERE, groups rows with GROUP BY, filters groups with HAVING, projects columns in SELECT, and finally orders the output in ORDER BY.",
    "difficulty": "medium",
    "tags": [
      "sql",
      "execution-order",
      "fundamentals"
    ],
    "relatedTopicId": "sql_joins-and-queries"
  },
  {
    "id": "os_mcq_1",
    "subject": "OS",
    "question": "Which of the following is shared among all threads belonging to the same process?",
    "options": [
      "Stack memory",
      "Program Counter (PC)",
      "Heap memory and open file descriptors",
      "CPU Register values"
    ],
    "answer": 2,
    "explanation": "Threads of the same process share the process address space (Heap, global data) and open file descriptors, but each thread has its own private Stack, Program Counter, and CPU Registers.",
    "difficulty": "easy",
    "tags": [
      "os",
      "threads",
      "processes"
    ],
    "relatedTopicId": "os_process-management"
  },
  {
    "id": "os_mcq_2",
    "subject": "OS",
    "question": "What hardware condition triggers a Page Fault in an operating system?",
    "options": [
      "The requested page table entry has its valid/present bit set to 0",
      "The CPU executes an illegal arithmetic instruction",
      "A process attempts to divide an integer by zero",
      "The disk drive runs out of sectors"
    ],
    "answer": 0,
    "explanation": "When the MMU attempts to translate a virtual address whose page table entry has a valid/present bit of 0 (not in physical RAM), it raises a Page Fault hardware interrupt to the kernel.",
    "difficulty": "medium",
    "tags": [
      "os",
      "virtual-memory",
      "page-fault"
    ],
    "relatedTopicId": "os_memory-and-virtual-memory"
  },
  {
    "id": "os_mcq_3",
    "subject": "OS",
    "question": "Which of the following is NOT one of the 4 Coffman conditions required for a Deadlock?",
    "options": [
      "Mutual Exclusion",
      "Hold and Wait",
      "Circular Wait",
      "Preemptive Scheduling"
    ],
    "answer": 3,
    "explanation": "The 4 conditions are Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait. Preemptive scheduling actually prevents or breaks deadlocks.",
    "difficulty": "medium",
    "tags": [
      "os",
      "deadlocks",
      "coffman"
    ],
    "relatedTopicId": "os_concurrency-and-deadlocks"
  },
  {
    "id": "os_mcq_4",
    "subject": "OS",
    "question": "What is Thrashing in an operating system?",
    "options": [
      "Multiple threads attempting to write to the same file simultaneously",
      "A state where the CPU spends more time swapping pages in/out of disk than executing instructions",
      "High network bandwidth saturation caused by broadcast packets",
      "A disk head crashing into the magnetic platter"
    ],
    "answer": 1,
    "explanation": "Thrashing occurs when total memory demanded exceeds physical RAM, causing the system to constantly page-fault and swap memory pages back and forth from disk.",
    "difficulty": "easy",
    "tags": [
      "os",
      "virtual-memory",
      "thrashing"
    ],
    "relatedTopicId": "os_memory-and-virtual-memory"
  },
  {
    "id": "os_mcq_5",
    "subject": "OS",
    "question": "What is the primary difference between a Mutex and a Binary Semaphore?",
    "options": [
      "A Semaphore works only on single-core CPUs",
      "A Mutex has ownership semantics (only the thread that locked it can unlock it); a Semaphore can be signaled by any thread",
      "A Mutex can take any integer value; a Semaphore is strictly 0 or 1",
      "There is no difference"
    ],
    "answer": 1,
    "explanation": "A Mutex enforces strict thread ownership for mutual exclusion in critical sections. A Semaphore is a signaling mechanism without ownership, allowing any thread to signal (release) it.",
    "difficulty": "hard",
    "tags": [
      "os",
      "concurrency",
      "mutex-semaphore"
    ],
    "relatedTopicId": "os_concurrency-and-deadlocks"
  },
  {
    "id": "net_mcq_1",
    "subject": "Networks",
    "question": "What is the exact sequence of packet flags exchanged during a standard TCP connection establishment?",
    "options": [
      "ACK -> SYN -> SYN-ACK",
      "SYN -> SYN-ACK -> ACK",
      "FIN -> ACK -> FIN-ACK",
      "SYN -> ACK -> DATA"
    ],
    "answer": 1,
    "explanation": "The TCP Three-Way Handshake consists of: Client sends SYN, Server replies with SYN-ACK, and Client completes connection with ACK.",
    "difficulty": "easy",
    "tags": [
      "networks",
      "tcp",
      "handshake"
    ],
    "relatedTopicId": "networks_tcp-ip-and-osi"
  },
  {
    "id": "net_mcq_2",
    "subject": "Networks",
    "question": "Which protocol improvement enables HTTP/3 to eliminate Head-of-Line (HOL) blocking at the transport layer?",
    "options": [
      "Running over TLS 1.3 over TCP",
      "Running over QUIC built on top of UDP",
      "Compressing headers using HPACK",
      "Increasing TCP window size to 64KB"
    ],
    "answer": 1,
    "explanation": "HTTP/3 uses QUIC over UDP. In QUIC, independent streams are multiplexed without sharing a single TCP congestion window, so a lost packet on one stream does not block other streams.",
    "difficulty": "medium",
    "tags": [
      "networks",
      "http3",
      "quic"
    ],
    "relatedTopicId": "networks_http-and-tls"
  },
  {
    "id": "net_mcq_3",
    "subject": "Networks",
    "question": "What DNS record type maps a domain name directly to an IPv4 address?",
    "options": [
      "AAAA Record",
      "CNAME Record",
      "A Record",
      "MX Record"
    ],
    "answer": 2,
    "explanation": "An A (Address) record maps a hostname to a 32-bit IPv4 address. An AAAA record maps to an IPv6 address.",
    "difficulty": "easy",
    "tags": [
      "networks",
      "dns",
      "a-record"
    ],
    "relatedTopicId": "networks_http-and-tls"
  },
  {
    "id": "net_mcq_4",
    "subject": "Networks",
    "question": "Why does a client entering the TCP TIME_WAIT state wait for a duration equal to 2MSL (Maximum Segment Lifetime)?",
    "options": [
      "To allow the CPU cache to cool down",
      "To ensure the final ACK reached the server and any lingering duplicate packets in the network dissipate",
      "To renegotiate the TLS encryption cipher",
      "To calculate the round-trip latency for the next socket"
    ],
    "answer": 1,
    "explanation": "TIME_WAIT lasts 2 * MSL (typically 60-120 seconds) to ensure that the final ACK is received by the server (resending it if lost) and that old delayed segments die off before the port is reused.",
    "difficulty": "hard",
    "tags": [
      "networks",
      "tcp",
      "time-wait"
    ],
    "relatedTopicId": "networks_tcp-ip-and-osi"
  },
  {
    "id": "net_mcq_5",
    "subject": "Networks",
    "question": "How many usable host IP addresses are available in a subnet with CIDR notation 192.168.1.0/26?",
    "options": [
      "64",
      "62",
      "30",
      "126"
    ],
    "answer": 1,
    "explanation": "A /26 prefix leaves 32 - 26 = 6 host bits. 2^6 = 64 total addresses. Subtracting 2 (network address and broadcast address) yields 62 usable host addresses.",
    "difficulty": "medium",
    "tags": [
      "networks",
      "cidr",
      "subnetting"
    ],
    "relatedTopicId": "networks_tcp-ip-and-osi"
  },
  {
    "id": "web_mcq_1",
    "subject": "WebDev",
    "question": "In the JavaScript Event Loop, which queue has highest priority and is completely drained immediately after the call stack empties?",
    "options": [
      "Macrotask Queue (setTimeout, setInterval)",
      "Microtask Queue (Promises, queueMicrotask)",
      "I/O Polling Queue",
      "Rendering Pipeline Queue"
    ],
    "answer": 1,
    "explanation": "The Microtask Queue is processed completely until empty before the Event Loop picks the next macrotask from the Task Queue.",
    "difficulty": "medium",
    "tags": [
      "webdev",
      "javascript",
      "event-loop"
    ],
    "relatedTopicId": "webdev_frontend-architecture"
  },
  {
    "id": "web_mcq_2",
    "subject": "WebDev",
    "question": "Which HTTP header prevents cross-site scripts from reading session cookies via `document.cookie`?",
    "options": [
      "SameSite=Strict",
      "Secure",
      "HttpOnly",
      "X-XSS-Protection"
    ],
    "answer": 2,
    "explanation": "Setting the HttpOnly flag on Set-Cookie instructs the browser to block JavaScript client code from reading or accessing the cookie, mitigating XSS cookie theft.",
    "difficulty": "easy",
    "tags": [
      "webdev",
      "security",
      "cookies"
    ],
    "relatedTopicId": "webdev_web-security"
  },
  {
    "id": "web_mcq_3",
    "subject": "WebDev",
    "question": "What is the primary difference between `Cache-Control: no-cache` and `Cache-Control: no-store`?",
    "options": [
      "no-cache stores the asset but requires server validation before reuse; no-store forbids saving any copy to disk/cache",
      "no-cache is for images; no-store is for JSON APIs",
      "no-store allows CDN caching but disables browser caching",
      "They are identical"
    ],
    "answer": 0,
    "explanation": "no-cache allows browsers and caches to store the response, but mandates revalidation (via ETag/Last-Modified) before serving it. no-store prohibits caching completely.",
    "difficulty": "medium",
    "tags": [
      "webdev",
      "http",
      "caching"
    ],
    "relatedTopicId": "webdev_frontend-architecture"
  },
  {
    "id": "web_mcq_4",
    "subject": "WebDev",
    "question": "What HTTP method is sent by modern browsers as a CORS preflight check prior to sending complex requests?",
    "options": [
      "HEAD",
      "GET",
      "OPTIONS",
      "TRACE"
    ],
    "answer": 2,
    "explanation": "The browser sends an HTTP OPTIONS preflight request to verify allowed origins, methods, and headers before executing non-simple cross-origin requests.",
    "difficulty": "easy",
    "tags": [
      "webdev",
      "cors",
      "preflight"
    ],
    "relatedTopicId": "webdev_web-security"
  },
  {
    "id": "web_mcq_5",
    "subject": "WebDev",
    "question": "What is the key benefit of GraphQL over REST when designing APIs for mobile applications with limited cellular bandwidth?",
    "options": [
      "GraphQL automatically encrypts all responses with TLS 1.3",
      "GraphQL eliminates Over-fetching and Under-fetching by letting clients request only needed fields in a single query",
      "GraphQL does not require a backend web server",
      "GraphQL uses binary compression by default"
    ],
    "answer": 1,
    "explanation": "GraphQL allows the mobile client to declare the exact JSON shape and fields it requires, eliminating over-fetching of unnecessary data and reducing multiple sequential roundtrips.",
    "difficulty": "easy",
    "tags": [
      "webdev",
      "graphql",
      "rest"
    ],
    "relatedTopicId": "webdev_rest-and-graphql"
  },
  {
    "id": "mcq_10",
    "subject": "Linux",
    "question": "Which Linux command is used to inspect memory usage in real-time along with process CPU consumption?",
    "options": [
      "df -h",
      "top (or htop)",
      "chmod",
      "grep"
    ],
    "answer": 1,
    "explanation": "The top/htop command provides an interactive real-time view of running system processes, CPU, memory consumption, swap space, and uptime.",
    "difficulty": "easy",
    "tags": [
      "linux",
      "os",
      "cli"
    ],
    "relatedTopicId": "linux_process-and-system-monitoring"
  },
  {
    "id": "linux_mcq_2",
    "subject": "Linux",
    "question": "What numeric signal value is sent by the Linux kernel for an immediate, uncatchable process kill (SIGKILL)?",
    "options": [
      "Signal 1 (SIGHUP)",
      "Signal 9 (SIGKILL)",
      "Signal 15 (SIGTERM)",
      "Signal 2 (SIGINT)"
    ],
    "answer": 1,
    "explanation": "SIGKILL is Signal 9. It cannot be caught, handled, or ignored by the process; the kernel terminates the process immediately.",
    "difficulty": "easy",
    "tags": [
      "linux",
      "signals",
      "sigkill"
    ],
    "relatedTopicId": "linux_process-and-system-monitoring"
  },
  {
    "id": "linux_mcq_3",
    "subject": "Linux",
    "question": "What file permissions are granted by the command `chmod 644 document.txt`?",
    "options": [
      "Owner: rwx, Group: r-x, Others: r-x",
      "Owner: rw-, Group: r--, Others: r--",
      "Owner: r--, Group: rw-, Others: rw-",
      "Owner: rw-, Group: rw-, Others: rw-"
    ],
    "answer": 1,
    "explanation": "6 (4+2 = rw-), 4 (4 = r--), 4 (4 = r--). Owner has read/write; Group and Others have read-only access.",
    "difficulty": "easy",
    "tags": [
      "linux",
      "permissions",
      "chmod"
    ],
    "relatedTopicId": "linux_permissions-and-file-management"
  },
  {
    "id": "linux_mcq_4",
    "subject": "Linux",
    "question": "What happens to the data of a file if you delete the original file when a Hard Link to it exists?",
    "options": [
      "The data is permanently deleted immediately",
      "The hard link turns into a broken link",
      "The data remains completely intact and accessible through the hard link until its link count reaches zero",
      "The kernel throws an I/O error"
    ],
    "answer": 2,
    "explanation": "A hard link points directly to the file Inode. The OS only frees the inode and disk blocks when the link count reaches 0 and no active file descriptors reference it.",
    "difficulty": "medium",
    "tags": [
      "linux",
      "hard-link",
      "inodes"
    ],
    "relatedTopicId": "linux_permissions-and-file-management"
  },
  {
    "id": "linux_mcq_5",
    "subject": "Linux",
    "question": "What does a high Linux \"Load Average\" accompanied by low CPU utilization typically indicate?",
    "options": [
      "Memory corruption in L1 cache",
      "Processes waiting on Disk I/O (high iowait in Uninterruptible Sleep D state)",
      "A network cable has disconnected",
      "The system is idle"
    ],
    "answer": 1,
    "explanation": "Load Average includes processes waiting in the CPU run queue AND processes in Uninterruptible Sleep (D state), typically blocked waiting for slow disk read/writes.",
    "difficulty": "medium",
    "tags": [
      "linux",
      "load-average",
      "troubleshooting"
    ],
    "relatedTopicId": "linux_process-and-system-monitoring"
  },
  {
    "id": "mcq_8",
    "subject": "AWS",
    "question": "Which AWS storage service provides scalable block-level storage designed for use with EC2 instances?",
    "options": [
      "Amazon S3",
      "Amazon EBS (Elastic Block Store)",
      "Amazon EFS",
      "Amazon Glacier"
    ],
    "answer": 1,
    "explanation": "Amazon Elastic Block Store (EBS) provides persistent block storage volumes for use with Amazon EC2 instances.",
    "difficulty": "easy",
    "tags": [
      "aws",
      "cloud",
      "storage"
    ],
    "relatedTopicId": "aws_storage-s3-ebs"
  },
  {
    "id": "aws_mcq_2",
    "subject": "AWS",
    "question": "Why should Amazon EC2 instances use IAM Roles rather than storing IAM User credentials in application config files?",
    "options": [
      "IAM Roles cost less money than IAM Users",
      "IAM Roles automatically issue and rotate short-lived temporary security credentials via STS, eliminating hardcoded secret leaks",
      "IAM Users cannot access S3 buckets",
      "IAM Roles allow EC2 instances to bypass all VPC security groups"
    ],
    "answer": 1,
    "explanation": "IAM Roles provide temporary credentials through the EC2 metadata service and AWS STS, automatically rotated with zero static credentials stored on instance disk.",
    "difficulty": "medium",
    "tags": [
      "aws",
      "iam",
      "security"
    ],
    "relatedTopicId": "aws_iam-and-security"
  },
  {
    "id": "aws_mcq_3",
    "subject": "AWS",
    "question": "What is the primary difference between an RDS Multi-AZ deployment and an RDS Read Replica?",
    "options": [
      "Multi-AZ is synchronous replication for disaster recovery/failover (standby cannot be queried); Read Replicas are asynchronous for scaling read queries",
      "Multi-AZ can only be deployed across different AWS regions",
      "Read Replicas automatically fail over within 30 seconds with zero data loss",
      "Multi-AZ is for NoSQL databases only"
    ],
    "answer": 0,
    "explanation": "Multi-AZ provides synchronous replication to an inactive standby instance for high availability/failover. Read Replicas use asynchronous replication to serve read traffic and scale performance.",
    "difficulty": "medium",
    "tags": [
      "aws",
      "rds",
      "databases"
    ],
    "relatedTopicId": "aws_core-services"
  },
  {
    "id": "aws_mcq_4",
    "subject": "AWS",
    "question": "What networking component is required in a Public Subnet to allow EC2 instances in a Private Subnet to initiate outbound internet requests without receiving inbound connections?",
    "options": [
      "Internet Gateway (IGW)",
      "NAT Gateway (Network Address Translation)",
      "VPC Peering Connection",
      "Egress-Only Internet Gateway"
    ],
    "answer": 1,
    "explanation": "A NAT Gateway deployed in a public subnet translates private IP addresses and forwards outbound traffic to the Internet Gateway, while preventing outside hosts from initiating direct inbound connections.",
    "difficulty": "medium",
    "tags": [
      "aws",
      "vpc",
      "networking"
    ],
    "relatedTopicId": "aws_networking-vpc"
  },
  {
    "id": "aws_mcq_5",
    "subject": "AWS",
    "question": "What Amazon S3 storage class automatically transitions objects between frequent and infrequent access tiers to optimize cost without retrieval fees?",
    "options": [
      "S3 Standard-IA",
      "S3 Glacier Instant Retrieval",
      "S3 Intelligent-Tiering",
      "S3 One Zone-IA"
    ],
    "answer": 2,
    "explanation": "S3 Intelligent-Tiering monitors access patterns and automatically moves data between access tiers to save money without performance impact or retrieval fees.",
    "difficulty": "easy",
    "tags": [
      "aws",
      "s3",
      "storage"
    ],
    "relatedTopicId": "aws_storage-s3-ebs"
  },
  {
    "id": "mcq_7",
    "subject": "DevOps",
    "question": "What is the primary difference between a Docker container and a Virtual Machine?",
    "options": [
      "Containers run on hypervisors, whereas VMs run on the host kernel directly",
      "Containers share the host OS kernel and are lightweight, while VMs contain a full guest OS on top of a hypervisor",
      "Containers cannot be networked, while VMs can",
      "VMs take less memory and startup time than containers"
    ],
    "answer": 1,
    "explanation": "Containers virtualize at the operating system level, sharing the host OS kernel via namespaces and cgroups, making them much faster and lighter than hardware-virtualized VMs.",
    "difficulty": "medium",
    "tags": [
      "devops",
      "docker",
      "containers"
    ],
    "relatedTopicId": "devops_cicd-pipelines"
  },
  {
    "id": "devops_mcq_2",
    "subject": "DevOps",
    "question": "In a Blue/Green deployment strategy, how is traffic switched over to the newly deployed release?",
    "options": [
      "Servers are rebooted one by one in rolling batches",
      "The load balancer / router updates its target to route 100% of traffic from the Blue environment to the Green environment",
      "Code is compiled directly on production servers",
      "Traffic is mirrored for 48 hours before terminating Blue"
    ],
    "answer": 1,
    "explanation": "Blue/Green deployment maintains two identical production environments. Once Green is verified, traffic is switched instantly at the router level, enabling near-instant zero-downtime cutover and easy rollback.",
    "difficulty": "easy",
    "tags": [
      "devops",
      "deployments",
      "blue-green"
    ],
    "relatedTopicId": "devops_cicd-pipelines"
  },
  {
    "id": "devops_mcq_3",
    "subject": "DevOps",
    "question": "Which of the following is NOT one of the 4 DORA (DevOps Research and Assessment) core metrics?",
    "options": [
      "Deployment Frequency",
      "Lead Time for Changes",
      "Lines of Code Written per Day",
      "Change Failure Rate"
    ],
    "answer": 2,
    "explanation": "The 4 DORA metrics are: Deployment Frequency, Lead Time for Changes, Change Failure Rate, and Time to Restore Service (MTTR). Lines of code is an antipattern metric.",
    "difficulty": "easy",
    "tags": [
      "devops",
      "dora",
      "metrics"
    ],
    "relatedTopicId": "devops_cicd-pipelines"
  },
  {
    "id": "devops_mcq_4",
    "subject": "DevOps",
    "question": "What Git development model favors frequent, small commits directly into a single shared branch protected by automated CI tests and feature flags?",
    "options": [
      "GitFlow",
      "Trunk-Based Development",
      "Forking Workflow",
      "Subversion Branching"
    ],
    "answer": 1,
    "explanation": "Trunk-Based Development avoids long-lived feature branches, encouraging developers to merge small, frequent commits into the main branch to prevent merge conflicts.",
    "difficulty": "medium",
    "tags": [
      "devops",
      "git",
      "trunk-based"
    ],
    "relatedTopicId": "devops_cicd-pipelines"
  },
  {
    "id": "devops_mcq_5",
    "subject": "DevOps",
    "question": "What is GitOps, as implemented by tools like ArgoCD and Flux?",
    "options": [
      "Hosting Git repositories on private hardware",
      "An operational model where Git is the single source of truth for desired infrastructure, and an in-cluster operator reconciles live state to match Git",
      "A plugin for GitHub to write pull requests automatically",
      "A disaster recovery backup script for Git repositories"
    ],
    "answer": 1,
    "explanation": "GitOps uses declarative manifests stored in Git as the definitive source of truth. Continuous reconciliation agents pull changes and synchronize Kubernetes cluster state.",
    "difficulty": "medium",
    "tags": [
      "devops",
      "gitops",
      "argocd"
    ],
    "relatedTopicId": "devops_gitops-argocd"
  },
  {
    "id": "doc_mcq_1",
    "subject": "Docker",
    "question": "Which Linux kernel feature is responsible for isolating process IDs, network interfaces, and mount points in Docker containers?",
    "options": [
      "Control Groups (cgroups)",
      "Namespaces",
      "SELinux",
      "AppArmor"
    ],
    "answer": 1,
    "explanation": "Linux Namespaces provide process, network, mount, user, and IPC isolation. cgroups enforce resource consumption limits (CPU, RAM).",
    "difficulty": "medium",
    "tags": [
      "docker",
      "kernel",
      "namespaces"
    ],
    "relatedTopicId": "docker_docker-architecture"
  },
  {
    "id": "doc_mcq_2",
    "subject": "Docker",
    "question": "Why should you place `COPY package*.json ./` and `RUN npm install` BEFORE `COPY . .` in a Dockerfile?",
    "options": [
      "Node.js fails if source code is copied first",
      "To leverage Docker layer caching so npm install is only re-run when dependencies change, not on every code edit",
      "To reduce memory usage during compilation",
      "To automatically run vulnerability scans"
    ],
    "answer": 1,
    "explanation": "Docker caches image layers sequentially. Copying manifests first ensures the heavy dependency installation step is cached until package.json itself is modified.",
    "difficulty": "easy",
    "tags": [
      "docker",
      "caching",
      "dockerfile"
    ],
    "relatedTopicId": "docker_dockerfile-best-practices"
  },
  {
    "id": "doc_mcq_3",
    "subject": "Docker",
    "question": "What happens to files written to a container's writable layer when the container is deleted (`docker rm`)?",
    "options": [
      "They are automatically moved to /tmp on the host",
      "They are permanently deleted along with the container lifecycle",
      "They are uploaded to Docker Hub",
      "They are converted into a Docker Volume"
    ],
    "answer": 1,
    "explanation": "Data written directly to the container writable layer is ephemeral and destroyed when the container is removed. Persistent data must be written to Docker Volumes or Bind Mounts.",
    "difficulty": "easy",
    "tags": [
      "docker",
      "storage",
      "volumes"
    ],
    "relatedTopicId": "docker_volumes-and-storage"
  },
  {
    "id": "doc_mcq_4",
    "subject": "Docker",
    "question": "In a Dockerfile, what is the key difference between ENTRYPOINT and CMD?",
    "options": [
      "ENTRYPOINT specifies the default executable that cannot be easily overridden; CMD specifies default arguments that can be overridden at runtime",
      "CMD runs during image build; ENTRYPOINT runs at container runtime",
      "ENTRYPOINT is only for Windows containers; CMD is for Linux",
      "There is no difference"
    ],
    "answer": 0,
    "explanation": "ENTRYPOINT sets the container's fixed executable command. CMD provides default arguments to that executable that are easily overridden when passing args to `docker run`.",
    "difficulty": "medium",
    "tags": [
      "docker",
      "entrypoint",
      "cmd"
    ],
    "relatedTopicId": "docker_dockerfile-best-practices"
  },
  {
    "id": "doc_mcq_5",
    "subject": "Docker",
    "question": "What is the security risk of running container processes as the default \"root\" user?",
    "options": [
      "The container cannot open port 80",
      "Root in the container has UID 0 on the host kernel; an escape vulnerability grants full host root access",
      "Docker Hub rejects root container images",
      "The image cannot be compressed"
    ],
    "answer": 1,
    "explanation": "Unless user namespaces are remapped, root inside the container is identical to root on the host machine. A container breakout would yield administrative host compromise.",
    "difficulty": "medium",
    "tags": [
      "docker",
      "security",
      "non-root"
    ],
    "relatedTopicId": "docker_dockerfile-best-practices"
  },
  {
    "id": "k8s_mcq_1",
    "subject": "Kubernetes",
    "question": "Which component of the Kubernetes Control Plane is the ONLY one that communicates directly with the etcd data store?",
    "options": [
      "kube-scheduler",
      "kube-controller-manager",
      "kube-apiserver",
      "kubelet"
    ],
    "answer": 2,
    "explanation": "kube-apiserver acts as the central cluster gateway and is the sole component permitted to read and write directly to etcd.",
    "difficulty": "easy",
    "tags": [
      "kubernetes",
      "control-plane",
      "apiserver"
    ],
    "relatedTopicId": "kubernetes_architecture-and-control-plane"
  },
  {
    "id": "k8s_mcq_2",
    "subject": "Kubernetes",
    "question": "What happens when a container fails its Kubernetes Readiness Probe?",
    "options": [
      "The container is killed and restarted by kubelet",
      "The Pod is terminated and deleted",
      "The Pod's IP is temporarily removed from the Service endpoints list so no traffic is routed to it",
      "The worker node is marked as NotReady"
    ],
    "answer": 2,
    "explanation": "Readiness probe failures do NOT cause restarts; they signal that the pod is temporarily unready, prompting Kubernetes to stop routing traffic to it until it recovers.",
    "difficulty": "medium",
    "tags": [
      "kubernetes",
      "probes",
      "readiness"
    ],
    "relatedTopicId": "kubernetes_pods-deployments-services"
  },
  {
    "id": "k8s_mcq_3",
    "subject": "Kubernetes",
    "question": "Which Kubernetes Service type provisions an external Layer 4 load balancer directly via cloud provider APIs?",
    "options": [
      "ClusterIP",
      "NodePort",
      "LoadBalancer",
      "ExternalName"
    ],
    "answer": 2,
    "explanation": "Service type LoadBalancer integrates with cloud infrastructure (AWS, Azure, GCP) to automatically provision a cloud load balancer routing into the cluster.",
    "difficulty": "easy",
    "tags": [
      "kubernetes",
      "services",
      "networking"
    ],
    "relatedTopicId": "kubernetes_ingress-and-networking"
  },
  {
    "id": "k8s_mcq_4",
    "subject": "Kubernetes",
    "question": "What does a Pod status of CrashLoopBackOff typically indicate?",
    "options": [
      "The cluster has run out of IP addresses",
      "The container starts, crashes, and kubelet restarts it with an exponential backoff delay",
      "The node has lost network connectivity to the API server",
      "The container image is currently downloading"
    ],
    "answer": 1,
    "explanation": "CrashLoopBackOff indicates repeated container crashes upon startup. Kubelet restarts it repeatedly while backing off the restart interval to prevent CPU starvation.",
    "difficulty": "easy",
    "tags": [
      "kubernetes",
      "troubleshooting",
      "crashloopbackoff"
    ],
    "relatedTopicId": "kubernetes_troubleshooting-and-scaling"
  },
  {
    "id": "k8s_mcq_5",
    "subject": "Kubernetes",
    "question": "How are standard Kubernetes Secrets stored and protected by default inside etcd?",
    "options": [
      "Encrypted with AES-256 by default",
      "Base64 encoded in plaintext (unencrypted unless KMS encryption at rest is explicitly enabled)",
      "Hashed using bcrypt",
      "Stored exclusively in worker node RAM"
    ],
    "answer": 1,
    "explanation": "Kubernetes Secrets are merely base64 encoded by default. True encryption requires configuring KMS provider encryption at rest in the API server.",
    "difficulty": "medium",
    "tags": [
      "kubernetes",
      "security",
      "secrets"
    ],
    "relatedTopicId": "kubernetes_config-and-storage"
  },
  {
    "id": "tf_mcq_1",
    "subject": "Terraform",
    "question": "Why should teams use an S3 backend with DynamoDB when collaborating on Terraform projects?",
    "options": [
      "To speed up internet download speed",
      "To provide centralized state storage in S3 and state locking in DynamoDB to prevent concurrent executions from corrupting state",
      "To automatically convert HCL to JSON",
      "To bypass AWS billing charges"
    ],
    "answer": 1,
    "explanation": "S3 stores the shared terraform.tfstate centrally, while DynamoDB provides a distributed mutex lock during `terraform plan` and `apply` to prevent race conditions.",
    "difficulty": "medium",
    "tags": [
      "terraform",
      "state",
      "backend"
    ],
    "relatedTopicId": "terraform_state-management-locking"
  },
  {
    "id": "tf_mcq_2",
    "subject": "Terraform",
    "question": "Which Terraform command analyzes live cloud infrastructure against the local state file and generates a speculative execution preview?",
    "options": [
      "terraform init",
      "terraform plan",
      "terraform apply",
      "terraform validate"
    ],
    "answer": 1,
    "explanation": "`terraform plan` refreshes the state against live APIs, compares it with code configuration, and shows planned additions, changes, and deletions without modifying infrastructure.",
    "difficulty": "easy",
    "tags": [
      "terraform",
      "workflow",
      "plan"
    ],
    "relatedTopicId": "terraform_iac-fundamentals-hcl"
  },
  {
    "id": "tf_mcq_3",
    "subject": "Terraform",
    "question": "What is the purpose of marking a Terraform input variable as `sensitive = true`?",
    "options": [
      "It encrypts the variable value with a private key in the cloud",
      "It prevents the variable value from being printed in plan/apply console logs and output summaries",
      "It restricts the variable to read-only access",
      "It prevents other modules from referencing it"
    ],
    "answer": 1,
    "explanation": "Setting `sensitive = true` redacts the value in stdout logs and CLI output, preventing accidental exposure of secrets in CI/CD build logs.",
    "difficulty": "easy",
    "tags": [
      "terraform",
      "variables",
      "security"
    ],
    "relatedTopicId": "terraform_best-practices-and-secrets"
  },
  {
    "id": "tf_mcq_4",
    "subject": "Terraform",
    "question": "What happens when you run `terraform apply -replace=\"aws_instance.web\"`?",
    "options": [
      "The instance is renamed in code",
      "The instance is destroyed and recreated during the apply execution",
      "The instance is removed from state without touching the cloud resource",
      "The instance is stopped and started"
    ],
    "answer": 1,
    "explanation": "The -replace flag (which replaces the deprecated `terraform taint`) forces Terraform to destroy and provision a fresh instance on the next apply.",
    "difficulty": "medium",
    "tags": [
      "terraform",
      "taint",
      "replace"
    ],
    "relatedTopicId": "terraform_lifecycle-and-drift"
  },
  {
    "id": "tf_mcq_5",
    "subject": "Terraform",
    "question": "Which of the following has the HIGHEST precedence when Terraform resolves variable values?",
    "options": [
      "Environment variables (TF_VAR_name)",
      "terraform.tfvars file",
      "*.auto.tfvars file",
      "Command-line flags (-var or -var-file)"
    ],
    "answer": 3,
    "explanation": "Command-line flags passed via `-var` or `-var-file` have the highest precedence and override all file and environment variable definitions.",
    "difficulty": "medium",
    "tags": [
      "terraform",
      "variables",
      "precedence"
    ],
    "relatedTopicId": "terraform_iac-fundamentals-hcl"
  },
  {
    "id": "sec_mcq_1",
    "subject": "DevSecOps",
    "question": "What type of security testing scans third-party open-source libraries and package manifests (npm, pip, maven) for known CVE vulnerabilities?",
    "options": [
      "SAST (Static Application Security Testing)",
      "DAST (Dynamic Application Security Testing)",
      "SCA (Software Composition Analysis)",
      "Penetration Testing"
    ],
    "answer": 2,
    "explanation": "Software Composition Analysis (SCA) specifically identifies open-source components, licenses, and known vulnerabilities (CVEs) in third-party dependencies.",
    "difficulty": "easy",
    "tags": [
      "devsecops",
      "sca",
      "dependencies"
    ],
    "relatedTopicId": "devsecops_sast-dast-sca"
  },
  {
    "id": "sec_mcq_2",
    "subject": "DevSecOps",
    "question": "Which of the following is NOT one of the 4 Google SRE Golden Signals of monitoring?",
    "options": [
      "Latency",
      "Traffic",
      "Errors",
      "Code Coverage"
    ],
    "answer": 3,
    "explanation": "The 4 Golden Signals are Latency, Traffic, Errors, and Saturation. Code coverage is a software engineering metric, not a runtime operational signal.",
    "difficulty": "easy",
    "tags": [
      "devsecops",
      "sre",
      "golden-signals"
    ],
    "relatedTopicId": "devsecops_prometheus-and-metrics"
  },
  {
    "id": "sec_mcq_3",
    "subject": "DevSecOps",
    "question": "How does Prometheus collect metric data from target services by default?",
    "options": [
      "Target services push metrics over UDP to a central daemon",
      "Prometheus periodically scrapes (PULL) an HTTP `/metrics` endpoint exposed by target instances",
      "Metrics are written to a shared relational database",
      "Via SSH tunnels"
    ],
    "answer": 1,
    "explanation": "Prometheus uses a PULL-based model where the server scrapes metrics from HTTP endpoints exposed by target exporters and client libraries.",
    "difficulty": "medium",
    "tags": [
      "devsecops",
      "prometheus",
      "monitoring"
    ],
    "relatedTopicId": "devsecops_prometheus-and-metrics"
  },
  {
    "id": "sec_mcq_4",
    "subject": "DevSecOps",
    "question": "In Distributed Tracing (e.g. OpenTelemetry / Jaeger), what connects individual spans across multiple microservices to reconstruct a single user request path?",
    "options": [
      "Process ID (PID)",
      "Trace ID passed in HTTP headers (W3C Trace Context)",
      "Host IP address",
      "SSL Certificate fingerprint"
    ],
    "answer": 1,
    "explanation": "A unique Trace ID is generated at request entry and propagated across all microservice HTTP/gRPC boundaries in headers, tying together individual child Span IDs.",
    "difficulty": "medium",
    "tags": [
      "devsecops",
      "tracing",
      "opentelemetry"
    ],
    "relatedTopicId": "devsecops_distributed-tracing"
  },
  {
    "id": "sec_mcq_5",
    "subject": "DevSecOps",
    "question": "If a service has a Service Level Objective (SLO) of 99.9% uptime over a 30-day window, what is its Error Budget?",
    "options": [
      "99.9%",
      "0.1% (approximately 43.2 minutes of permitted downtime)",
      "1.0% (approximately 7.2 hours)",
      "Zero downtime"
    ],
    "answer": 1,
    "explanation": "Error Budget is defined as `100% - SLO`. For a 99.9% SLO, the error budget is 0.1%, which allows approx 43 minutes of failure over a 30-day billing cycle.",
    "difficulty": "medium",
    "tags": [
      "devsecops",
      "sre",
      "error-budget"
    ],
    "relatedTopicId": "devsecops_prometheus-and-metrics"
  },
  {
    "id": "sys_mcq_1",
    "subject": "System Design",
    "question": "What is the primary architectural flaw of using simple modulo hashing `hash(key) % N` to distribute cache keys across N cache servers?",
    "options": [
      "The hash function takes O(N) time to compute",
      "Adding or removing a single server changes the denominator to N+1 or N-1, causing almost all keys to remap and flooding the database with cache misses",
      "Modulo arithmetic cannot handle string keys",
      "It requires servers to run on identical operating systems"
    ],
    "answer": 1,
    "explanation": "Modulo hashing causes nearly 100% of keys to remap when N changes. Consistent Hashing remaps only `K / N` keys on average, preventing cache stampedes.",
    "difficulty": "hard",
    "tags": [
      "system-design",
      "consistent-hashing",
      "caching"
    ],
    "relatedTopicId": "system-design_consistent-hashing"
  },
  {
    "id": "sys_mcq_2",
    "subject": "System Design",
    "question": "In the CAP theorem, what does Partition Tolerance (P) mean?",
    "options": [
      "The database table is partitioned across multiple hard disks",
      "The system continues to operate despite arbitrary network packet drops or communication splits between nodes",
      "Transactions can be divided into smaller sub-queries",
      "Memory is divided into pages"
    ],
    "answer": 1,
    "explanation": "Partition Tolerance guarantees the system continues functioning even when network partitions cause message drops or communication delays between cluster nodes.",
    "difficulty": "easy",
    "tags": [
      "system-design",
      "cap-theorem",
      "distributed-systems"
    ],
    "relatedTopicId": "system-design_caching-and-redis"
  },
  {
    "id": "sys_mcq_3",
    "subject": "System Design",
    "question": "Which caching strategy writes updates to the cache first, acknowledges immediately to the client, and asynchronously flushes data to the database in background batches?",
    "options": [
      "Cache-Aside",
      "Write-Through",
      "Write-Back (Write-Behind)",
      "Read-Through"
    ],
    "answer": 2,
    "explanation": "Write-Back provides highest write throughput and lowest latency by confirming writes in cache immediately, but risks data loss if the cache node crashes before disk flush.",
    "difficulty": "medium",
    "tags": [
      "system-design",
      "caching",
      "write-back"
    ],
    "relatedTopicId": "system-design_caching-and-redis"
  },
  {
    "id": "sys_mcq_4",
    "subject": "System Design",
    "question": "How does Apache Kafka differ from traditional message brokers like RabbitMQ regarding consumed messages?",
    "options": [
      "Kafka deletes messages immediately upon consumer acknowledgment",
      "Kafka appends messages to an immutable on-disk log and retains them for a configured retention period, allowing multiple consumers to replay events independently",
      "RabbitMQ stores messages for 30 days by default on disk",
      "Kafka does not support multi-threading"
    ],
    "answer": 1,
    "explanation": "Kafka is an append-only distributed commit log. Messages persist on disk independently of consumer reads, enabling historical replay and high throughput.",
    "difficulty": "medium",
    "tags": [
      "system-design",
      "kafka",
      "messaging"
    ],
    "relatedTopicId": "system-design_message-brokers-kafka"
  },
  {
    "id": "sys_mcq_5",
    "subject": "System Design",
    "question": "What is the purpose of the Circuit Breaker pattern in microservices architectures?",
    "options": [
      "To encrypt payloads traveling between services",
      "To detect downstream service failures and immediately return fallback errors, preventing cascading thread exhaustion and system collapse",
      "To automatically balance CPU usage across instances",
      "To rotate TLS certificates automatically"
    ],
    "answer": 1,
    "explanation": "Circuit breakers prevent cascading failures by failing fast when downstream services are unhealthy, giving struggling services time to recover without overwhelming thread pools.",
    "difficulty": "medium",
    "tags": [
      "system-design",
      "resilience",
      "circuit-breaker"
    ],
    "relatedTopicId": "system-design_rate-limiting-and-circuit-breakers"
  },
  {
    "id": "ai_mcq_1",
    "subject": "Artificial Intelligence",
    "question": "In the A* search algorithm, what property must the heuristic function h(n) satisfy to guarantee that Tree Search finds an optimal path?",
    "options": [
      "Monotonicity",
      "Admissibility",
      "Completeness",
      "Dominance"
    ],
    "answer": 1,
    "explanation": "For Tree Search, A* is guaranteed to be optimal if the heuristic h(n) is admissible, meaning it never overestimates the true remaining cost to reach the goal (0 <= h(n) <= h*(n)).",
    "difficulty": "medium",
    "tags": [
      "ai",
      "a-star",
      "heuristics"
    ],
    "relatedTopicId": "ai_intelligent-agents-and-search"
  },
  {
    "id": "ai_mcq_2",
    "subject": "Artificial Intelligence",
    "question": "In Alpha-Beta pruning, when is a branch pruned during adversarial game search?",
    "options": [
      "When α < β",
      "When α >= β",
      "When α == 0",
      "When β == -∞"
    ],
    "answer": 1,
    "explanation": "Alpha is the best value MAX can guarantee, and Beta is the best value MIN can guarantee. When α >= β, MIN would never choose this branch (or MAX already has a better alternative), so the branch is pruned.",
    "difficulty": "medium",
    "tags": [
      "ai",
      "minimax",
      "alpha-beta"
    ],
    "relatedTopicId": "ai_adversarial-search-minimax-and-mcts"
  },
  {
    "id": "ai_mcq_3",
    "subject": "Artificial Intelligence",
    "question": "Which unguided search algorithm combines the space efficiency of Depth-First Search with the completeness and optimality of Breadth-First Search?",
    "options": [
      "Bidirectional Search",
      "Uniform Cost Search",
      "Iterative Deepening DFS (IDDFS)",
      "Greedy Best-First Search"
    ],
    "answer": 2,
    "explanation": "Iterative Deepening DFS (IDDFS) repeatedly runs depth-limited search with increasing depth bounds, preserving linear space complexity O(bd) while guaranteeing completeness and optimality for uniform step costs.",
    "difficulty": "easy",
    "tags": [
      "ai",
      "search",
      "iddfs"
    ],
    "relatedTopicId": "ai_intelligent-agents-and-search"
  },
  {
    "id": "ai_mcq_4",
    "subject": "Artificial Intelligence",
    "question": "In Constraint Satisfaction Problems (CSPs), what does the AC-3 algorithm enforce?",
    "options": [
      "Node Consistency",
      "Arc Consistency",
      "Path Consistency",
      "Global Consistency"
    ],
    "answer": 1,
    "explanation": "AC-3 (Arc Consistency Algorithm #3) checks binary constraints between pairs of variables, pruning values from domain D(Xi) that have no satisfying match in D(Xj).",
    "difficulty": "medium",
    "tags": [
      "ai",
      "csp",
      "ac-3"
    ],
    "relatedTopicId": "ai_constraint-satisfaction-problems-and-backtracking"
  },
  {
    "id": "ai_mcq_5",
    "subject": "Artificial Intelligence",
    "question": "In Simulated Annealing, what happens to the probability of accepting a worse move as the temperature T approaches zero?",
    "options": [
      "It approaches 1.0",
      "It approaches 0.0",
      "It oscillates randomly",
      "It remains constant at 0.5"
    ],
    "answer": 1,
    "explanation": "The probability of accepting a worse move is P = exp(ΔE / T). As T approaches 0, exp(-c / T) approaches 0, meaning the algorithm behaves purely as greedy Hill Climbing.",
    "difficulty": "easy",
    "tags": [
      "ai",
      "simulated-annealing",
      "optimization"
    ],
    "relatedTopicId": "ai_intelligent-agents-and-search"
  },
  {
    "id": "ai_mcq_6",
    "subject": "Artificial Intelligence",
    "question": "In CSP backtracking search, which heuristic selects the unassigned variable with the fewest remaining legal values?",
    "options": [
      "Degree Heuristic",
      "Least Constraining Value",
      "Minimum Remaining Values (MRV)",
      "Forward Checking"
    ],
    "answer": 2,
    "explanation": "The MRV heuristic (also known as \"most constrained variable\" or \"fail-first\") chooses the variable with the smallest domain size to detect failures as early as possible.",
    "difficulty": "easy",
    "tags": [
      "ai",
      "csp",
      "heuristics"
    ],
    "relatedTopicId": "ai_constraint-satisfaction-problems-and-backtracking"
  },
  {
    "id": "ai_mcq_7",
    "subject": "Artificial Intelligence",
    "question": "In First-Order Logic, what inference rule forms the foundation of automated refutation-based theorem provers?",
    "options": [
      "Modus Ponens",
      "Resolution",
      "Universal Instantiation",
      "Existential Elimination"
    ],
    "answer": 1,
    "explanation": "Resolution refutation is sound and complete for First-Order Logic in Conjunctive Normal Form (CNF), proving a statement by demonstrating that negating it produces an empty clause (contradiction).",
    "difficulty": "medium",
    "tags": [
      "ai",
      "logic",
      "resolution"
    ],
    "relatedTopicId": "ai_knowledge-representation-and-planning"
  },
  {
    "id": "ai_mcq_8",
    "subject": "Artificial Intelligence",
    "question": "What is the main challenge addressed by the \"Frame Problem\" in classical AI planning?",
    "options": [
      "Finding the shortest path in continuous state spaces",
      "Representing what does NOT change when an action occurs",
      "Calculating heuristic bounds in adversarial games",
      "Converting first-order sentences into Horn clauses"
    ],
    "answer": 1,
    "explanation": "The Frame Problem describes the difficulty of representing the countless facts that remain unchanged when an action is executed without explicitly enumerating them all in every state.",
    "difficulty": "hard",
    "tags": [
      "ai",
      "planning",
      "knowledge-representation"
    ],
    "relatedTopicId": "ai_knowledge-representation-and-planning"
  },
  {
    "id": "ai_mcq_9",
    "subject": "Artificial Intelligence",
    "question": "In a Bayesian Network, what structure exhibits the \"explaining away\" phenomenon when the common effect is observed?",
    "options": [
      "Chain (A -> B -> C)",
      "Fork (A <- B -> C)",
      "Collider / V-structure (A -> B <- C)",
      "Cycle (A -> B -> A)"
    ],
    "answer": 2,
    "explanation": "In a collider (A -> B <- C), variables A and C are marginally independent. However, once B (or any descendant of B) is observed, A and C become conditionally dependent (\"explaining away\").",
    "difficulty": "hard",
    "tags": [
      "ai",
      "bayesian-networks",
      "d-separation"
    ],
    "relatedTopicId": "ai_probabilistic-reasoning-and-bayesian-networks"
  },
  {
    "id": "ai_mcq_10",
    "subject": "Artificial Intelligence",
    "question": "In game theory, what is a state where no player can improve their payoff by unilaterally changing their strategy?",
    "options": [
      "Pareto Optimum",
      "Minimax Point",
      "Nash Equilibrium",
      "Dominant Equilibrium"
    ],
    "answer": 2,
    "explanation": "A Nash Equilibrium is a profile of strategies where each player’s choice is an optimal response to the other players’ choices, so no player has an incentive to deviate unilaterally.",
    "difficulty": "easy",
    "tags": [
      "ai",
      "game-theory",
      "nash-equilibrium"
    ],
    "relatedTopicId": "ai_adversarial-search-minimax-and-mcts"
  },
  {
    "id": "ai_mcq_11",
    "subject": "Artificial Intelligence",
    "question": "In STRIPS / PDDL planning, what components define an action operator?",
    "options": [
      "States, Actions, and Rewards",
      "Preconditions, Add Effects, and Delete Effects",
      "Transitions, Policies, and Heuristics",
      "Variables, Domains, and Constraints"
    ],
    "answer": 1,
    "explanation": "In STRIPS/PDDL, an action specifies Preconditions that must hold for the action to be applicable, an Add List of fluents made true, and a Delete List of fluents made false.",
    "difficulty": "medium",
    "tags": [
      "ai",
      "planning",
      "strips"
    ],
    "relatedTopicId": "ai_knowledge-representation-and-planning"
  },
  {
    "id": "ai_mcq_12",
    "subject": "Artificial Intelligence",
    "question": "Which of the following describes an agent whose environment is fully observable, deterministic, sequential, static, discrete, and single-agent?",
    "options": [
      "Chess with a clock",
      "Crossword puzzle",
      "Self-driving car",
      "Poker tournament"
    ],
    "answer": 1,
    "explanation": "A crossword puzzle environment is fully observable (entire board visible), deterministic (letters stay as written), sequential, static (board does not change while thinking), discrete, and single-agent.",
    "difficulty": "medium",
    "tags": [
      "ai",
      "peas",
      "environment-types"
    ],
    "relatedTopicId": "ai_intelligent-agents-and-search"
  },
  {
    "id": "ai_mcq_13",
    "subject": "Artificial Intelligence",
    "question": "What fairness criterion requires that the prediction Ŷ is independent of protected attribute A given true outcome Y (P(Ŷ=1 | A=0, Y=1) = P(Ŷ=1 | A=1, Y=1))?",
    "options": [
      "Demographic Parity",
      "Equalized Odds",
      "Disparate Impact",
      "Individual Fairness"
    ],
    "answer": 1,
    "explanation": "Equalized Odds requires equal true positive rates and equal false positive rates across protected demographic groups, conditioning on actual ground truth outcomes.",
    "difficulty": "hard",
    "tags": [
      "ai",
      "ethics",
      "fairness"
    ],
    "relatedTopicId": "ai_knowledge-representation-and-planning"
  },
  {
    "id": "ai_mcq_14",
    "subject": "Artificial Intelligence",
    "question": "What search algorithm updates values using the Bellman backup operator V(s) = max_a Σ P(s'|s,a)[R + γ V(s')]?",
    "options": [
      "Policy Iteration",
      "Value Iteration",
      "Q-Learning",
      "SARSA"
    ],
    "answer": 1,
    "explanation": "Value Iteration directly updates state values iteratively using the Bellman optimality equation until values converge within a small threshold ε.",
    "difficulty": "medium",
    "tags": [
      "ai",
      "mdp",
      "bellman"
    ],
    "relatedTopicId": "ai_probabilistic-reasoning-and-bayesian-networks"
  },
  {
    "id": "ai_mcq_15",
    "subject": "Artificial Intelligence",
    "question": "What is the branching factor complexity reduction achieved by Alpha-Beta pruning in the best-case move ordering compared to standard Minimax O(b^d)?",
    "options": [
      "O(b * d)",
      "O(b^(d/2))",
      "O(d * log b)",
      "O(b / 2)^d"
    ],
    "answer": 1,
    "explanation": "With optimal move ordering (evaluating best moves first), Alpha-Beta pruning reduces the effective branching factor from b to √b, resulting in time complexity O(b^(d/2)) and effectively doubling the searchable depth.",
    "difficulty": "hard",
    "tags": [
      "ai",
      "minimax",
      "complexity"
    ],
    "relatedTopicId": "ai_adversarial-search-minimax-and-mcts"
  },
  {
    "id": "ml_mcq_1",
    "subject": "Machine Learning",
    "question": "Which regularization technique adds a penalty proportional to the absolute values of the coefficients, leading to sparse models?",
    "options": [
      "L2 Ridge Regularization",
      "L1 Lasso Regularization",
      "ElasticNet with l1_ratio=0",
      "Dropout"
    ],
    "answer": 1,
    "explanation": "L1 regularization (Lasso) penalizes the sum of absolute values λΣ|w_i|. Its diamond-shaped constraint boundary forces non-informative coefficients to exactly zero, performing feature selection.",
    "difficulty": "easy",
    "tags": [
      "ml",
      "regularization",
      "lasso"
    ],
    "relatedTopicId": "ml_supervised-learning-and-regression"
  },
  {
    "id": "ml_mcq_2",
    "subject": "Machine Learning",
    "question": "In an extreme class imbalance scenario (0.1% fraud), which evaluation metric is the most trustworthy?",
    "options": [
      "Accuracy",
      "ROC-AUC",
      "Precision-Recall AUC (PR-AUC)",
      "Specificity"
    ],
    "answer": 2,
    "explanation": "ROC-AUC includes True Negatives in the FPR denominator, masking huge increases in false positives when negatives dominate. PR-AUC focuses exclusively on the minority positive class.",
    "difficulty": "medium",
    "tags": [
      "ml",
      "metrics",
      "imbalance"
    ],
    "relatedTopicId": "ml_model-evaluation-bias-variance-and-cross-validation"
  },
  {
    "id": "ml_mcq_3",
    "subject": "Machine Learning",
    "question": "What is the primary mechanism by which Random Forests reduce generalization error compared to individual decision trees?",
    "options": [
      "Sequentially correcting residual errors to reduce bias",
      "Averaging predictions of uncorrelated trees to reduce variance",
      "Pruning shallow nodes using Gini impurity",
      "Applying gradient descent on leaf weights"
    ],
    "answer": 1,
    "explanation": "Random Forest uses bagging and random feature subsets to train deep, low-bias trees that are weakly correlated. Averaging their predictions significantly reduces ensemble variance without inflating bias.",
    "difficulty": "medium",
    "tags": [
      "ml",
      "random-forest",
      "variance-reduction"
    ],
    "relatedTopicId": "ml_trees-ensembles-and-clustering"
  },
  {
    "id": "ml_mcq_4",
    "subject": "Machine Learning",
    "question": "What mathematical theorem dictates that a kernel function K(x, z) corresponds to an inner product in some feature space if and only if its Gram matrix is positive semi-definite?",
    "options": [
      "Bayes' Theorem",
      "Mercer’s Theorem",
      "Gauss-Markov Theorem",
      "Central Limit Theorem"
    ],
    "answer": 1,
    "explanation": "Mercer’s Theorem establishes the mathematical conditions under which a symmetric function can be decomposed into an inner product in a Hilbert space, validating the SVM Kernel Trick.",
    "difficulty": "hard",
    "tags": [
      "ml",
      "svm",
      "mercer-theorem"
    ],
    "relatedTopicId": "ml_support-vector-machines-and-kernel-methods"
  },
  {
    "id": "ml_mcq_5",
    "subject": "Machine Learning",
    "question": "How does K-Means++ improve upon standard random centroid initialization in K-Means?",
    "options": [
      "It assigns centroids deterministically along the first principal component",
      "It selects subsequent centroids with probability proportional to their squared distance to the nearest existing centroid",
      "It uses hierarchical clustering to pre-group points",
      "It places all k centroids at the global dataset mean"
    ],
    "answer": 1,
    "explanation": "K-Means++ samples subsequent centroids with probability D(x)² / Σ D(x)², spreading initial centers across the feature space and guaranteeing an O(log k) competitive ratio against optimal clustering.",
    "difficulty": "medium",
    "tags": [
      "ml",
      "kmeans",
      "unsupervised"
    ],
    "relatedTopicId": "ml_trees-ensembles-and-clustering"
  },
  {
    "id": "ml_mcq_6",
    "subject": "Machine Learning",
    "question": "Why must continuous features be standardized (mean=0, variance=1) prior to applying Principal Component Analysis (PCA)?",
    "options": [
      "PCA algorithms crash if data contains negative values",
      "Features with large numerical scales will dominate covariance calculations and distort principal axes",
      "Standardization converts non-linear relationships into linear ones",
      "PCA requires inputs to strictly follow a uniform distribution"
    ],
    "answer": 1,
    "explanation": "PCA maximizes variance. If one feature has scale [1, 1,000,000] and another has [0, 1], the large feature will dominate the calculated covariance matrix regardless of informational relevance.",
    "difficulty": "medium",
    "tags": [
      "ml",
      "pca",
      "feature-scaling"
    ],
    "relatedTopicId": "ml_dimensionality-reduction-and-feature-engineering"
  },
  {
    "id": "ml_mcq_7",
    "subject": "Machine Learning",
    "question": "In time-series machine learning, why is standard K-Fold cross-validation invalid?",
    "options": [
      "It cannot calculate classification metrics",
      "It randomly shuffles records, leaking future information into past training folds (look-ahead bias)",
      "Time-series data cannot be converted into numpy arrays",
      "It creates unequal fold sizes"
    ],
    "answer": 1,
    "explanation": "Standard K-Fold randomly assigns temporal steps across folds. Training on future time steps to predict past time steps introduces look-ahead bias and yields artificially inflated, unviable scores.",
    "difficulty": "easy",
    "tags": [
      "ml",
      "time-series",
      "cross-validation"
    ],
    "relatedTopicId": "ml_model-evaluation-bias-variance-and-cross-validation"
  },
  {
    "id": "ml_mcq_8",
    "subject": "Machine Learning",
    "question": "Which tree boosting library introduced Histogram-based binning and Gradient-based One-Side Sampling (GOSS) for massive training speedups?",
    "options": [
      "XGBoost",
      "LightGBM",
      "CatBoost",
      "AdaBoost"
    ],
    "answer": 1,
    "explanation": "LightGBM bins continuous features into 256 discrete histogram bins and uses GOSS to retain instances with large gradients while downsampling small gradients, achieving order-of-magnitude speedups.",
    "difficulty": "medium",
    "tags": [
      "ml",
      "lightgbm",
      "gradient-boosting"
    ],
    "relatedTopicId": "ml_trees-ensembles-and-clustering"
  },
  {
    "id": "ml_mcq_9",
    "subject": "Machine Learning",
    "question": "What is the \"Curse of Dimensionality\" in distance-based algorithms like K-Nearest Neighbors (KNN)?",
    "options": [
      "Features become collinear and cause matrix non-invertibility",
      "Volume of feature space grows exponentially, causing all points to become approximately equidistant",
      "Gradient descent steps become too small to converge",
      "Memory consumption increases logarithmically"
    ],
    "answer": 1,
    "explanation": "In high dimensions, the volume of space expands exponentially and points become sparse and roughly equidistant (max distance ≈ min distance), making the concept of \"nearest\" neighborhood meaningless.",
    "difficulty": "medium",
    "tags": [
      "ml",
      "knn",
      "curse-of-dimensionality"
    ],
    "relatedTopicId": "ml_dimensionality-reduction-and-feature-engineering"
  },
  {
    "id": "ml_mcq_10",
    "subject": "Machine Learning",
    "question": "What does a high Variance Inflation Factor (VIF > 10) for a feature in Linear Regression signify?",
    "options": [
      "The feature has high non-linear interaction with target",
      "Severe multicollinearity with other independent features",
      "The feature is homoscedastic",
      "The feature is completely uninformative and has zero correlation with target"
    ],
    "answer": 1,
    "explanation": "VIF measures how much the variance of an estimated regression coefficient increases due to collinearity. A VIF > 10 indicates that more than 90% of the feature’s variance is explained by other predictors.",
    "difficulty": "medium",
    "tags": [
      "ml",
      "linear-regression",
      "vif"
    ],
    "relatedTopicId": "ml_supervised-learning-and-regression"
  },
  {
    "id": "ml_mcq_11",
    "subject": "Machine Learning",
    "question": "In SHAP (SHapley Additive exPlanations), what property ensures that the sum of feature attributions equals the difference between model output and expected baseline output?",
    "options": [
      "Symmetry",
      "Dummy / Null player",
      "Local Accuracy / Efficiency",
      "Additivity"
    ],
    "answer": 2,
    "explanation": "The Efficiency (Local Accuracy) property of Shapley values guarantees that f(x) = E[f(x)] + Σ φ_i, meaning feature attributions sum up exactly to explain the model's prediction shift.",
    "difficulty": "hard",
    "tags": [
      "ml",
      "shap",
      "interpretability"
    ],
    "relatedTopicId": "ml_trees-ensembles-and-clustering"
  },
  {
    "id": "ml_mcq_12",
    "subject": "Machine Learning",
    "question": "What problem does Laplace smoothing (additive smoothing) resolve in Naive Bayes text classification?",
    "options": [
      "High dimensionality of the vocabulary",
      "Zero probability assignment when a word never appeared with a given class in training",
      "Violation of feature conditional independence",
      "Slow inference latency on long documents"
    ],
    "answer": 1,
    "explanation": "Because Naive Bayes multiplies conditional probabilities, if a word was unseen with class y, P(word | y) = 0, multiplying the entire product to 0. Laplace smoothing adds a pseudocount α=1 to prevent zero probability.",
    "difficulty": "easy",
    "tags": [
      "ml",
      "naive-bayes",
      "smoothing"
    ],
    "relatedTopicId": "ml_supervised-learning-and-regression"
  },
  {
    "id": "ml_mcq_13",
    "subject": "Machine Learning",
    "question": "Which clustering algorithm identifies clusters of arbitrary shapes and isolates noise points without requiring pre-specification of k?",
    "options": [
      "K-Means",
      "Gaussian Mixture Models",
      "DBSCAN",
      "Agglomerative Ward Clustering"
    ],
    "answer": 2,
    "explanation": "DBSCAN uses density parameters (ε radius and MinPts) to discover dense clusters of arbitrary non-spherical shapes while flagging points in low-density regions as noise/outliers.",
    "difficulty": "easy",
    "tags": [
      "ml",
      "dbscan",
      "clustering"
    ],
    "relatedTopicId": "ml_trees-ensembles-and-clustering"
  },
  {
    "id": "ml_mcq_14",
    "subject": "Machine Learning",
    "question": "In Gradient Boosted Decision Trees (GBDT), what does each successive tree fit to?",
    "options": [
      "The original ground truth labels y",
      "The negative gradient (pseudo-residuals) of the loss function with respect to current predictions",
      "Bootstrap samples of the original dataset",
      "The classification error rates of previous misclassified samples"
    ],
    "answer": 1,
    "explanation": "Unlike AdaBoost which re-weights data points, Gradient Boosting fits each new tree to the negative gradient (pseudo-residuals) of the differentiable loss function, performing gradient descent in function space.",
    "difficulty": "hard",
    "tags": [
      "ml",
      "gbdt",
      "boosting"
    ],
    "relatedTopicId": "ml_trees-ensembles-and-clustering"
  },
  {
    "id": "ml_mcq_15",
    "subject": "Machine Learning",
    "question": "What is the effect of setting a high value for hyperparameter `gamma` in an SVM with RBF kernel?",
    "options": [
      "Model becomes simpler and approaches a linear hyperplane",
      "Decision boundary becomes highly complex and sensitive to individual training points (overfitting)",
      "Margin becomes wider and tolerates more classification errors",
      "Training converges in fewer iterations"
    ],
    "answer": 1,
    "explanation": "In RBF kernel K(x, z) = exp(-γ ||x - z||²), a large γ means the radius of influence of support vectors is very small, creating tight, complex boundaries around training points and causing severe overfitting.",
    "difficulty": "medium",
    "tags": [
      "ml",
      "svm",
      "hyperparameters"
    ],
    "relatedTopicId": "ml_support-vector-machines-and-kernel-methods"
  },
  {
    "id": "ds_mcq_1",
    "subject": "Data Science",
    "question": "What is a Type I error in statistical hypothesis testing?",
    "options": [
      "Failing to reject a false null hypothesis (False Negative)",
      "Rejecting a true null hypothesis (False Positive)",
      "Incorrect calculation of sample standard deviation",
      "Selecting a sample size that is too small"
    ],
    "answer": 1,
    "explanation": "A Type I error (probability α, usually set to 0.05) occurs when the test rejects a null hypothesis that is actually true (e.g. declaring a feature effective when it had no real impact).",
    "difficulty": "easy",
    "tags": [
      "data-science",
      "statistics",
      "hypothesis-testing"
    ],
    "relatedTopicId": "data-science_hypothesis-testing-and-experimentation"
  },
  {
    "id": "ds_mcq_2",
    "subject": "Data Science",
    "question": "In an A/B test, what occurs when you continuously inspect p-values and stop the experiment as soon as p < 0.05 (\"peeking problem\")?",
    "options": [
      "Statistical power increases to 99%",
      "Type I error rate dramatically inflates above 0.05",
      "Sample ratio mismatch is eliminated",
      "The Minimum Detectable Effect decreases"
    ],
    "answer": 1,
    "explanation": "Repeatedly testing intermediate results on accumulating data without correction (\"peeking\") dramatically inflates the false positive rate (often up to 30%+), invalidating the nominal 5% significance level.",
    "difficulty": "medium",
    "tags": [
      "data-science",
      "ab-testing",
      "peeking"
    ],
    "relatedTopicId": "data-science_advanced-ab-testing-and-causal-inference"
  },
  {
    "id": "ds_mcq_3",
    "subject": "Data Science",
    "question": "Which test should be used to detect Sample Ratio Mismatch (SRM) between observed and expected visitor allocations in an A/B test?",
    "options": [
      "Student’s t-test",
      "Chi-Square Goodness-of-Fit test",
      "Mann-Whitney U test",
      "One-way ANOVA"
    ],
    "answer": 1,
    "explanation": "A Chi-Square Goodness-of-Fit test compares observed sample counts in Control and Treatment against the expected ratio (e.g., 50:50). A significant p-value (< 0.001) signals that randomization is compromised.",
    "difficulty": "medium",
    "tags": [
      "data-science",
      "ab-testing",
      "srm"
    ],
    "relatedTopicId": "data-science_advanced-ab-testing-and-causal-inference"
  },
  {
    "id": "ds_mcq_4",
    "subject": "Data Science",
    "question": "In Tukey’s box plot method, what defines an outlier point beyond the upper whisker?",
    "options": [
      "Value > Mean + 2 * StdDev",
      "Value > Q3 + 1.5 * IQR",
      "Value > Q3 + 3.0 * StdDev",
      "Value > 95th Percentile"
    ],
    "answer": 1,
    "explanation": "In Tukey’s schematic box plot, outliers are defined as points exceeding Q3 + 1.5 * IQR (upper fence) or below Q1 - 1.5 * IQR (lower fence), where IQR = Q3 - Q1.",
    "difficulty": "easy",
    "tags": [
      "data-science",
      "eda",
      "outliers"
    ],
    "relatedTopicId": "data-science_eda-and-statistics"
  },
  {
    "id": "ds_mcq_5",
    "subject": "Data Science",
    "question": "What statistical phenomenon describes a situation where a trend appears in multiple subgroups but disappears or reverses when aggregated?",
    "options": [
      "Berkson’s Fallacy",
      "Simpson’s Paradox",
      "Gambler’s Fallacy",
      "Hawthorne Effect"
    ],
    "answer": 1,
    "explanation": "Simpson’s Paradox occurs when an apparent relationship in combined data reverses when stratified by a confounding variable that affects subgroup distribution.",
    "difficulty": "medium",
    "tags": [
      "data-science",
      "statistics",
      "simpsons-paradox"
    ],
    "relatedTopicId": "data-science_hypothesis-testing-and-experimentation"
  },
  {
    "id": "ds_mcq_6",
    "subject": "Data Science",
    "question": "Which correlation coefficient evaluates whether a monotonic relationship exists between two variables without requiring linearity?",
    "options": [
      "Pearson correlation",
      "Spearman rank correlation",
      "Cosine similarity",
      "Mahalanobis correlation"
    ],
    "answer": 1,
    "explanation": "Spearman rank correlation calculates Pearson correlation on the ranks of variables, assessing monotonic relationships and remaining resilient to non-linear trends and extreme outliers.",
    "difficulty": "easy",
    "tags": [
      "data-science",
      "statistics",
      "correlation"
    ],
    "relatedTopicId": "data-science_eda-and-statistics"
  },
  {
    "id": "ds_mcq_7",
    "subject": "Data Science",
    "question": "In Pandas, which data type should be used for string columns with repeated low-cardinality values to reduce memory consumption by up to 90%?",
    "options": [
      "object",
      "category",
      "string[pyarrow]",
      "unicode"
    ],
    "answer": 1,
    "explanation": "Converting low-cardinality string columns to Pandas `category` type replaces repeated string allocations with small integer codes and an internal lookup table, reducing memory usage by 80–90%.",
    "difficulty": "easy",
    "tags": [
      "data-science",
      "pandas",
      "optimization"
    ],
    "relatedTopicId": "data-science_eda-and-statistics"
  },
  {
    "id": "ds_mcq_8",
    "subject": "Data Science",
    "question": "When comparing continuous metrics between two groups where distributions are heavily skewed and sample sizes are small, which non-parametric test is appropriate?",
    "options": [
      "Two-sample Welch’s t-test",
      "Mann-Whitney U test",
      "Chi-Square test of independence",
      "Z-test for proportions"
    ],
    "answer": 1,
    "explanation": "The Mann-Whitney U test (Wilcoxon rank-sum) evaluates whether one distribution is stochastically larger than another based on ranks, requiring no normality assumptions.",
    "difficulty": "medium",
    "tags": [
      "data-science",
      "statistics",
      "non-parametric"
    ],
    "relatedTopicId": "data-science_hypothesis-testing-and-experimentation"
  },
  {
    "id": "ds_mcq_9",
    "subject": "Data Science",
    "question": "What missing data mechanism applies when the probability of a value being missing depends directly on the unobserved value itself (e.g., high earners omitting salary)?",
    "options": [
      "Missing Completely at Random (MCAR)",
      "Missing at Random (MAR)",
      "Missing Not at Random (MNAR)",
      "Missing Structurally (MS)"
    ],
    "answer": 2,
    "explanation": "Under MNAR, missingness is related to the unobserved value itself. Deleting rows or using simple mean imputation introduces severe systematic bias.",
    "difficulty": "medium",
    "tags": [
      "data-science",
      "missing-data",
      "mnar"
    ],
    "relatedTopicId": "data-science_eda-and-statistics"
  },
  {
    "id": "ds_mcq_10",
    "subject": "Data Science",
    "question": "What is the key assumption of Difference-in-Differences (DiD) causal estimation?",
    "options": [
      "Normal distribution of residuals across treatment",
      "Parallel Trends assumption (treatment and control follow identical trends in absence of intervention)",
      "Absence of multicollinearity among covariates",
      "Equal group sample sizes between control and treatment"
    ],
    "answer": 1,
    "explanation": "DiD relies on the Parallel Trends assumption: without treatment, the treatment group’s outcome would have changed at the exact same rate as the control group over time.",
    "difficulty": "hard",
    "tags": [
      "data-science",
      "causal-inference",
      "did"
    ],
    "relatedTopicId": "data-science_advanced-ab-testing-and-causal-inference"
  },
  {
    "id": "ds_mcq_11",
    "subject": "Data Science",
    "question": "Which SQL window function clause computes an aggregate using a sliding window of exactly the current row and preceding 6 rows?",
    "options": [
      "RANGE BETWEEN 6 PRECEDING AND CURRENT ROW",
      "ROWS BETWEEN 6 PRECEDING AND CURRENT ROW",
      "WINDOW SIZE = 7",
      "PARTITION BY 7 ROWS"
    ],
    "answer": 1,
    "explanation": "`ROWS BETWEEN 6 PRECEDING AND CURRENT ROW` specifies an exact physical 7-row frame relative to the current position, ideal for 7-day rolling window computations without date gaps.",
    "difficulty": "medium",
    "tags": [
      "data-science",
      "sql",
      "window-functions"
    ],
    "relatedTopicId": "data-science_time-series-forecasting-and-metrics"
  },
  {
    "id": "ds_mcq_12",
    "subject": "Data Science",
    "question": "What continuous probability distribution is characterized by the \"memoryless property\"?",
    "options": [
      "Normal Distribution",
      "Exponential Distribution",
      "Gamma Distribution",
      "Student’s t-Distribution"
    ],
    "answer": 1,
    "explanation": "The Exponential distribution models the time between Poisson events and satisfies P(T > s + t | T > s) = P(T > t). Future waiting time is independent of how much time has already passed.",
    "difficulty": "medium",
    "tags": [
      "data-science",
      "probability",
      "exponential-distribution"
    ],
    "relatedTopicId": "data-science_probability-distributions-and-statistical-inference"
  },
  {
    "id": "ds_mcq_13",
    "subject": "Data Science",
    "question": "What is the formula for Customer Lifetime Value (LTV) in a subscription business with recurring revenue?",
    "options": [
      "LTV = CAC * Churn Rate",
      "LTV = (ARPU * Gross Margin %) / Churn Rate",
      "LTV = Revenue / Total Customers",
      "LTV = ARPU * Retention Period²"
    ],
    "answer": 1,
    "explanation": "In subscription business economics, LTV represents the cumulative gross margin generated over customer tenure: (ARPU * Gross Margin %) / Churn Rate.",
    "difficulty": "easy",
    "tags": [
      "data-science",
      "business-metrics",
      "ltv"
    ],
    "relatedTopicId": "data-science_hypothesis-testing-and-experimentation"
  },
  {
    "id": "ds_mcq_14",
    "subject": "Data Science",
    "question": "When testing multiple hypotheses simultaneously, which correction method controls the False Discovery Rate (FDR) with higher statistical power than Bonferroni?",
    "options": [
      "Tukey’s HSD",
      "Benjamini-Hochberg procedure",
      "Scheffé test",
      "Welch–Satterthwaite approximation"
    ],
    "answer": 1,
    "explanation": "The Benjamini-Hochberg procedure controls the False Discovery Rate (proportion of false positives among rejected nulls) rather than family-wise error rate, offering much higher statistical power than conservative Bonferroni correction.",
    "difficulty": "hard",
    "tags": [
      "data-science",
      "statistics",
      "multiple-testing"
    ],
    "relatedTopicId": "data-science_advanced-ab-testing-and-causal-inference"
  },
  {
    "id": "ds_mcq_15",
    "subject": "Data Science",
    "question": "In two-sided ride-sharing or marketplace experiments where supply is shared, why does standard user-level A/B randomization fail?",
    "options": [
      "Lack of adequate sample size",
      "Violation of SUTVA (Stable Unit Treatment Value Assumption) due to network interference",
      "High conversion rate volatility",
      "Inability to compute confidence intervals"
    ],
    "answer": 1,
    "explanation": "Shared supply causes interference: discounts given to treatment riders tie up drivers, reducing driver availability and increasing wait times for control riders, violating SUTVA.",
    "difficulty": "hard",
    "tags": [
      "data-science",
      "ab-testing",
      "sutva"
    ],
    "relatedTopicId": "data-science_advanced-ab-testing-and-causal-inference"
  },
  {
    "id": "de_mcq_1",
    "subject": "Data Engineering",
    "category": "Architecture",
    "question": "In Apache Spark, what distinction separates Narrow Transformations from Wide Transformations?",
    "options": [
      "Narrow operates on integers; Wide operates on strings",
      "Narrow requires no data shuffle across partitions; Wide requires a cluster-wide shuffle",
      "Narrow creates multiple DAG stages; Wide executes in one stage",
      "Narrow requires disk persistence; Wide runs in GPU memory"
    ],
    "answer": 1,
    "explanation": "Narrow transformations (e.g. map, filter) compute outputs using only data from a single input partition. Wide transformations (e.g. groupByKey, join) require shuffling data across partitions over the network, defining Stage boundaries.",
    "difficulty": "medium",
    "tags": [
      "data-engineering",
      "spark",
      "transformations"
    ],
    "relatedTopicId": "data-engineering_etl-batch-and-streaming"
  },
  {
    "id": "de_mcq_2",
    "subject": "Data Engineering",
    "category": "Streaming",
    "question": "In Apache Kafka, within what boundary is total message ordering strictly guaranteed?",
    "options": [
      "Across the entire cluster",
      "Across all partitions of a topic",
      "Within an individual partition",
      "Across all consumer groups"
    ],
    "answer": 2,
    "explanation": "Kafka guarantees total FIFO message order ONLY within an individual partition. Messages published with the same partition key land in the same partition and preserve strict chronological ordering.",
    "difficulty": "easy",
    "tags": [
      "data-engineering",
      "kafka",
      "partitioning"
    ],
    "relatedTopicId": "data-engineering_etl-batch-and-streaming"
  },
  {
    "id": "de_mcq_3",
    "subject": "Data Engineering",
    "category": "Storage",
    "question": "Why is Apache Parquet significantly faster than CSV for analytical OLAP queries selecting a subset of columns?",
    "options": [
      "Parquet uses JSON encoding",
      "Parquet is a columnar format supporting projection pushdown and dictionary compression",
      "Parquet files cannot exceed 10MB in size",
      "Parquet is stored in JVM heap memory"
    ],
    "answer": 1,
    "explanation": "Parquet stores data by columns rather than rows. Queries reading 3 columns out of 100 read only the relevant columnar bytes (projection pushdown) and skip reading unneeded row data entirely.",
    "difficulty": "easy",
    "tags": [
      "data-engineering",
      "parquet",
      "columnar"
    ],
    "relatedTopicId": "data-engineering_distributed-storage-parquet-and-partitioning"
  },
  {
    "id": "de_mcq_4",
    "subject": "Data Engineering",
    "category": "Data Modeling",
    "question": "What is a Slowly Changing Dimension Type 2 (SCD Type 2)?",
    "options": [
      "Overwrites existing attribute with new value without tracking history",
      "Adds a new column for the previous value",
      "Inserts a new record with effective start/end timestamps to preserve complete historical lineage",
      "Deletes historical records older than 90 days"
    ],
    "answer": 2,
    "explanation": "SCD Type 2 tracks historical changes by creating a new dimension record with `effective_start_date`, `effective_end_date`, and an `is_current` boolean flag, preserving accurate historical attribution.",
    "difficulty": "medium",
    "tags": [
      "data-engineering",
      "dimensional-modeling",
      "scd"
    ],
    "relatedTopicId": "data-engineering_data-modeling-star-schema-and-scd"
  },
  {
    "id": "de_mcq_5",
    "subject": "Data Engineering",
    "category": "Lakehouse",
    "question": "What foundational mechanism enables ACID transactions and Time Travel in Delta Lake and Apache Iceberg?",
    "options": [
      "Distributed ZooKeeper locks on every parquet row",
      "An immutable serialized transaction log (Delta Log / Iceberg metadata snapshots) with Optimistic Concurrency Control",
      "Storing data in relational B-trees inside S3 buckets",
      "Converting all writes into Cassandra mutations"
    ],
    "answer": 1,
    "explanation": "Lakehouse formats overlay Parquet files with an immutable serialized transaction log tracking valid table versions. Concurrent writers use Optimistic Concurrency Control (OCC) to guarantee atomicity and time travel.",
    "difficulty": "hard",
    "tags": [
      "data-engineering",
      "lakehouse",
      "acid"
    ],
    "relatedTopicId": "data-engineering_warehousing-lakehouses-and-governance"
  },
  {
    "id": "de_mcq_6",
    "subject": "Data Engineering",
    "category": "Data Modeling",
    "question": "In dimensional modeling (Kimball), what is the key structural difference between a Star Schema and a Snowflake Schema?",
    "options": [
      "Star has multiple fact tables; Snowflake has only one",
      "Star has denormalized dimension tables; Snowflake normalizes dimensions into hierarchies",
      "Star is for streaming; Snowflake is for batch",
      "Star stores only numeric values; Snowflake stores semi-structured text"
    ],
    "answer": 1,
    "explanation": "In a Star Schema, dimension tables are completely denormalized to minimize joins. In a Snowflake Schema, dimensions are normalized into third normal form (3NF) sub-tables, saving storage but adding multi-hop joins.",
    "difficulty": "medium",
    "tags": [
      "data-engineering",
      "dimensional-modeling",
      "star-schema"
    ],
    "relatedTopicId": "data-engineering_data-modeling-star-schema-and-scd"
  },
  {
    "id": "de_mcq_7",
    "subject": "Data Engineering",
    "category": "Optimization",
    "question": "In PySpark, what join strategy avoids expensive network shuffling when joining a large 1TB table with a small 15MB lookup table?",
    "options": [
      "Sort-Merge Join",
      "Broadcast Hash Join",
      "Shuffle Hash Join",
      "Cartesian Product Join"
    ],
    "answer": 1,
    "explanation": "A Broadcast Hash Join copies the small table to memory on all executor worker nodes (`broadcast(small_df)`), allowing local in-memory lookups without shuffling the 1TB table across the network.",
    "difficulty": "medium",
    "tags": [
      "data-engineering",
      "pyspark",
      "broadcast-join"
    ],
    "relatedTopicId": "data-engineering_etl-batch-and-streaming"
  },
  {
    "id": "de_mcq_8",
    "subject": "Data Engineering",
    "category": "Pipeline Design",
    "question": "What design principle guarantees that retrying a failed pipeline step produces the exact same final state without generating duplicate records?",
    "options": [
      "Fault Tolerance",
      "Idempotency",
      "Concurrency",
      "Linearizability"
    ],
    "answer": 1,
    "explanation": "Idempotency ensures that executing a pipeline multiple times with the same input yields identical results. Achieved via partition overwrites, staging atomic swaps, or unique key upserts.",
    "difficulty": "easy",
    "tags": [
      "data-engineering",
      "idempotency",
      "pipeline-design"
    ],
    "relatedTopicId": "data-engineering_workflow-orchestration-and-data-quality"
  },
  {
    "id": "de_mcq_9",
    "subject": "Data Engineering",
    "category": "Change Data Capture",
    "question": "Why is log-based Change Data Capture (Debezium reading PostgreSQL WAL) superior to polling via `WHERE updated_at > timestamp`?",
    "options": [
      "It requires zero network connectivity",
      "It captures row deletes and intermediate updates with zero query load on the database engine",
      "It converts relational tables into Parquet files automatically",
      "It eliminates the need for primary keys"
    ],
    "answer": 1,
    "explanation": "Log-based CDC reads low-level write-ahead logs (WAL/binlog). It captures every row change (including hard deletes that vanish from polling queries) in real time without executing SQL queries on production tables.",
    "difficulty": "hard",
    "tags": [
      "data-engineering",
      "cdc",
      "debezium"
    ],
    "relatedTopicId": "data-engineering_etl-batch-and-streaming"
  },
  {
    "id": "de_mcq_10",
    "subject": "Data Engineering",
    "category": "Cloud Warehousing",
    "question": "In Snowflake architecture, how does Zero-Copy Cloning work?",
    "options": [
      "It compresses data using gzip into a secondary database",
      "It duplicates metadata pointers to existing micro-partitions without copying underlying physical files",
      "It downloads data to local SSD caches",
      "It executes an asynchronous background copy over S3"
    ],
    "answer": 1,
    "explanation": "Zero-Copy Cloning duplicates metadata pointers to the source table’s immutable micro-partitions. It completes in seconds with zero extra storage cost until modifications write new micro-partitions.",
    "difficulty": "medium",
    "tags": [
      "data-engineering",
      "snowflake",
      "zero-copy-clone"
    ],
    "relatedTopicId": "data-engineering_warehousing-lakehouses-and-governance"
  },
  {
    "id": "de_mcq_11",
    "subject": "Data Engineering",
    "category": "Orchestration",
    "question": "In Apache Airflow, what mode should long-running Sensors use to avoid occupying worker task slots while waiting?",
    "options": [
      "mode='poke'",
      "mode='reschedule'",
      "mode='block'",
      "mode='spin'"
    ],
    "answer": 1,
    "explanation": "In `reschedule` mode, if the criteria are not met on a poke, the sensor task releases its worker slot and sleeps, freeing the worker for other tasks and preventing slot deadlocks.",
    "difficulty": "medium",
    "tags": [
      "data-engineering",
      "airflow",
      "sensors"
    ],
    "relatedTopicId": "data-engineering_workflow-orchestration-and-data-quality"
  },
  {
    "id": "de_mcq_12",
    "subject": "Data Engineering",
    "category": "Stream Processing",
    "question": "In stream processing (Apache Flink), what mechanism tracks progress of event time to handle late-arriving records?",
    "options": [
      "Checkpoints",
      "Watermarks",
      "Savepoints",
      "Barriers"
    ],
    "answer": 1,
    "explanation": "A Watermark with timestamp T asserts that the system assumes no further events with event time < T will arrive. When a watermark passes a window end time, the window is evaluated.",
    "difficulty": "hard",
    "tags": [
      "data-engineering",
      "flink",
      "watermarks"
    ],
    "relatedTopicId": "data-engineering_workflow-orchestration-and-data-quality"
  },
  {
    "id": "de_mcq_13",
    "subject": "Data Engineering",
    "category": "Optimization",
    "question": "What technique mitigates severe Data Skew during a Spark join where one specific merchant key contains 90% of all rows?",
    "options": [
      "Decreasing spark.sql.shuffle.partitions to 1",
      "Salting the join key with random integers to distribute skewed rows across multiple partitions",
      "Converting the join to a cross-join",
      "Persisting the DataFrame with MEMORY_ONLY"
    ],
    "answer": 1,
    "explanation": "Key Salting appends a random integer (e.g. 0 to N-1) to the skewed key in table A and replicates rows in table B across all N keys, spreading the skewed key across N tasks to prevent straggler bottlenecks.",
    "difficulty": "hard",
    "tags": [
      "data-engineering",
      "spark",
      "skew-salting"
    ],
    "relatedTopicId": "data-engineering_etl-batch-and-streaming"
  },
  {
    "id": "de_mcq_14",
    "subject": "Data Engineering",
    "category": "Optimization",
    "question": "What is the \"Small Files Problem\" in distributed data lakes, and what operation resolves it?",
    "options": [
      "Files smaller than 1KB cause CRC errors; resolved by renaming",
      "Millions of tiny files exhaust metadata systems and create high task overhead; resolved by Compaction",
      "Small files cannot be encrypted; resolved by KMS keys",
      "Cloud storage bans files under 5MB; resolved by zip archiving"
    ],
    "answer": 1,
    "explanation": "Thousands of small files create high metadata listing latency and cause Spark to spawn excessive short tasks. Compaction jobs merge small files into optimal 128MB–1GB columnar blocks.",
    "difficulty": "medium",
    "tags": [
      "data-engineering",
      "lakehouse",
      "compaction"
    ],
    "relatedTopicId": "data-engineering_distributed-storage-parquet-and-partitioning"
  },
  {
    "id": "de_mcq_15",
    "subject": "Data Engineering",
    "category": "Data Governance",
    "question": "What open metadata standard enables end-to-end lineage collection from Airflow, Spark, and dbt to track data origins and transformations?",
    "options": [
      "OpenTelemetry",
      "OpenLineage",
      "Prometheus",
      "GraphQL"
    ],
    "answer": 1,
    "explanation": "OpenLineage defines an open extensible standard for collecting dataset lineage metadata events during pipeline runs, enabling automated provenance and impact analysis.",
    "difficulty": "medium",
    "tags": [
      "data-engineering",
      "governance",
      "openlineage"
    ],
    "relatedTopicId": "data-engineering_warehousing-lakehouses-and-governance"
  },
  {
    "id": "dl_mcq_1",
    "subject": "Deep Learning",
    "category": "Activations",
    "question": "Why does the standard Sigmoid activation function cause vanishing gradients when used across many layers in deep neural networks?",
    "options": [
      "Its output is unbounded, leading to overflow",
      "Its maximum derivative is 0.25, and approaches zero rapidly when inputs move away from zero",
      "It cannot be differentiated",
      "It produces non-deterministic values on GPUs"
    ],
    "answer": 1,
    "explanation": "The derivative of Sigmoid is σ(z)(1 - σ(z)), which maxes out at 0.25 at z=0 and drops to near zero for |z| > 4. Repeated chain rule multiplications cause gradients in early layers to vanish.",
    "difficulty": "easy",
    "tags": [
      "deep-learning",
      "activations",
      "sigmoid"
    ],
    "relatedTopicId": "deep-learning_neural-networks-and-backpropagation"
  },
  {
    "id": "dl_mcq_2",
    "subject": "Deep Learning",
    "category": "Architectures",
    "question": "How do Residual connections (ResNet) solve the degradation problem in training very deep networks (100+ layers)?",
    "options": [
      "By doubling the number of convolutional kernels at every layer",
      "By adding an identity skip connection a_{l+1} = F(a_l) + a_l whose gradient includes an additive +1 term",
      "By replacing backpropagation with genetic algorithms",
      "By converting 2D convolutions into separable 1D convolutions"
    ],
    "answer": 1,
    "explanation": "The skip connection formulation ensures ∂a_{l+1}/∂a_l = ∂F/∂a_l + 1. The additive +1 acts as an uninterrupted gradient highway, allowing signals to flow back directly through layers.",
    "difficulty": "medium",
    "tags": [
      "deep-learning",
      "resnet",
      "skip-connections"
    ],
    "relatedTopicId": "deep-learning_neural-networks-and-backpropagation"
  },
  {
    "id": "dl_mcq_3",
    "subject": "Deep Learning",
    "category": "Weight Initialization",
    "question": "Which weight initialization strategy is specifically derived for layers using ReLU or Leaky ReLU activations?",
    "options": [
      "Xavier / Glorot Initialization",
      "He / Kaiming Initialization",
      "Zero Initialization",
      "LeCun Normal Initialization"
    ],
    "answer": 1,
    "explanation": "He (Kaiming) initialization sets Var(W) = 2 / n_in, doubling the variance compared to Xavier to compensate for the fact that ReLU zeroes out roughly 50% of activations in each layer.",
    "difficulty": "medium",
    "tags": [
      "deep-learning",
      "initialization",
      "kaiming"
    ],
    "relatedTopicId": "deep-learning_optimization-regularization-and-normalization"
  },
  {
    "id": "dl_mcq_4",
    "subject": "Deep Learning",
    "category": "Optimizers",
    "question": "How does AdamW fundamentally differ from the standard Adam optimizer when L2 regularization is configured?",
    "options": [
      "AdamW multiplies gradients by a constant factor",
      "AdamW decouples weight decay directly from gradient updates rather than decaying through adaptive moving moments",
      "AdamW eliminates momentum entirely",
      "AdamW works only on CPU architectures"
    ],
    "answer": 1,
    "explanation": "In standard Adam, L2 regularization is added directly to gradients, which distorts decay through adaptive moving moments. AdamW decouples weight decay directly, applying it directly to parameters.",
    "difficulty": "hard",
    "tags": [
      "deep-learning",
      "optimizers",
      "adamw"
    ],
    "relatedTopicId": "deep-learning_optimization-regularization-and-normalization"
  },
  {
    "id": "dl_mcq_5",
    "subject": "Deep Learning",
    "category": "Attention",
    "question": "What is the purpose of dividing the dot product Q·K^T by √d_k in Scaled Dot-Product Attention?",
    "options": [
      "To make the matrix square",
      "To prevent large dot product magnitudes from pushing the softmax into regions with vanishing gradients",
      "To reduce memory consumption of attention weights",
      "To eliminate the need for value projections"
    ],
    "answer": 1,
    "explanation": "The variance of the dot product of two vectors of dimension d_k is d_k. Scaling by √d_k normalizes the variance back to 1, preventing large values from saturating the softmax into near-zero gradient regions.",
    "difficulty": "medium",
    "tags": [
      "deep-learning",
      "transformers",
      "attention"
    ],
    "relatedTopicId": "deep-learning_self-attention-and-transformer-internals"
  },
  {
    "id": "dl_mcq_6",
    "subject": "Deep Learning",
    "category": "Normalization",
    "question": "Why is Layer Normalization preferred over Batch Normalization in Transformers and sequence processing models?",
    "options": [
      "Layer Normalization requires zero floating-point operations",
      "Layer Normalization normalizes across features independently for each sequence token without batch dependency",
      "Layer Normalization eliminates the need for activation functions",
      "Batch Normalization cannot be computed on GPUs"
    ],
    "answer": 1,
    "explanation": "Batch Normalization depends on batch statistics and struggles with variable sequence lengths and small batch sizes. Layer Normalization operates along feature dimensions per token independently.",
    "difficulty": "medium",
    "tags": [
      "deep-learning",
      "layernorm",
      "transformers"
    ],
    "relatedTopicId": "deep-learning_optimization-regularization-and-normalization"
  },
  {
    "id": "dl_mcq_7",
    "subject": "Deep Learning",
    "category": "Regularization",
    "question": "What does Inverted Dropout do during the training phase to eliminate test-time adjustments?",
    "options": [
      "Applies dropout to weights rather than activations",
      "Scales active neuron outputs by 1 / (1 - p) during training so test-time forward pass requires no modification",
      "Randomly flips activation signs from positive to negative",
      "Freezes gradients in odd-numbered layers"
    ],
    "answer": 1,
    "explanation": "Inverted Dropout divides active activations by (1 - p) during training forward passes. This preserves expected values, allowing inference to run at full scale without test-time weight multiplication.",
    "difficulty": "easy",
    "tags": [
      "deep-learning",
      "regularization",
      "dropout"
    ],
    "relatedTopicId": "deep-learning_optimization-regularization-and-normalization"
  },
  {
    "id": "dl_mcq_8",
    "subject": "Deep Learning",
    "category": "Computer Vision",
    "question": "Given an input feature map of size 32x32, convolution kernel size 5x5, padding 2, and stride 2, what is the output spatial size?",
    "options": [
      "16x16",
      "14x14",
      "15x15",
      "32x32"
    ],
    "answer": 0,
    "explanation": "Output size O = floor((W - K + 2P) / S) + 1 = floor((32 - 5 + 4) / 2) + 1 = floor(31 / 2) + 1 = 15 + 1 = 16.",
    "difficulty": "medium",
    "tags": [
      "deep-learning",
      "cnn",
      "convolution-math"
    ],
    "relatedTopicId": "deep-learning_cnns-rnns-and-transformers"
  },
  {
    "id": "dl_mcq_9",
    "subject": "Deep Learning",
    "category": "Vision Transformers",
    "question": "In Vision Transformers (ViT), how are 2D images converted into input sequences suitable for standard Transformer encoders?",
    "options": [
      "By computing Fourier transforms over pixel values",
      "By dividing the image into non-overlapping patches (e.g. 16x16) and linearly projecting them into 1D embeddings",
      "By converting pixel values into ASCII characters",
      "By running a 50-layer ResNet backbone on every pixel"
    ],
    "answer": 1,
    "explanation": "ViT partitions an image into non-overlapping PxP patches (e.g. 16x16), flattens each patch into a vector, and linearly projects them to create an input sequence analogous to word tokens.",
    "difficulty": "medium",
    "tags": [
      "deep-learning",
      "vit",
      "computer-vision"
    ],
    "relatedTopicId": "deep-learning_cnns-rnns-and-transformers"
  },
  {
    "id": "dl_mcq_10",
    "subject": "Deep Learning",
    "category": "Loss Functions",
    "question": "Why is Cross-Entropy Loss combined with Softmax preferred over Mean Squared Error (MSE) for multi-class classification?",
    "options": [
      "MSE cannot compute gradients for probabilities",
      "The gradient of Cross-Entropy with Softmax is simply (p_i - y_i), preventing vanishing gradients when predictions are wrong",
      "Cross-Entropy produces lower GPU memory usage",
      "Softmax outputs cannot be subtracted"
    ],
    "answer": 1,
    "explanation": "When combined with Softmax, Cross-Entropy has gradient ∂L/∂z_i = p_i - y_i, which scales directly with error. In contrast, MSE includes a p_i(1 - p_i) term that stalls learning when the model is wrong.",
    "difficulty": "hard",
    "tags": [
      "deep-learning",
      "loss-functions",
      "cross-entropy"
    ],
    "relatedTopicId": "deep-learning_neural-networks-and-backpropagation"
  },
  {
    "id": "dl_mcq_11",
    "subject": "Deep Learning",
    "category": "Recurrent Models",
    "question": "Which gate in an LSTM determines what proportion of the previous cell state C_{t-1} is retained or erased?",
    "options": [
      "Input Gate",
      "Output Gate",
      "Forget Gate",
      "Reset Gate"
    ],
    "answer": 2,
    "explanation": "The Forget Gate f_t = σ(W_f [h_{t-1}, x_t] + b_f) produces values between 0 and 1, where 0 means \"completely discard\" and 1 means \"completely retain\" the previous memory state.",
    "difficulty": "easy",
    "tags": [
      "deep-learning",
      "lstm",
      "forget-gate"
    ],
    "relatedTopicId": "deep-learning_cnns-rnns-and-transformers"
  },
  {
    "id": "dl_mcq_12",
    "subject": "Deep Learning",
    "category": "Model Compression",
    "question": "In Knowledge Distillation, what is the role of the Temperature parameter T when softening teacher logits?",
    "options": [
      "Prevents GPU overheating during training",
      "Exposes relative probabilities assigned to incorrect classes (\"dark knowledge\") by smoothing the distribution",
      "Forces student weights to match teacher weights exactly",
      "Converts floating point weights to integers"
    ],
    "answer": 1,
    "explanation": "Higher temperature T softens the softmax output, revealing relative relationships and correlations between incorrect classes (dark knowledge) that are otherwise masked by one-hot outputs.",
    "difficulty": "medium",
    "tags": [
      "deep-learning",
      "knowledge-distillation",
      "temperature"
    ],
    "relatedTopicId": "deep-learning_neural-networks-and-backpropagation"
  },
  {
    "id": "dl_mcq_13",
    "subject": "Deep Learning",
    "category": "Distributed Training",
    "question": "Which distributed training strategy splits individual weight matrices across multiple GPUs over high-speed NVLink connections?",
    "options": [
      "Distributed Data Parallel (DDP)",
      "Tensor Parallelism (Megatron-LM)",
      "Pipeline Parallelism",
      "Zero Redundancy Optimizer Stage 1"
    ],
    "answer": 1,
    "explanation": "Tensor Parallelism partitions large matrix multiplications (e.g. self-attention QKV projections and MLP layers) intra-node across GPUs, requiring ultra-high NVLink interconnect bandwidth.",
    "difficulty": "hard",
    "tags": [
      "deep-learning",
      "distributed-training",
      "tensor-parallelism"
    ],
    "relatedTopicId": "deep-learning_distributed-training-and-mixed-precision"
  },
  {
    "id": "dl_mcq_14",
    "subject": "Deep Learning",
    "category": "Self-Supervised Learning",
    "question": "What loss function is widely used in Contrastive Learning (SimCLR) to maximize agreement between differently augmented views of the same image?",
    "options": [
      "Hinge Loss",
      "InfoNCE (NT-Xent) Loss",
      "Mean Absolute Error",
      "Focal Loss"
    ],
    "answer": 1,
    "explanation": "The InfoNCE (Normalized Temperature-scaled Cross Entropy) loss pulls representations of augmented positive pairs together while pushing representations of all other negative batch items apart.",
    "difficulty": "hard",
    "tags": [
      "deep-learning",
      "contrastive-learning",
      "infonce"
    ],
    "relatedTopicId": "deep-learning_neural-networks-and-backpropagation"
  },
  {
    "id": "dl_mcq_15",
    "subject": "Deep Learning",
    "category": "PyTorch Internals",
    "question": "In PyTorch, why should you call `model.eval()` before running validation or inference on a trained model?",
    "options": [
      "It compiles the model to C++ binaries",
      "It disables dropout layers and switches batch normalization to use running population statistics",
      "It clears all stored gradients from memory",
      "It moves model tensors from CPU to GPU"
    ],
    "answer": 1,
    "explanation": "`model.eval()` toggles evaluation mode: Dropout stops dropping activations (p=0), and BatchNorm uses accumulated running mean and variance instead of batch statistics.",
    "difficulty": "easy",
    "tags": [
      "deep-learning",
      "pytorch",
      "model-eval"
    ],
    "relatedTopicId": "deep-learning_optimization-regularization-and-normalization"
  },
  {
    "id": "llm_mcq_1",
    "subject": "LLMs and Generative AI",
    "category": "Architectures",
    "question": "What attention variant groups multiple Query heads to share a single Key and Value head, reducing KV cache memory while preserving quality?",
    "options": [
      "Multi-Head Attention (MHA)",
      "Multi-Query Attention (MQA)",
      "Grouped-Query Attention (GQA)",
      "FlashAttention-1"
    ],
    "answer": 2,
    "explanation": "Grouped-Query Attention (GQA) groups query heads (e.g. 8 queries per 1 KV head). It bridges MHA and MQA, delivering near-MQA inference memory speed with near-MHA accuracy.",
    "difficulty": "medium",
    "tags": [
      "llms",
      "gqa",
      "kv-cache"
    ],
    "relatedTopicId": "llms-and-generative-ai_llm-architectures-and-finetuning"
  },
  {
    "id": "llm_mcq_2",
    "subject": "LLMs and Generative AI",
    "category": "Fine-Tuning",
    "question": "In LoRA (Low-Rank Adaptation), how are weight updates parameterized for a frozen weight matrix W_0 of shape d x k?",
    "options": [
      "By training a sparse binary mask",
      "By low-rank matrix decomposition ΔW = (α/r) * (B · A) where A has shape r x k and B has shape d x r",
      "By quantizing weights to 2 bits",
      "By reinitializing only the bias vectors"
    ],
    "answer": 1,
    "explanation": "LoRA freezes W_0 and trains two low-rank matrices A and B where rank r ≪ min(d, k). This reduces trainable parameters by >99% and merges back into W_0 with zero inference latency overhead.",
    "difficulty": "medium",
    "tags": [
      "llms",
      "lora",
      "peft"
    ],
    "relatedTopicId": "llms-and-generative-ai_llm-alignment-rlhf-dpo-and-peft"
  },
  {
    "id": "llm_mcq_3",
    "subject": "LLMs and Generative AI",
    "category": "Alignment",
    "question": "How does Direct Preference Optimization (DPO) eliminate the traditional RLHF complexity?",
    "options": [
      "It eliminates human feedback entirely",
      "It analytically maps rewards to policies, training directly on chosen/rejected pairs with cross-entropy without an explicit reward model or RL loop",
      "It trains on synthetic data only",
      "It replaces prompt engineering with grid search"
    ],
    "answer": 1,
    "explanation": "DPO shows that the language model itself can implicitly define the reward function. It directly optimizes a classification loss on preference pairs without fitting a separate reward model or tuning PPO.",
    "difficulty": "hard",
    "tags": [
      "llms",
      "dpo",
      "alignment"
    ],
    "relatedTopicId": "llms-and-generative-ai_llm-alignment-rlhf-dpo-and-peft"
  },
  {
    "id": "llm_mcq_4",
    "subject": "LLMs and Generative AI",
    "category": "RAG Architecture",
    "question": "In Advanced RAG pipelines, what algorithm effectively combines ranked results from dense vector retrieval and sparse BM25 lexical search?",
    "options": [
      "Linear Regression",
      "Reciprocal Rank Fusion (RRF)",
      "K-Means clustering",
      "PCA projection"
    ],
    "answer": 1,
    "explanation": "Reciprocal Rank Fusion (RRF) scores items by summing 1 / (60 + rank_i) across dense and sparse retrievals, enabling effective hybrid search without requiring calibrated score normalization.",
    "difficulty": "medium",
    "tags": [
      "llms",
      "rag",
      "hybrid-search"
    ],
    "relatedTopicId": "llms-and-generative-ai_rag-vector-databases-and-agents"
  },
  {
    "id": "llm_mcq_5",
    "subject": "LLMs and Generative AI",
    "category": "Positional Embeddings",
    "question": "What is the key mathematical property of Rotary Position Embeddings (RoPE)?",
    "options": [
      "It assigns static integers to absolute token indexes",
      "It applies orthogonal rotation matrices to Query and Key projections such that their inner product depends only on relative token distance",
      "It removes positional encodings from attention",
      "It compresses token sequences into single embeddings"
    ],
    "answer": 1,
    "explanation": "RoPE rotates Query and Key representations in 2D chunks. The inner product ⟨R_m q, R_n k⟩ decays smoothly as relative distance (m - n) grows, facilitating context-length extrapolation.",
    "difficulty": "hard",
    "tags": [
      "llms",
      "rope",
      "transformers"
    ],
    "relatedTopicId": "llms-and-generative-ai_llm-architectures-and-finetuning"
  },
  {
    "id": "llm_mcq_6",
    "subject": "LLMs and Generative AI",
    "category": "Sampling",
    "question": "What sampling strategy dynamically selects the smallest set of tokens whose cumulative probability exceeds threshold p?",
    "options": [
      "Top-k sampling",
      "Greedy decoding",
      "Nucleus / Top-p sampling",
      "Beam search"
    ],
    "answer": 2,
    "explanation": "Top-p (Nucleus) sampling truncates the tail of the probability distribution by keeping the smallest subset of candidate tokens whose cumulative probability exceeds p (e.g. 0.90), dynamically adapting pool size.",
    "difficulty": "easy",
    "tags": [
      "llms",
      "sampling",
      "top-p"
    ],
    "relatedTopicId": "llms-and-generative-ai_prompt-engineering-and-structured-outputs"
  },
  {
    "id": "llm_mcq_7",
    "subject": "LLMs and Generative AI",
    "category": "Protocols & Agents",
    "question": "What is the Model Context Protocol (MCP) introduced to standardize in generative AI applications?",
    "options": [
      "GPU hardware driver interfaces for PyTorch",
      "An open standard protocol for connecting AI assistants and LLMs to local files, tools, and remote resources via JSON-RPC",
      "A tokenization scheme for multimodal vision models",
      "A benchmarking dataset for mathematical reasoning"
    ],
    "answer": 1,
    "explanation": "MCP is an open protocol standardizing how LLMs interface with resources, prompts, and tools via JSON-RPC, replacing proprietary glue code with reusable integrations.",
    "difficulty": "easy",
    "tags": [
      "llms",
      "mcp",
      "agents"
    ],
    "relatedTopicId": "llms-and-generative-ai_rag-vector-databases-and-agents"
  },
  {
    "id": "llm_mcq_8",
    "subject": "LLMs and Generative AI",
    "category": "Vector Search",
    "question": "What graph-based indexing algorithm delivers sub-millisecond approximate nearest neighbor retrieval in vector databases?",
    "options": [
      "B-Tree Index",
      "Inverted Full-Text Index",
      "Hierarchical Navigable Small World (HNSW)",
      "R-Tree Spatial Index"
    ],
    "answer": 2,
    "explanation": "HNSW builds a multi-layer geometric graph structure inspired by Skip Lists, providing logarithmic search time O(log N) with high recall for high-dimensional vector similarity.",
    "difficulty": "medium",
    "tags": [
      "llms",
      "hnsw",
      "vector-databases"
    ],
    "relatedTopicId": "llms-and-generative-ai_rag-vector-databases-and-agents"
  },
  {
    "id": "llm_mcq_9",
    "subject": "LLMs and Generative AI",
    "category": "Serving Optimization",
    "question": "How does PagedAttention (vLLM) resolve the major bottleneck in high-throughput LLM serving?",
    "options": [
      "By quantizing models to 1 bit",
      "By allocating KV cache into non-contiguous virtual memory blocks, eliminating memory fragmentation",
      "By deleting all past conversational context",
      "By converting Python code to C++"
    ],
    "answer": 1,
    "explanation": "PagedAttention applies operating system paging principles to the KV cache, allocating memory in fixed-size blocks dynamically. It reduces memory waste from 60–80% to under 4%, doubling serving throughput.",
    "difficulty": "hard",
    "tags": [
      "llms",
      "vllm",
      "pagedattention"
    ],
    "relatedTopicId": "llms-and-generative-ai_llm-architectures-and-finetuning"
  },
  {
    "id": "llm_mcq_10",
    "subject": "LLMs and Generative AI",
    "category": "Evaluation",
    "question": "In the Ragas evaluation framework, what metric measures whether claims made in generated text are grounded in retrieved context?",
    "options": [
      "Answer Relevance",
      "Context Recall",
      "Faithfulness",
      "Context Precision"
    ],
    "answer": 2,
    "explanation": "Faithfulness evaluates factual consistency between the generated answer and retrieved context chunks, directly measuring the hallucination rate of a RAG pipeline.",
    "difficulty": "medium",
    "tags": [
      "llms",
      "ragas",
      "evaluation"
    ],
    "relatedTopicId": "llms-and-generative-ai_llm-evaluation-benchmarks-and-hallucinations"
  },
  {
    "id": "llm_mcq_11",
    "subject": "LLMs and Generative AI",
    "category": "Security",
    "question": "What security attack occurs when an attacker hides malicious instructions in a third-party document retrieved by an LLM via RAG?",
    "options": [
      "Direct Jailbreaking",
      "Indirect Prompt Injection",
      "Model Inversion",
      "DDoS Token Flooding"
    ],
    "answer": 1,
    "explanation": "Indirect prompt injection occurs when external untrusted content processed by an LLM (e.g. web pages, emails, indexed PDFs) contains adversarial prompts that hijack the model’s execution flow.",
    "difficulty": "medium",
    "tags": [
      "llms",
      "security",
      "prompt-injection"
    ],
    "relatedTopicId": "llms-and-generative-ai_prompt-engineering-and-structured-outputs"
  },
  {
    "id": "llm_mcq_12",
    "subject": "LLMs and Generative AI",
    "category": "Structured Outputs",
    "question": "How do Constrained Decoding frameworks (Outlines / Guidance) ensure 100% valid JSON matching a Pydantic schema?",
    "options": [
      "By prompting the model repeatedly until the output parses successfully",
      "By masking invalid tokens with -∞ logits at each generation step according to a Finite State Machine (FSM)",
      "By running a regex replace on the generated string post-hoc",
      "By training a specialized parser transformer"
    ],
    "answer": 1,
    "explanation": "Constrained decoding compiles schemas into a Finite State Machine (FSM). At every step, tokens that would violate the grammar are masked out in the logits vector before softmax, guaranteeing validity.",
    "difficulty": "hard",
    "tags": [
      "llms",
      "structured-outputs",
      "constrained-decoding"
    ],
    "relatedTopicId": "llms-and-generative-ai_prompt-engineering-and-structured-outputs"
  },
  {
    "id": "llm_mcq_13",
    "subject": "LLMs and Generative AI",
    "category": "Quantization",
    "question": "Which post-training quantization method identifies that preserving only 1% of salient weights in FP16 allows quantizing 99% of weights to INT4 with zero quality loss?",
    "options": [
      "GPTQ",
      "AWQ (Activation-aware Weight Quantization)",
      "GGUF Q4_K_M",
      "NF4"
    ],
    "answer": 1,
    "explanation": "AWQ demonstrates that weights with large activation magnitudes protect model performance. Protecting this top 1% salient channel in higher precision allows the remaining 99% to be quantized to INT4 safely.",
    "difficulty": "hard",
    "tags": [
      "llms",
      "quantization",
      "awq"
    ],
    "relatedTopicId": "llms-and-generative-ai_llm-architectures-and-finetuning"
  },
  {
    "id": "llm_mcq_14",
    "subject": "LLMs and Generative AI",
    "category": "Agent Architecture",
    "question": "What prompt reasoning paradigm alternates between generating thoughts, calling external tools, and observing outcomes?",
    "options": [
      "Chain-of-Thought (CoT)",
      "ReAct (Reasoning + Acting)",
      "Few-Shot Exemplar",
      "Skeleton-of-Thought"
    ],
    "answer": 1,
    "explanation": "ReAct explicitly interleaves reasoning traces (Thought) and task-specific actions (Action / Tool Call), receiving external Observations before synthesizing conclusions.",
    "difficulty": "easy",
    "tags": [
      "llms",
      "agents",
      "react"
    ],
    "relatedTopicId": "llms-and-generative-ai_rag-vector-databases-and-agents"
  },
  {
    "id": "llm_mcq_15",
    "subject": "LLMs and Generative AI",
    "category": "Latency Optimization",
    "question": "What technique uses a small draft model to generate candidate tokens which are verified in parallel by a larger target model in a single forward pass?",
    "options": [
      "Beam Search",
      "Speculative Decoding",
      "PagedAttention",
      "LoRA Merging"
    ],
    "answer": 1,
    "explanation": "Speculative decoding employs an efficient draft model to propose K candidate tokens quickly. The large target model validates all K candidates simultaneously in a single forward pass, providing 2–3x latency speedups.",
    "difficulty": "medium",
    "tags": [
      "llms",
      "latency",
      "speculative-decoding"
    ],
    "relatedTopicId": "llms-and-generative-ai_llm-architectures-and-finetuning"
  },
  {
    "id": "mlops_mcq_1",
    "subject": "MLOps and AI Engineering",
    "category": "Core Concepts",
    "question": "What is the primary difference between Data Drift and Concept Drift in production ML monitoring?",
    "options": [
      "Data drift affects training; concept drift affects validation",
      "Data drift is a shift in input distribution P(X); Concept drift is a change in relationship P(Y | X)",
      "Data drift is detected via F1 score; Concept drift is detected via latency",
      "Data drift occurs only in computer vision models"
    ],
    "answer": 1,
    "explanation": "Data drift (covariate shift) means the input feature distribution P(X) changes while the ground-truth relationship stays constant. Concept drift means the underlying relationship P(Y | X) itself has changed.",
    "difficulty": "medium",
    "tags": [
      "mlops",
      "drift",
      "covariate-shift"
    ],
    "relatedTopicId": "mlops-and-ai-engineering_model-serving-and-monitoring"
  },
  {
    "id": "mlops_mcq_2",
    "subject": "MLOps and AI Engineering",
    "category": "Drift Metrics",
    "question": "What value of the Population Stability Index (PSI) generally triggers an automated model retraining pipeline?",
    "options": [
      "PSI < 0.05",
      "PSI between 0.05 and 0.1",
      "PSI > 0.2",
      "PSI = 0.0"
    ],
    "answer": 2,
    "explanation": "Standard PSI guidelines: PSI < 0.1 indicates no significant shift; 0.1 <= PSI <= 0.2 indicates moderate change requiring monitoring; PSI > 0.2 represents significant distribution drift requiring retraining.",
    "difficulty": "easy",
    "tags": [
      "mlops",
      "psi",
      "monitoring"
    ],
    "relatedTopicId": "mlops-and-ai-engineering_model-serving-and-monitoring"
  },
  {
    "id": "mlops_mcq_3",
    "subject": "MLOps and AI Engineering",
    "category": "Feature Stores",
    "question": "How does a Feature Store (such as Feast) prevent Training-Serving Skew?",
    "options": [
      "By automatically retraining models every hour",
      "By providing unified feature definitions with point-in-time joins for training and low-latency key-value lookups for inference",
      "By compressing datasets into parquet files",
      "By running gradient descent on the database server"
    ],
    "answer": 1,
    "explanation": "Feature stores ensure feature computation logic is defined once. The offline store creates point-in-time historical datasets without leakage, while the online store (Redis) serves identical feature values to inference APIs.",
    "difficulty": "medium",
    "tags": [
      "mlops",
      "feature-store",
      "training-serving-skew"
    ],
    "relatedTopicId": "mlops-and-ai-engineering_feature-stores-and-data-versioning"
  },
  {
    "id": "mlops_mcq_4",
    "subject": "MLOps and AI Engineering",
    "category": "Deployment",
    "question": "What deployment strategy mirrors production traffic asynchronously to a candidate model without returning candidate outputs to users?",
    "options": [
      "Canary Deployment",
      "Shadow Deployment",
      "Blue/Green Deployment",
      "A/B Test"
    ],
    "answer": 1,
    "explanation": "In shadow deployment, real-world live requests are copied to the candidate model to measure latency, stability, and score distributions without impacting user experience or operational safety.",
    "difficulty": "easy",
    "tags": [
      "mlops",
      "deployment",
      "shadow-deployment"
    ],
    "relatedTopicId": "mlops-and-ai-engineering_ci-cd-for-ml-and-deployment-strategies"
  },
  {
    "id": "mlops_mcq_5",
    "subject": "MLOps and AI Engineering",
    "category": "Serving Runtimes",
    "question": "What feature in NVIDIA Triton Inference Server buffers incoming asynchronous requests for a configurable time window to execute parallel GPU batches?",
    "options": [
      "Model Pipelining",
      "Dynamic Batching",
      "Multi-Instance GPU",
      "Kernel Profiling"
    ],
    "answer": 1,
    "explanation": "Dynamic Batching buffers client requests over a micro-window (e.g. 5ms), forming a contiguous batch that fully saturates GPU tensor cores and multiplies throughput by 5–10x.",
    "difficulty": "medium",
    "tags": [
      "mlops",
      "triton",
      "dynamic-batching"
    ],
    "relatedTopicId": "mlops-and-ai-engineering_model-serving-and-monitoring"
  },
  {
    "id": "mlops_mcq_6",
    "subject": "MLOps and AI Engineering",
    "category": "Data Versioning",
    "question": "How does DVC (Data Version Control) enable Git repositories to track multi-gigabyte datasets without repository bloat?",
    "options": [
      "By converting images into text files",
      "By storing lightweight .dvc hash pointer files in Git while syncing actual binary data to cloud object stores",
      "By deleting historical data versions automatically",
      "By using WebSockets for streaming data"
    ],
    "answer": 1,
    "explanation": "DVC computes hashes of large files/directories and writes tiny `.dvc` metadata files that are committed to Git, while syncing actual binary payloads to remote S3/GCS buckets via `dvc push/pull`.",
    "difficulty": "easy",
    "tags": [
      "mlops",
      "dvc",
      "versioning"
    ],
    "relatedTopicId": "mlops-and-ai-engineering_feature-stores-and-data-versioning"
  },
  {
    "id": "mlops_mcq_7",
    "subject": "MLOps and AI Engineering",
    "category": "Security",
    "question": "Why is loading untrusted model files with Python’s standard `pickle.load()` dangerous?",
    "options": [
      "Pickle files are limited to 2GB in size",
      "Pickle deserialization can execute arbitrary operating system code injected via `__reduce__`",
      "Pickle files cannot run on GPU architectures",
      "Pickle alters model floating point precision"
    ],
    "answer": 1,
    "explanation": "Pickle deserialization allows objects to define executable initialization routines (`__reduce__`), enabling malicious actors to inject arbitrary system commands or reverse shells into model files.",
    "difficulty": "medium",
    "tags": [
      "mlops",
      "security",
      "pickle"
    ],
    "relatedTopicId": "mlops-and-ai-engineering_model-serving-and-monitoring"
  },
  {
    "id": "mlops_mcq_8",
    "subject": "MLOps and AI Engineering",
    "category": "Model Serialization",
    "question": "What safe tensor serialization format developed by Hugging Face prevents arbitrary code execution and supports instant zero-copy loading?",
    "options": [
      "ONNX",
      "Pickle",
      "Safetensors",
      "HDF5"
    ],
    "answer": 2,
    "explanation": "`safetensors` contains only raw tensor buffers and a header with zero executable code, eliminating code execution vulnerabilities while enabling zero-copy memory mapping (`mmap`) for instant load times.",
    "difficulty": "easy",
    "tags": [
      "mlops",
      "safetensors",
      "security"
    ],
    "relatedTopicId": "mlops-and-ai-engineering_model-serving-and-monitoring"
  },
  {
    "id": "mlops_mcq_9",
    "subject": "MLOps and AI Engineering",
    "category": "Hardware Management",
    "question": "What NVIDIA technology allows partitioning an A100 or H100 GPU into up to 7 isolated hardware instances with dedicated memory and compute cores?",
    "options": [
      "SLI (Scalable Link Interface)",
      "MIG (Multi-Instance GPU)",
      "CUDA Streams",
      "NVLink"
    ],
    "answer": 1,
    "explanation": "MIG partitions a physical GPU into up to 7 hardware-isolated instances with dedicated memory, crossbars, and compute cores, providing predictable QoS and isolation for multi-tenant workloads.",
    "difficulty": "medium",
    "tags": [
      "mlops",
      "gpu",
      "mig"
    ],
    "relatedTopicId": "mlops-and-ai-engineering_model-serving-and-monitoring"
  },
  {
    "id": "mlops_mcq_10",
    "subject": "MLOps and AI Engineering",
    "category": "LLMOps Monitoring",
    "question": "In LLMOps monitoring, what metric measures the delay from request submission until the first generated token is streamed back to the client?",
    "options": [
      "Inter-Token Latency (ITL)",
      "Time to First Token (TTFT)",
      "Tokens Per Second (TPS)",
      "Perplexity"
    ],
    "answer": 1,
    "explanation": "TTFT measures the time required for prompt ingestion, embedding, retrieval, and generating token #1. It is the critical latency metric determining user perception of responsiveness in conversational apps.",
    "difficulty": "easy",
    "tags": [
      "mlops",
      "llmops",
      "ttft"
    ],
    "relatedTopicId": "mlops-and-ai-engineering_model-serving-and-monitoring"
  },
  {
    "id": "mlops_mcq_11",
    "subject": "MLOps and AI Engineering",
    "category": "Caching",
    "question": "How does Semantic Caching differ from standard exact-match HTTP/Redis caching for LLM APIs?",
    "options": [
      "It stores tokens in GPU SRAM",
      "It embeds queries and returns cached responses when cosine similarity exceeds a high threshold (e.g. 0.96), even if prompt wording differs",
      "It deletes responses after 5 minutes",
      "It works only for image generation models"
    ],
    "answer": 1,
    "explanation": "Semantic caching uses vector embeddings to match queries with semantically equivalent meanings (\"What is the capital of France?\" vs \"Tell me France's capital city\"), delivering sub-20ms hits at zero LLM cost.",
    "difficulty": "medium",
    "tags": [
      "mlops",
      "caching",
      "semantic-cache"
    ],
    "relatedTopicId": "mlops-and-ai-engineering_model-serving-and-monitoring"
  },
  {
    "id": "mlops_mcq_12",
    "subject": "MLOps and AI Engineering",
    "category": "Pipeline Orchestration",
    "question": "Which orchestrator runs each machine learning pipeline step as an isolated container natively on Kubernetes with built-in artifact tracking?",
    "options": [
      "Celery",
      "Cron",
      "Kubeflow Pipelines (KFP)",
      "RabbitMQ"
    ],
    "answer": 2,
    "explanation": "Kubeflow Pipelines uses Kubernetes and Argo Workflows to execute each step in a dedicated container with fine-grained CPU/GPU specifications and native artifact lineage logging.",
    "difficulty": "medium",
    "tags": [
      "mlops",
      "kubeflow",
      "orchestration"
    ],
    "relatedTopicId": "mlops-and-ai-engineering_experiment-tracking-and-pipelines"
  },
  {
    "id": "mlops_mcq_13",
    "subject": "MLOps and AI Engineering",
    "category": "Testing",
    "question": "In the CheckList testing framework for ML, what type of test perturbs an input in a way that should produce identical model output (e.g. changing names in sentiment analysis)?",
    "options": [
      "Minimum Functionality Test (MFT)",
      "Invariance Test (INV)",
      "Directional Expectation Test (DIR)",
      "Stress Test"
    ],
    "answer": 1,
    "explanation": "Invariance tests verify that introducing task-irrelevant variations (e.g. replacing person names, locations, or typos) does not change the model’s prediction.",
    "difficulty": "medium",
    "tags": [
      "mlops",
      "testing",
      "checklist"
    ],
    "relatedTopicId": "mlops-and-ai-engineering_ci-cd-for-ml-and-deployment-strategies"
  },
  {
    "id": "mlops_mcq_14",
    "subject": "MLOps and AI Engineering",
    "category": "Model Compilation",
    "question": "What optimization does TensorRT perform to reduce GPU memory bandwidth round-trips when deploying neural networks?",
    "options": [
      "Layer & Tensor Kernel Fusion (e.g. combining Conv + Bias + ReLU into a single GPU kernel)",
      "Training on float64 double precision",
      "Converting models to Python scripts",
      "Running models across multiple cloud regions"
    ],
    "answer": 0,
    "explanation": "TensorRT fuses adjacent layers (e.g., Convolution + Bias + Activation) into a single optimized CUDA kernel, eliminating intermediate write/read rounds to GPU VRAM and speeding up execution.",
    "difficulty": "hard",
    "tags": [
      "mlops",
      "tensorrt",
      "kernel-fusion"
    ],
    "relatedTopicId": "mlops-and-ai-engineering_model-optimization-quantization-and-edge-deployment"
  },
  {
    "id": "mlops_mcq_15",
    "subject": "MLOps and AI Engineering",
    "category": "Governance & Registries",
    "question": "What are the four standardized stages a model version transitions through in an enterprise MLflow Model Registry?",
    "options": [
      "Alpha, Beta, RC, Gold",
      "None/Development, Staging, Production, Archived",
      "Draft, Review, Published, Deleted",
      "Local, Docker, Kubernetes, Cloud"
    ],
    "answer": 1,
    "explanation": "The standard MLflow model lifecycle stages are Development (None), Staging (undergoing automated testing/shadow evaluation), Production (handling live traffic), and Archived (superseded versions).",
    "difficulty": "easy",
    "tags": [
      "mlops",
      "mlflow",
      "model-registry"
    ],
    "relatedTopicId": "mlops-and-ai-engineering_experiment-tracking-and-pipelines"
  }
];
