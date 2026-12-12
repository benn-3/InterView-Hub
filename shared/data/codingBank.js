/**
 * Canonical Coding Problem Bank (Public Metadata Only)
 * - Reused across client workspace, coding interviews, and readiness engine.
 * - NEVER stores hidden test cases (hidden test cases reside strictly on the server).
 */

export const SUPPORTED_LANGUAGES = [
  { id: 'javascript', label: 'JavaScript (Node 20)', monacoLang: 'javascript', extension: 'js' },
  { id: 'python', label: 'Python 3.12', monacoLang: 'python', extension: 'py' },
  { id: 'java', label: 'Java 17', monacoLang: 'java', extension: 'java' },
  { id: 'cpp', label: 'C++ 20 (g++)', monacoLang: 'cpp', extension: 'cpp' },
];

export const codingProblemsCatalog = [
  {
    id: 'code_1',
    title: 'Two Sum',
    subject: 'DSA',
    subjectId: 'dsa',
    difficulty: 'easy',
    tags: ['Arrays', 'Hash Map'],
    supportedLanguages: ['javascript', 'python', 'java', 'cpp'],
    relatedTopicId: 'dsa_hash-tables',
    description:
      'Given an array of integers `nums` and an integer `target`, return indices of the two numbers such that they add up to `target`. You may assume that each input would have exactly one solution, and you may not use the same element twice.',
    inputFormat: 'JSON payload: { "nums": number[], "target": number }',
    outputFormat: 'JSON array of two indices: [i, j]',
    input: 'nums = [2, 7, 11, 15], target = 9',
    output: '[0, 1]',
    example:
      'Input: nums = [2,7,11,15], target = 9\nOutput: [0,1]\nExplanation: Because nums[0] + nums[1] == 9, we return [0, 1].',
    examples: [
      { input: '{"nums":[2,7,11,15],"target":9}', output: '[0,1]', explanation: 'nums[0] + nums[1] = 2 + 7 = 9.' },
      { input: '{"nums":[3,2,4],"target":6}', output: '[1,2]', explanation: 'nums[1] + nums[2] = 2 + 4 = 6.' },
    ],
    constraints:
      '• 2 <= nums.length <= 10^4\n• -10^9 <= nums[i] <= 10^9\n• -10^9 <= target <= 10^9\n• Only one valid answer exists.',
    expectedApproach:
      'Use a Hash Map to store complement values `(target - nums[i]) -> index`. This reduces time complexity from brute force O(n²) to O(n) with O(n) space complexity.',
    expectedComplexity: { time: 'O(n)', space: 'O(n)' },
    hints: [
      'A nested loop checks every pair in O(n²). How can you check if `target - nums[i]` was already seen in O(1)?',
      'Insert each number into a hash map AFTER checking whether its complement already exists so you never reuse the same index.',
    ],
    starterCode: {
      javascript: `function solve(input) {\n  const { nums, target } = input;\n  // Return [i, j]\n  return [];\n}`,
      python: `def solve(data):\n    nums = data["nums"]\n    target = data["target"]\n    # Return [i, j]\n    return []`,
      java: `import java.util.*;\n\npublic class Solution {\n    public int[] twoSum(int[] nums, int target) {\n        Map<Integer, Integer> map = new HashMap<>();\n        // Return new int[] { i, j }\n        return new int[] {};\n    }\n}`,
      cpp: `#include <vector>\n#include <unordered_map>\nusing namespace std;\n\nclass Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        // Return {i, j}\n        return {};\n    }\n};`,
    },
    publicTestCases: [
      { id: 'pub_1', input: '{"nums":[2,7,11,15],"target":9}', expectedOutput: '[0,1]' },
      { id: 'pub_2', input: '{"nums":[3,2,4],"target":6}', expectedOutput: '[1,2]' },
    ],
    solution: `// Java Solution - O(n) Time, O(n) Space
import java.util.HashMap;
import java.util.Map;

public class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> map = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int complement = target - nums[i];
            if (map.containsKey(complement)) {
                return new int[] { map.get(complement), i };
            }
            map.put(nums[i], i);
        }
        throw new IllegalArgumentException("No two sum solution");
    }
}`,
    compilerUrl: 'https://www.jdoodle.com/online-java-compiler/',
  },
  {
    id: 'code_2',
    title: 'Reverse a Linked List',
    subject: 'DSA',
    subjectId: 'dsa',
    difficulty: 'easy',
    tags: ['Linked Lists', 'Recursion'],
    supportedLanguages: ['javascript', 'python', 'java', 'cpp'],
    relatedTopicId: 'dsa_trees-and-graphs',
    description:
      'Given the head of a singly linked list (serialized as an array `[v1, v2, ...]`), reverse the list, and return the reversed sequence.',
    inputFormat: 'JSON payload: { "head": number[] }',
    outputFormat: 'Reversed array representation of linked list values',
    input: 'head = [1, 2, 3, 4, 5]',
    output: '[5, 4, 3, 2, 1]',
    example: 'Input: head = [1,2,3,4,5]\nOutput: [5,4,3,2,1]',
    examples: [
      { input: '{"head":[1,2,3,4,5]}', output: '[5,4,3,2,1]', explanation: 'Pointers reversed iteratively from head to tail.' },
      { input: '{"head":[1,2]}', output: '[2,1]', explanation: 'Two-node swap.' },
    ],
    constraints: '• The number of nodes in the list is the range [0, 5000].\n• -5000 <= Node.val <= 5000',
    expectedApproach:
      'Iterative approach: Maintain three pointers (`prev = null`, `curr = head`, `next = null`). In each step, save `curr.next`, redirect `curr.next` to `prev`, then advance `prev` and `curr`.',
    expectedComplexity: { time: 'O(n)', space: 'O(1)' },
    hints: [
      'Before overwriting `curr.next`, store `curr.next` in a temporary pointer so you do not lose the rest of the list.',
      'An empty list `[]` or single-node `[x]` should be returned safely.',
    ],
    starterCode: {
      javascript: `function solve(input) {\n  const { head } = input;\n  // Build/reverse nodes or return reversed list\n  return [];\n}`,
      python: `def solve(data):\n    head = data["head"]\n    # Return reversed list\n    return []`,
      java: `class ListNode { int val; ListNode next; ListNode(int v) { val = v; } }\n\npublic class Solution {\n    public ListNode reverseList(ListNode head) {\n        // Maintain prev, curr, next pointers\n        return head;\n    }\n}`,
      cpp: `struct ListNode { int val; ListNode* next; ListNode(int v): val(v), next(nullptr) {} };\n\nclass Solution {\npublic:\n    ListNode* reverseList(ListNode* head) {\n        return head;\n    }\n};`,
    },
    publicTestCases: [
      { id: 'pub_1', input: '{"head":[1,2,3,4,5]}', expectedOutput: '[5,4,3,2,1]' },
      { id: 'pub_2', input: '{"head":[]}', expectedOutput: '[]' },
    ],
    solution: `// Java Solution - O(n) Time, O(1) Space
class ListNode {
    int val;
    ListNode next;
    ListNode(int val) { this.val = val; }
}

public class Solution {
    public ListNode reverseList(ListNode head) {
        ListNode prev = null;
        ListNode curr = head;
        while (curr != null) {
            ListNode nextTemp = curr.next;
            curr.next = prev;
            prev = curr;
            curr = nextTemp;
        }
        return prev;
    }
}`,
    compilerUrl: 'https://www.jdoodle.com/online-java-compiler/',
  },
  {
    id: 'code_3',
    title: 'LRU Cache (Design Pattern & DS)',
    subject: 'OOP',
    subjectId: 'oop',
    difficulty: 'medium',
    tags: ['Hash Maps', 'Linked Lists', 'Design Pattern'],
    supportedLanguages: ['javascript', 'python', 'java', 'cpp'],
    relatedTopicId: 'oop_oop-interview-study-material',
    description:
      'Design a data structure that follows the constraints of a Least Recently Used (LRU) cache. Implement LRUCache with `get(key)` and `put(key, value)` both running in O(1) average time complexity.',
    inputFormat: 'Operations array + args: { "capacity": number, "ops": Array<{ op: "get"|"put", key: number, value?: number }> }',
    outputFormat: 'Array of results per operation (null for put, integer or -1 for get)',
    input: 'LRUCache(2); put(1, 1); put(2, 2); get(1); put(3, 3); get(2);',
    output: '[null, null, null, 1, null, -1]',
    example:
      'LRUCache lRUCache = new LRUCache(2);\nlRUCache.put(1, 1);\nlRUCache.put(2, 2);\nlRUCache.get(1); // 1\nlRUCache.put(3, 3); // evicts key 2\nlRUCache.get(2); // -1',
    examples: [
      {
        input: '{"capacity":2,"ops":[{"op":"put","key":1,"value":1},{"op":"put","key":2,"value":2},{"op":"get","key":1},{"op":"put","key":3,"value":3},{"op":"get","key":2}]}',
        output: '[null,null,1,null,-1]',
        explanation: 'Key 1 was accessed, so key 2 became least recently used and was evicted.',
      },
    ],
    constraints:
      '• 1 <= capacity <= 3000\n• 0 <= key <= 10^4\n• 0 <= value <= 10^5\n• O(1) time complexity for both get and put.',
    expectedApproach:
      'Combine a Doubly Linked List (for O(1) node addition to head and removal from tail) with a Hash Map (for O(1) key-to-node lookup).',
    expectedComplexity: { time: 'O(1) per op', space: 'O(capacity)' },
    hints: [
      'A singly linked list cannot delete an interior node in O(1). Use sentinel head/tail pointers in a doubly linked list.',
      'Updating an existing key via `put` should also promote it to most-recently-used without overflowing capacity.',
    ],
    starterCode: {
      javascript: `class LRUCache {\n  constructor(capacity) {\n    this.capacity = capacity;\n    this.map = new Map();\n  }\n  get(key) {\n    return -1;\n  }\n  put(key, value) {}\n}\nfunction solve(input) {\n  const cache = new LRUCache(input.capacity);\n  return input.ops.map((o) => o.op === 'get' ? cache.get(o.key) : (cache.put(o.key, o.value), null));\n}`,
      python: `from collections import OrderedDict\n\nclass LRUCache:\n    def __init__(self, capacity: int):\n        self.cap = capacity\n        self.cache = OrderedDict()\n    def get(self, key: int) -> int:\n        return -1\n    def put(self, key: int, value: int) -> None:\n        pass`,
      java: `import java.util.*;\n\nclass LRUCache {\n    public LRUCache(int capacity) {}\n    public int get(int key) { return -1; }\n    public void put(int key, int value) {}\n}`,
      cpp: `#include <unordered_map>\n#include <list>\nusing namespace std;\n\nclass LRUCache {\npublic:\n    LRUCache(int capacity) {}\n    int get(int key) { return -1; }\n    void put(int key, int value) {}\n};`,
    },
    publicTestCases: [
      {
        id: 'pub_1',
        input: '{"capacity":2,"ops":[{"op":"put","key":1,"value":1},{"op":"put","key":2,"value":2},{"op":"get","key":1},{"op":"put","key":3,"value":3},{"op":"get","key":2}]}',
        expectedOutput: '[null,null,1,null,-1]',
      },
    ],
    solution: `// Java Solution - O(1) Get and Put
import java.util.HashMap;
import java.util.Map;

class LRUCache {
    class Node {
        int key, value;
        Node prev, next;
        Node(int k, int v) { key = k; value = v; }
    }
    private final int capacity;
    private final Map<Integer, Node> map;
    private final Node head, tail;
    public LRUCache(int capacity) {
        this.capacity = capacity;
        this.map = new HashMap<>();
        head = new Node(0, 0);
        tail = new Node(0, 0);
        head.next = tail;
        tail.prev = head;
    }
    public int get(int key) {
        if (!map.containsKey(key)) return -1;
        Node node = map.get(key);
        remove(node);
        insertToHead(node);
        return node.value;
    }
    public void put(int key, int value) {
        if (map.containsKey(key)) remove(map.get(key));
        if (map.size() == capacity) {
            map.remove(tail.prev.key);
            remove(tail.prev);
        }
        Node newNode = new Node(key, value);
        insertToHead(newNode);
        map.put(key, newNode);
    }
    private void remove(Node node) {
        node.prev.next = node.next;
        node.next.prev = node.prev;
    }
    private void insertToHead(Node node) {
        node.next = head.next;
        node.next.prev = node;
        head.next = node;
        node.prev = head;
    }
}`,
    compilerUrl: 'https://www.jdoodle.com/online-java-compiler/',
  },
  {
    id: 'code_4',
    title: 'Thread-Safe Singleton Pattern',
    subject: 'Java',
    subjectId: 'oop',
    difficulty: 'medium',
    tags: ['OOP', 'Concurrency', 'Design Pattern'],
    supportedLanguages: ['javascript', 'python', 'java', 'cpp'],
    relatedTopicId: 'oop_oop-interview-study-material',
    description:
      'Implement a thread-safe Singleton design pattern using lazy initialization with Double-Checked Locking (or language-idiomatic thread-safe singleton guarantees) so repeated getInstance() invocations return the exact same object identity.',
    inputFormat: 'JSON payload: { "calls": number }',
    outputFormat: 'true if all calls return identical singleton instance',
    input: 'Concurrent calls to Singleton.getInstance()',
    output: 'true',
    example: 'Singleton s1 = Singleton.getInstance();\nSingleton s2 = Singleton.getInstance();\nassert(s1 == s2);',
    examples: [{ input: '{"calls":5}', output: 'true', explanation: 'Every invocation yields the single shared instance.' }],
    constraints: '• High concurrency scenario\n• Lazy initialization required\n• Minimal synchronization overhead after init',
    expectedApproach:
      'Use a private constructor, a volatile static instance reference (preventing instruction reordering), and synchronized lazy double-checking.',
    expectedComplexity: { time: 'O(1)', space: 'O(1)' },
    hints: [
      'Why is `volatile` critical in Java Double-Checked Locking? Without it, another thread could observe a partially constructed object.',
      'Ensure multiple sequential/concurrent `getInstance()` calls return identical references (`===`).',
    ],
    starterCode: {
      javascript: `class Singleton {\n  static #instance = null;\n  static getInstance() {\n    // Return singleton instance\n    return null;\n  }\n}\nfunction solve(input) {\n  const first = Singleton.getInstance();\n  for (let i = 1; i < input.calls; i++) if (Singleton.getInstance() !== first || !first) return false;\n  return Boolean(first);\n}`,
      python: `import threading\n\nclass Singleton:\n    _instance = None\n    _lock = threading.Lock()\n    @classmethod\n    def get_instance(cls):\n        return cls._instance\n\ndef solve(data):\n    first = Singleton.get_instance()\n    return bool(first) and all(Singleton.get_instance() is first for _ in range(data["calls"]))`,
      java: `public class Singleton {\n    private static volatile Singleton instance;\n    private Singleton() {}\n    public static Singleton getInstance() {\n        return instance;\n    }\n}`,
      cpp: `#include <mutex>\nclass Singleton {\npublic:\n    static Singleton& getInstance() {\n        static Singleton instance;\n        return instance;\n    }\nprivate:\n    Singleton() = default;\n};`,
    },
    publicTestCases: [{ id: 'pub_1', input: '{"calls":5}', expectedOutput: 'true' }],
    solution: `// Java Double-Checked Locking Singleton
public class Singleton {
    private static volatile Singleton instance;
    private Singleton() {
        if (instance != null) {
            throw new RuntimeException("Use getInstance() method to create");
        }
    }
    public static Singleton getInstance() {
        if (instance == null) {
            synchronized (Singleton.class) {
                if (instance == null) {
                    instance = new Singleton();
                }
            }
        }
        return instance;
    }
}`,
    compilerUrl: 'https://www.jdoodle.com/online-java-compiler/',
  },
  {
    id: 'code_5',
    title: 'Detect Cycle in a Directed Graph',
    subject: 'DSA',
    subjectId: 'dsa',
    difficulty: 'hard',
    tags: ['Graphs', 'Recursion', 'DFS'],
    supportedLanguages: ['javascript', 'python', 'java', 'cpp'],
    relatedTopicId: 'dsa_trees-and-graphs',
    description:
      'Given a directed graph represented as `n` vertices and edge pairs `edges = [[u, v], ...]`, return `true` if there is a cycle in the graph, otherwise return `false`.',
    inputFormat: 'JSON payload: { "V": number, "edges": number[][] }',
    outputFormat: 'Boolean: true or false',
    input: 'V = 4, edges = [[0, 1], [1, 2], [2, 3], [3, 1]]',
    output: 'true',
    example: 'Node 1 -> 2 -> 3 -> 1 forms a cycle. Output: true',
    examples: [
      { input: '{"V":4,"edges":[[0,1],[1,2],[2,3],[3,1]]}', output: 'true', explanation: '1->2->3->1 cycle exists.' },
      { input: '{"V":3,"edges":[[0,1],[1,2]]}', output: 'false', explanation: 'DAG without cycles.' },
    ],
    constraints: '• 1 <= V <= 10^5\n• 0 <= E <= 10^5',
    expectedApproach:
      "Use DFS with 3-state recursion stack tracking (unvisited=0, visiting=1, visited=2) or Kahn's BFS topological sort with in-degrees.",
    expectedComplexity: { time: 'O(V + E)', space: 'O(V + E)' },
    hints: [
      'A visited node encountered via a cross-edge in a DAG is NOT a cycle; it is a cycle only if it is currently on the active DFS call stack (`inStack`).',
      'Alternatively, track in-degrees and count how many vertices Kahn’s algorithm processes.',
    ],
    starterCode: {
      javascript: `function solve(input) {\n  const { V, edges } = input;\n  // Return true if directed cycle exists\n  return false;\n}`,
      python: `def solve(data):\n    V = data["V"]\n    edges = data["edges"]\n    return False`,
      java: `import java.util.*;\n\npublic class Solution {\n    public boolean hasCycle(int V, List<List<Integer>> adj) {\n        return false;\n    }\n}`,
      cpp: `#include <vector>\nusing namespace std;\n\nclass Solution {\npublic:\n    bool hasCycle(int V, vector<vector<int>>& adj) {\n        return false;\n    }\n};`,
    },
    publicTestCases: [
      { id: 'pub_1', input: '{"V":4,"edges":[[0,1],[1,2],[2,3],[3,1]]}', expectedOutput: 'true' },
      { id: 'pub_2', input: '{"V":3,"edges":[[0,1],[1,2]]}', expectedOutput: 'false' },
    ],
    solution: `// Java DFS Cycle Detection
import java.util.*;

public class GraphCycle {
    public boolean hasCycle(int V, List<List<Integer>> adj) {
        boolean[] visited = new boolean[V];
        boolean[] inStack = new boolean[V];
        for (int i = 0; i < V; i++) {
            if (!visited[i] && dfs(i, adj, visited, inStack)) return true;
        }
        return false;
    }
    private boolean dfs(int u, List<List<Integer>> adj, boolean[] visited, boolean[] inStack) {
        visited[u] = true;
        inStack[u] = true;
        for (int v : adj.get(u)) {
            if (!visited[v] && dfs(v, adj, visited, inStack)) return true;
            else if (inStack[v]) return true;
        }
        inStack[u] = false;
        return false;
    }
}`,
    compilerUrl: 'https://www.jdoodle.com/online-java-compiler/',
  },
  {
    id: 'code_6',
    title: 'Valid Parentheses',
    subject: 'DSA',
    subjectId: 'dsa',
    difficulty: 'easy',
    tags: ['Stacks', 'Strings'],
    supportedLanguages: ['javascript', 'python', 'java', 'cpp'],
    relatedTopicId: 'dsa_arrays-and-memory',
    description:
      'Given a string `s` containing just the characters `(`, `)`, `{`, `}`, `[` and `]`, determine if the input string is valid: every open bracket must be closed by the same type of bracket in the exact reverse order.',
    inputFormat: 'JSON payload: { "s": string }',
    outputFormat: 'Boolean: true or false',
    input: 's = "({[]})"',
    output: 'true',
    example: 'Input: s = "()[]{}" -> true\nInput: s = "(]" -> false',
    examples: [
      { input: '{"s":"({[]})"}', output: 'true', explanation: 'Balanced nesting.' },
      { input: '{"s":"([)]"}', output: 'false', explanation: 'Mismatched closing order.' },
    ],
    constraints: '• 1 <= s.length <= 10^4\n• s consists of parentheses only: ()[]{}',
    expectedApproach:
      'Push expected closing brackets onto a Stack when seeing an opening bracket. When encountering a closing bracket, pop and verify an exact match.',
    expectedComplexity: { time: 'O(n)', space: 'O(n)' },
    hints: [
      'Odd-length strings can immediately return `false`.',
      'After processing all characters, confirm the stack is completely empty.',
    ],
    starterCode: {
      javascript: `function solve(input) {\n  const { s } = input;\n  // Use a stack\n  return false;\n}`,
      python: `def solve(data):\n    s = data["s"]\n    return False`,
      java: `import java.util.*;\n\npublic class Solution {\n    public boolean isValid(String s) {\n        return false;\n    }\n}`,
      cpp: `#include <string>\n#include <stack>\nusing namespace std;\n\nclass Solution {\npublic:\n    bool isValid(string s) {\n        return false;\n    }\n};`,
    },
    publicTestCases: [
      { id: 'pub_1', input: '{"s":"()[]{}"}', expectedOutput: 'true' },
      { id: 'pub_2', input: '{"s":"([)]"}', expectedOutput: 'false' },
    ],
    solution: `function solve(input) {
  const stack = [];
  const pairs = { ')': '(', ']': '[', '}': '{' };
  for (const ch of input.s) {
    if (!pairs[ch]) stack.push(ch);
    else if (stack.pop() !== pairs[ch]) return false;
  }
  return stack.length === 0;
}`,
    compilerUrl: 'https://www.jdoodle.com/online-java-compiler/',
  },
  {
    id: 'code_7',
    title: 'Search in Rotated Sorted Array',
    subject: 'DSA',
    subjectId: 'dsa',
    difficulty: 'medium',
    tags: ['Searching', 'Arrays', 'Binary Search'],
    supportedLanguages: ['javascript', 'python', 'java', 'cpp'],
    relatedTopicId: 'dsa_sorting-and-searching',
    description:
      'Given a rotated ascending integer array `nums` with distinct values and an integer `target`, return the index of `target` if it is in `nums`, or `-1` if it is not. Your solution must run in O(log n) time.',
    inputFormat: 'JSON payload: { "nums": number[], "target": number }',
    outputFormat: 'Integer index or -1',
    input: 'nums = [4, 5, 6, 7, 0, 1, 2], target = 0',
    output: '4',
    example: 'Input: nums = [4,5,6,7,0,1,2], target = 0\nOutput: 4',
    examples: [
      { input: '{"nums":[4,5,6,7,0,1,2],"target":0}', output: '4', explanation: '0 is at index 4.' },
      { input: '{"nums":[4,5,6,7,0,1,2],"target":3}', output: '-1', explanation: '3 is absent.' },
    ],
    constraints: '• 1 <= nums.length <= 5000\n• All values in nums are unique\n• O(log n) runtime complexity',
    expectedApproach:
      'Modified Binary Search: At least one half `[low..mid]` or `[mid..high]` is guaranteed strictly sorted. Check which half is sorted and whether `target` lies inside its range to discard the other half.',
    expectedComplexity: { time: 'O(log n)', space: 'O(1)' },
    hints: [
      'Compare `nums[low] <= nums[mid]` to test whether the left half is sorted.',
      'Be careful with inclusive comparisons (`target >= nums[low] && target < nums[mid]`).',
    ],
    starterCode: {
      javascript: `function solve(input) {\n  const { nums, target } = input;\n  // Binary search in O(log n)\n  return -1;\n}`,
      python: `def solve(data):\n    nums = data["nums"]\n    target = data["target"]\n    return -1`,
      java: `public class Solution {\n    public int search(int[] nums, int target) {\n        return -1;\n    }\n}`,
      cpp: `#include <vector>\nusing namespace std;\n\nclass Solution {\npublic:\n    int search(vector<int>& nums, int target) {\n        return -1;\n    }\n};`,
    },
    publicTestCases: [
      { id: 'pub_1', input: '{"nums":[4,5,6,7,0,1,2],"target":0}', expectedOutput: '4' },
      { id: 'pub_2', input: '{"nums":[4,5,6,7,0,1,2],"target":3}', expectedOutput: '-1' },
    ],
    solution: `function solve({ nums, target }) {
  let lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (nums[mid] === target) return mid;
    if (nums[lo] <= nums[mid]) {
      if (target >= nums[lo] && target < nums[mid]) hi = mid - 1;
      else lo = mid + 1;
    } else {
      if (target > nums[mid] && target <= nums[hi]) lo = mid + 1;
      else hi = mid - 1;
    }
  }
  return -1;
}`,
    compilerUrl: 'https://www.jdoodle.com/online-java-compiler/',
  },
  {
    id: 'code_8',
    title: 'Merge Overlapping Intervals',
    subject: 'DSA',
    subjectId: 'dsa',
    difficulty: 'medium',
    tags: ['Sorting', 'Arrays', 'Intervals'],
    supportedLanguages: ['javascript', 'python', 'java', 'cpp'],
    relatedTopicId: 'dsa_sorting-and-searching',
    description:
      'Given an array of intervals where `intervals[i] = [start_i, end_i]`, merge all overlapping intervals and return an array of the non-overlapping intervals that cover all intervals in the input.',
    inputFormat: 'JSON payload: { "intervals": number[][] }',
    outputFormat: 'Sorted array of merged intervals',
    input: 'intervals = [[1,3],[2,6],[8,10],[15,18]]',
    output: '[[1,6],[8,10],[15,18]]',
    example: 'Input: [[1,3],[2,6],[8,10],[15,18]]\nOutput: [[1,6],[8,10],[15,18]]',
    examples: [
      { input: '{"intervals":[[1,3],[2,6],[8,10],[15,18]]}', output: '[[1,6],[8,10],[15,18]]', explanation: '[1,3] and [2,6] overlap into [1,6].' },
      { input: '{"intervals":[[1,4],[4,5]]}', output: '[[1,5]]', explanation: 'Touching endpoints merge.' },
    ],
    constraints: '• 1 <= intervals.length <= 10^4\n• intervals[i].length == 2',
    expectedApproach:
      'Sort intervals by start time ascending. Maintain a `merged` result list and merge the current interval into `merged[last]` whenever `curr[0] <= last[1]` by taking `max(last[1], curr[1])`.',
    expectedComplexity: { time: 'O(n log n)', space: 'O(n)' },
    hints: [
      'Sorting by start time ensures any overlapping intervals appear adjacent in a single linear pass.',
      'Do not mutate nested arrays unexpectedly if one interval is completely contained inside the previous one (`[1,10]` and `[2,5]`).',
    ],
    starterCode: {
      javascript: `function solve(input) {\n  const intervals = input.intervals.map((iv) => [...iv]);\n  // Sort and merge intervals\n  return [];\n}`,
      python: `def solve(data):\n    intervals = data["intervals"]\n    return []`,
      java: `import java.util.*;\n\npublic class Solution {\n    public int[][] merge(int[][] intervals) {\n        return new int[][]{};\n    }\n}`,
      cpp: `#include <vector>\n#include <algorithm>\nusing namespace std;\n\nclass Solution {\npublic:\n    vector<vector<int>> merge(vector<vector<int>>& intervals) {\n        return {};\n    }\n};`,
    },
    publicTestCases: [
      { id: 'pub_1', input: '{"intervals":[[1,3],[2,6],[8,10],[15,18]]}', expectedOutput: '[[1,6],[8,10],[15,18]]' },
      { id: 'pub_2', input: '{"intervals":[[1,4],[4,5]]}', expectedOutput: '[[1,5]]' },
    ],
    solution: `function solve({ intervals }) {
  const sorted = intervals.map((x) => [x[0], x[1]]).sort((a, b) => a[0] - b[0]);
  const res = [sorted[0]];
  for (let i = 1; i < sorted.length; i++) {
    const prev = res[res.length - 1];
    if (sorted[i][0] <= prev[1]) prev[1] = Math.max(prev[1], sorted[i][1]);
    else res.push(sorted[i]);
  }
  return res;
}`,
    compilerUrl: 'https://www.jdoodle.com/online-java-compiler/',
  },
  {
    id: 'code_9',
    title: 'Binary Tree Level Order Traversal',
    subject: 'DSA',
    subjectId: 'dsa',
    difficulty: 'medium',
    tags: ['Trees', 'Queues', 'BFS'],
    supportedLanguages: ['javascript', 'python', 'java', 'cpp'],
    relatedTopicId: 'dsa_trees-and-graphs',
    description:
      'Given a binary tree represented in level-order array form (using `null` for absent children), return the level order traversal of its nodes values (from left to right, level by level).',
    inputFormat: 'JSON payload: { "tree": Array<number|null> }',
    outputFormat: 'Nested array of levels: number[][]',
    input: 'tree = [3,9,20,null,null,15,7]',
    output: '[[3],[9,20],[15,7]]',
    example: 'Input: [3,9,20,null,null,15,7]\nOutput: [[3],[9,20],[15,7]]',
    examples: [
      { input: '{"tree":[3,9,20,null,null,15,7]}', output: '[[3],[9,20],[15,7]]', explanation: 'Level 0=[3], Level 1=[9,20], Level 2=[15,7].' },
      { input: '{"tree":[1]}', output: '[[1]]', explanation: 'Single root node.' },
    ],
    constraints: '• Number of nodes is in range [0, 2000].\n• -1000 <= Node.val <= 1000',
    expectedApproach:
      'Use a FIFO Queue (BFS). At each level iteration, record `levelSize = queue.length` and dequeue exactly `levelSize` nodes while enqueueing non-null left and right children.',
    expectedComplexity: { time: 'O(n)', space: 'O(n)' },
    hints: [
      'Capture the queue length BEFORE iterating over children so nodes from depth `d+1` do not mix into depth `d`.',
      'Return `[]` when the input tree is empty.',
    ],
    starterCode: {
      javascript: `function solve(input) {\n  const { tree } = input;\n  // Perform BFS level-order traversal\n  return [];\n}`,
      python: `from collections import deque\n\ndef solve(data):\n    tree = data["tree"]\n    return []`,
      java: `import java.util.*;\n\npublic class Solution {\n    public List<List<Integer>> levelOrder(Integer[] tree) {\n        return new ArrayList<>();\n    }\n}`,
      cpp: `#include <vector>\n#include <queue>\nusing namespace std;\n\nclass Solution {\npublic:\n    vector<vector<int>> levelOrder(vector<int>& tree) {\n        return {};\n    }\n};`,
    },
    publicTestCases: [
      { id: 'pub_1', input: '{"tree":[3,9,20,null,null,15,7]}', expectedOutput: '[[3],[9,20],[15,7]]' },
      { id: 'pub_2', input: '{"tree":[]}', expectedOutput: '[]' },
    ],
    solution: `function solve({ tree }) {
  if (!tree || tree.length === 0 || tree[0] === null) return [];
  const res = [];
  const queue = [0];
  while (queue.length > 0) {
    const size = queue.length;
    const level = [];
    for (let i = 0; i < size; i++) {
      const idx = queue.shift();
      level.push(tree[idx]);
      const l = 2 * idx + 1;
      const r = 2 * idx + 2;
      if (l < tree.length && tree[l] !== null) queue.push(l);
      if (r < tree.length && tree[r] !== null) queue.push(r);
    }
    res.push(level);
  }
  return res;
}`,
    compilerUrl: 'https://www.jdoodle.com/online-java-compiler/',
  },
  {
    id: 'code_10',
    title: 'Coin Change (Minimum Coins)',
    subject: 'DSA',
    subjectId: 'dsa',
    difficulty: 'medium',
    tags: ['Dynamic Programming', 'Recursion', 'Arrays'],
    supportedLanguages: ['javascript', 'python', 'java', 'cpp'],
    relatedTopicId: 'dsa_dynamic-programming',
    description:
      'You are given an integer array `coins` representing coins of different denominations and an integer `amount`. Return the fewest number of coins needed to make up that amount, or `-1` if that amount cannot be made.',
    inputFormat: 'JSON payload: { "coins": number[], "amount": number }',
    outputFormat: 'Integer minimum coins or -1',
    input: 'coins = [1, 2, 5], amount = 11',
    output: '3',
    example: 'Input: coins = [1,2,5], amount = 11\nOutput: 3 (11 = 5 + 5 + 1)',
    examples: [
      { input: '{"coins":[1,2,5],"amount":11}', output: '3', explanation: '5 + 5 + 1 = 11.' },
      { input: '{"coins":[2],"amount":3}', output: '-1', explanation: 'Cannot form 3 using only 2s.' },
    ],
    constraints: '• 1 <= coins.length <= 12\n• 1 <= coins[i] <= 2^31 - 1\n• 0 <= amount <= 10^4',
    expectedApproach:
      'Bottom-up 1D Dynamic Programming: Initialize `dp[0..amount]` with `amount + 1` (and `dp[0] = 0`). For every sum `x` from `1` to `amount`, update `dp[x] = min(dp[x], 1 + dp[x - coin])` for all `coin <= x`.',
    expectedComplexity: { time: 'O(amount * len(coins))', space: 'O(amount)' },
    hints: [
      'A greedy largest-coin-first strategy fails for cases like `coins = [1, 3, 4], amount = 6`.',
      'Use `amount + 1` as sentinel infinity to avoid integer overflow when adding `1`.',
    ],
    starterCode: {
      javascript: `function solve(input) {\n  const { coins, amount } = input;\n  // Bottom-up DP\n  return -1;\n}`,
      python: `def solve(data):\n    coins = data["coins"]\n    amount = data["amount"]\n    return -1`,
      java: `import java.util.*;\n\npublic class Solution {\n    public int coinChange(int[] coins, int amount) {\n        return -1;\n    }\n}`,
      cpp: `#include <vector>\n#include <algorithm>\nusing namespace std;\n\nclass Solution {\npublic:\n    int coinChange(vector<int>& coins, int amount) {\n        return -1;\n    }\n};`,
    },
    publicTestCases: [
      { id: 'pub_1', input: '{"coins":[1,2,5],"amount":11}', expectedOutput: '3' },
      { id: 'pub_2', input: '{"coins":[2],"amount":3}', expectedOutput: '-1' },
    ],
    solution: `function solve({ coins, amount }) {
  const dp = new Array(amount + 1).fill(amount + 1);
  dp[0] = 0;
  for (let a = 1; a <= amount; a++) {
    for (const c of coins) {
      if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);
    }
  }
  return dp[amount] > amount ? -1 : dp[amount];
}`,
    compilerUrl: 'https://www.jdoodle.com/online-java-compiler/',
  },
  {
    id: 'code_11',
    title: 'Group Anagrams',
    subject: 'DSA',
    subjectId: 'dsa',
    difficulty: 'medium',
    tags: ['Strings', 'Hash Maps', 'Sorting'],
    supportedLanguages: ['javascript', 'python', 'java', 'cpp'],
    relatedTopicId: 'dsa_hash-tables',
    description:
      'Given an array of strings `strs`, group the anagrams together. Return canonical sorted groups (each group sorted alphabetically, and groups ordered by first word) so results verify deterministically.',
    inputFormat: 'JSON payload: { "strs": string[] }',
    outputFormat: 'Grouped array of string arrays: string[][]',
    input: 'strs = ["eat","tea","tan","ate","nat","bat"]',
    output: '[["ate","eat","tea"],["bat"],["nat","tan"]]',
    example: 'Input: ["eat","tea","tan","ate","nat","bat"]\nOutput: [["ate","eat","tea"],["bat"],["nat","tan"]]',
    examples: [
      { input: '{"strs":["eat","tea","tan","ate","nat","bat"]}', output: '[["ate","eat","tea"],["bat"],["nat","tan"]]', explanation: 'Same character frequency signatures map to identical keys.' },
    ],
    constraints: '• 1 <= strs.length <= 10^4\n• 0 <= strs[i].length <= 100\n• lowercase English letters',
    expectedApproach:
      'Map each string to a canonical key (sorted characters or 26-letter frequency signature) inside a Hash Map `key -> string[]`. Sort each bucket & group list for deterministic comparison.',
    expectedComplexity: { time: 'O(n * k log k)', space: 'O(n * k)' },
    hints: [
      'Two strings are anagrams if and only if their sorted forms (or 26-char count tuple) are equal.',
    ],
    starterCode: {
      javascript: `function solve(input) {\n  const { strs } = input;\n  // Group anagrams via Map\n  return [];\n}`,
      python: `def solve(data):\n    strs = data["strs"]\n    return []`,
      java: `import java.util.*;\n\npublic class Solution {\n    public List<List<String>> groupAnagrams(String[] strs) {\n        return new ArrayList<>();\n    }\n}`,
      cpp: `#include <vector>\n#include <string>\nusing namespace std;\n\nclass Solution {\npublic:\n    vector<vector<string>> groupAnagrams(vector<string>& strs) {\n        return {};\n    }\n};`,
    },
    publicTestCases: [
      { id: 'pub_1', input: '{"strs":["eat","tea","tan","ate","nat","bat"]}', expectedOutput: '[["ate","eat","tea"],["bat"],["nat","tan"]]' },
    ],
    solution: `function solve({ strs }) {
  const map = new Map();
  for (const w of strs) {
    const k = w.split('').sort().join('');
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(w);
  }
  return Array.from(map.values())
    .map((g) => g.sort())
    .sort((a, b) => a[0].localeCompare(b[0]));
}`,
    compilerUrl: 'https://www.jdoodle.com/online-java-compiler/',
  },
  {
    id: 'code_12',
    title: 'Top K Frequent Elements',
    subject: 'DSA',
    subjectId: 'dsa',
    difficulty: 'medium',
    tags: ['Hash Maps', 'Sorting', 'Arrays'],
    supportedLanguages: ['javascript', 'python', 'java', 'cpp'],
    relatedTopicId: 'dsa_hash-tables',
    description:
      'Given an integer array `nums` and an integer `k`, return the `k` most frequent elements sorted in ascending numerical order.',
    inputFormat: 'JSON payload: { "nums": number[], "k": number }',
    outputFormat: 'Array of k integers sorted ascending',
    input: 'nums = [1,1,1,2,2,3], k = 2',
    output: '[1, 2]',
    example: 'Input: nums = [1,1,1,2,2,3], k = 2\nOutput: [1,2]',
    examples: [
      { input: '{"nums":[1,1,1,2,2,3],"k":2}', output: '[1,2]', explanation: '1 appears 3 times, 2 appears 2 times.' },
    ],
    constraints: '• 1 <= nums.length <= 10^5\n• 1 <= k <= number of unique elements',
    expectedApproach:
      'Count element frequencies with a Hash Map, then use Bucket Sort indexed by frequency (O(n) time) or a Min-Heap of size k (O(n log k) time). Sort the final k elements ascending.',
    expectedComplexity: { time: 'O(n)', space: 'O(n)' },
    hints: [
      'No element can appear more than `nums.length` times, making Bucket Sort feasible in linear O(n) time.',
    ],
    starterCode: {
      javascript: `function solve(input) {\n  const { nums, k } = input;\n  // Frequency count + bucket sort or sort\n  return [];\n}`,
      python: `def solve(data):\n    nums = data["nums"]\n    k = data["k"]\n    return []`,
      java: `import java.util.*;\n\npublic class Solution {\n    public int[] topKFrequent(int[] nums, int k) {\n        return new int[]{};\n    }\n}`,
      cpp: `#include <vector>\nusing namespace std;\n\nclass Solution {\npublic:\n    vector<int> topKFrequent(vector<int>& nums, int k) {\n        return {};\n    }\n};`,
    },
    publicTestCases: [
      { id: 'pub_1', input: '{"nums":[1,1,1,2,2,3],"k":2}', expectedOutput: '[1,2]' },
    ],
    solution: `function solve({ nums, k }) {
  const freq = new Map();
  for (const n of nums) freq.set(n, (freq.get(n) || 0) + 1);
  return Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
    .slice(0, k)
    .map(([val]) => val)
    .sort((a, b) => a - b);
}`,
    compilerUrl: 'https://www.jdoodle.com/online-java-compiler/',
  },
];
