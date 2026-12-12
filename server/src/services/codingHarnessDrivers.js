/**
 * Multi-Language Sandbox Test Drivers (JS, Python, Java, C++)
 * - Uses per-run cryptographic nonces (__HARNESS_<nonce>__) so user stdout cannot spoof results.
 * - Executes all test cases (public + hidden) in isolated containers and emits structured JSON outputs.
 */

function escapeJavaStr(str) {
  return String(str)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n');
}

function escapeCppStr(str) {
  return String(str)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n');
}

function buildJavaTestRunnerBody(problemId, tests, nonce) {
  const casesCode = tests
    .map((t, idx) => {
      const p = JSON.parse(t.input);
      let invokeExpr = '';
      if (problemId === 'code_1') {
        invokeExpr = `int[] r = sol.twoSum(new int[]{${(p.nums || []).join(',')}}, ${p.target}); out = arr1(r);`;
      } else if (problemId === 'code_2') {
        invokeExpr = `ListNode h = toList(new int[]{${(p.head || []).join(',')}}); ListNode r = sol.reverseList(h); out = fromList(r);`;
      } else if (problemId === 'code_3') {
        const ops = (p.ops || [])
          .map((o) =>
            o.op === 'put'
              ? `c.put(${o.key},${o.value}); sb.append("null");`
              : `sb.append(c.get(${o.key}));`
          )
          .join('sb.append(",");');
        invokeExpr = `LRUCache c = new LRUCache(${p.capacity}); StringBuilder sb = new StringBuilder("["); ${ops} sb.append("]"); out = sb.toString();`;
      } else if (problemId === 'code_4') {
        invokeExpr = `Singleton f = Singleton.getInstance(); boolean same = f != null; for(int k=1;k<${p.calls || 1};k++){ if(Singleton.getInstance() != f) same = false; } out = String.valueOf(same);`;
      } else if (problemId === 'code_5') {
        const edgeInits = (p.edges || []).map((e) => `adj.get(${e[0]}).add(${e[1]});`).join(' ');
        invokeExpr = `List<List<Integer>> adj = new ArrayList<>(); for(int v=0;v<${p.V};v++) adj.add(new ArrayList<>()); ${edgeInits} out = String.valueOf(sol.hasCycle(${p.V}, adj));`;
      } else if (problemId === 'code_6') {
        invokeExpr = `out = String.valueOf(sol.isValid("${escapeJavaStr(p.s || '')}"));`;
      } else if (problemId === 'code_7') {
        invokeExpr = `out = String.valueOf(sol.search(new int[]{${(p.nums || []).join(',')}}, ${p.target}));`;
      } else if (problemId === 'code_8') {
        const pairs = (p.intervals || []).map((iv) => `{${iv[0]},${iv[1]}}`).join(',');
        invokeExpr = `int[][] ivs = new int[][]{${pairs}}; out = arr2(sol.merge(ivs));`;
      } else if (problemId === 'code_9') {
        const vals = (p.tree || []).map((v) => (v === null ? 'null' : String(v))).join(',');
        invokeExpr = `Integer[] tr = new Integer[]{${vals}}; out = list2(sol.levelOrder(tr));`;
      } else if (problemId === 'code_10') {
        invokeExpr = `out = String.valueOf(sol.coinChange(new int[]{${(p.coins || []).join(',')}}, ${p.amount}));`;
      } else if (problemId === 'code_11') {
        const words = (p.strs || []).map((s) => `"${escapeJavaStr(s)}"`).join(',');
        invokeExpr = `List<List<String>> g = sol.groupAnagrams(new String[]{${words}}); out = strList2Canonical(g);`;
      } else if (problemId === 'code_12') {
        invokeExpr = `int[] r = sol.topKFrequent(new int[]{${(p.nums || []).join(',')}}, ${p.k}); Arrays.sort(r); out = arr1(r);`;
      }
      return `
      try {
        long t0 = System.nanoTime();
        Solution sol = new Solution();
        String out = "null";
        ${invokeExpr}
        long ms = (System.nanoTime() - t0) / 1000000L;
        if (${idx} > 0) json.append(",");
        json.append("{\\"id\\":\\"${escapeJavaStr(t.id)}\\",\\"ok\\":true,\\"actualOutput\\":\\"").append(esc(out)).append("\\",\\"runtimeMs\\":").append(ms).append("}");
      } catch (Throwable ex) {
        if (${idx} > 0) json.append(",");
        json.append("{\\"id\\":\\"${escapeJavaStr(t.id)}\\",\\"ok\\":false,\\"error\\":\\"").append(esc(String.valueOf(ex.getMessage()))).append("\\",\\"runtimeMs\\":0}");
      }`;
    })
    .join('\n');

  return `
  static String esc(String s) { return s == null ? "" : s.replace("\\\\","\\\\\\\\").replace("\\"","\\\\\\""); }
  static String arr1(int[] a) { StringBuilder sb = new StringBuilder("["); for(int i=0;i<a.length;i++){ if(i>0)sb.append(","); sb.append(a[i]); } return sb.append("]").toString(); }
  static String arr2(int[][] a) { StringBuilder sb = new StringBuilder("["); for(int i=0;i<a.length;i++){ if(i>0)sb.append(","); sb.append(arr1(a[i])); } return sb.append("]").toString(); }
  static String list2(List<List<Integer>> l) { StringBuilder sb = new StringBuilder("["); for(int i=0;i<l.size();i++){ if(i>0)sb.append(","); sb.append("["); List<Integer> row = l.get(i); for(int j=0;j<row.size();j++){ if(j>0)sb.append(","); sb.append(row.get(j)); } sb.append("]"); } return sb.append("]").toString(); }
  static String strList2Canonical(List<List<String>> l) { for(List<String> g : l) Collections.sort(g); l.sort((a,b) -> (a.isEmpty()?"":a.get(0)).compareTo(b.isEmpty()?"":b.get(0))); StringBuilder sb = new StringBuilder("["); for(int i=0;i<l.size();i++){ if(i>0)sb.append(","); sb.append("["); List<String> r = l.get(i); for(int j=0;j<r.size();j++){ if(j>0)sb.append(","); sb.append("\\"").append(esc(r.get(j))).append("\\""); } sb.append("]"); } return sb.append("]").toString(); }
  static ListNode toList(int[] a) { ListNode d = new ListNode(0), c = d; for(int v:a){ c.next = new ListNode(v); c = c.next; } return d.next; }
  static String fromList(ListNode h) { List<Integer> v = new ArrayList<>(); while(h!=null){ v.add(h.val); h=h.next; } int[] a = new int[v.size()]; for(int i=0;i<v.size();i++) a[i]=v.get(i); return arr1(a); }
  static class ListNodeStubCheck {}
  public static void main(String[] args) {
    StringBuilder json = new StringBuilder("[");
    ${casesCode}
    json.append("]");
    System.out.println("__HARNESS_${nonce}__" + json.toString());
  }`;
}

function buildCppTestRunnerBody(problemId, tests, nonce) {
  const casesCode = tests
    .map((t, idx) => {
      const p = JSON.parse(t.input);
      let invoke = '';
      if (problemId === 'code_1') {
        invoke = `vector<int> v={${(p.nums || []).join(',')}}; auto r=sol.twoSum(v, ${p.target}); out=vec1(r);`;
      } else if (problemId === 'code_2') {
        invoke = `ListNode* h=toList({${(p.head || []).join(',')}}); out=fromList(sol.reverseList(h));`;
      } else if (problemId === 'code_3') {
        const ops = (p.ops || [])
          .map((o) =>
            o.op === 'put'
              ? `c.put(${o.key},${o.value}); r += "null";`
              : `r += to_string(c.get(${o.key}));`
          )
          .join(' r += ","; ');
        invoke = `LRUCache c(${p.capacity}); string r="["; ${ops} r += "]"; out=r;`;
      } else if (problemId === 'code_4') {
        invoke = `auto* f=&Singleton::getInstance(); bool same=true; for(int k=1;k<${p.calls || 1};k++){ if(&Singleton::getInstance()!=f) same=false; } out=same?"true":"false";`;
      } else if (problemId === 'code_5') {
        const edgeAdds = (p.edges || []).map((e) => `adj[${e[0]}].push_back(${e[1]});`).join(' ');
        invoke = `vector<vector<int>> adj(${p.V}); ${edgeAdds} out=sol.hasCycle(${p.V}, adj)?"true":"false";`;
      } else if (problemId === 'code_6') {
        invoke = `out=sol.isValid("${escapeCppStr(p.s || '')}")?"true":"false";`;
      } else if (problemId === 'code_7') {
        invoke = `vector<int> v={${(p.nums || []).join(',')}}; out=to_string(sol.search(v, ${p.target}));`;
      } else if (problemId === 'code_8') {
        const pairs = (p.intervals || []).map((iv) => `{${iv[0]},${iv[1]}}`).join(',');
        invoke = `vector<vector<int>> ivs={${pairs}}; out=vec2(sol.merge(ivs));`;
      } else if (problemId === 'code_9') {
        const vals = (p.tree || []).map((v) => (v === null ? '-100001' : String(v))).join(',');
        invoke = `vector<int> tr={${vals}}; out=vec2(sol.levelOrder(tr));`;
      } else if (problemId === 'code_10') {
        invoke = `vector<int> cs={${(p.coins || []).join(',')}}; out=to_string(sol.coinChange(cs, ${p.amount}));`;
      } else if (problemId === 'code_11') {
        const words = (p.strs || []).map((s) => `"${escapeCppStr(s)}"`).join(',');
        invoke = `vector<string> ws={${words}}; out=svec2Canonical(sol.groupAnagrams(ws));`;
      } else if (problemId === 'code_12') {
        invoke = `vector<int> v={${(p.nums || []).join(',')}}; auto r=sol.topKFrequent(v, ${p.k}); sort(r.begin(), r.end()); out=vec1(r);`;
      }

      return `
      try {
        auto t0 = chrono::steady_clock::now();
        Solution sol;
        string out = "null";
        ${invoke}
        auto ms = chrono::duration_cast<chrono::milliseconds>(chrono::steady_clock::now() - t0).count();
        if (${idx} > 0) json += ",";
        json += string("{\\"id\\":\\"${escapeCppStr(t.id)}\\",\\"ok\\":true,\\"actualOutput\\":\\"") + esc(out) + "\\",\\"runtimeMs\\":" + to_string(ms) + "}";
      } catch (const exception& ex) {
        if (${idx} > 0) json += ",";
        json += string("{\\"id\\":\\"${escapeCppStr(t.id)}\\",\\"ok\\":false,\\"error\\":\\"") + esc(ex.what()) + "\\",\\"runtimeMs\\":0}";
      } catch (...) {
        if (${idx} > 0) json += ",";
        json += "{\\"id\\":\\"${escapeCppStr(t.id)}\\",\\"ok\\":false,\\"error\\":\\"Runtime exception\\",\\"runtimeMs\\":0}";
      }`;
    })
    .join('\n');

  return `
string esc(const string& s){ string o; for(char c:s){ if(c=='\\\\'||c=='"') o.push_back('\\\\'); o.push_back(c);} return o; }
string vec1(const vector<int>& v){ string s="["; for(size_t i=0;i<v.size();i++){ if(i) s+=","; s+=to_string(v[i]); } return s+"]"; }
string vec2(const vector<vector<int>>& v){ string s="["; for(size_t i=0;i<v.size();i++){ if(i) s+=","; s+=vec1(v[i]); } return s+"]"; }
string svec2Canonical(vector<vector<string>> v){ for(auto& g:v) sort(g.begin(),g.end()); sort(v.begin(),v.end(),[](const auto&a,const auto&b){return (a.empty()?"":a[0])<(b.empty()?"":b[0]);}); string s="["; for(size_t i=0;i<v.size();i++){ if(i)s+=","; s+="["; for(size_t j=0;j<v[i].size();j++){ if(j)s+=","; s+="\\""+esc(v[i][j])+"\\""; } s+="]"; } return s+"]"; }
int main() {
  string json = "[";
  ${casesCode}
  json += "]";
  cout << "__HARNESS_${nonce}__" << json << endl;
  return 0;
}`;
}

export function buildMultiLanguageHarness({ problemId, language, sourceCode, tests, nonce }) {
  const serializedTests = JSON.stringify(tests.map((t) => ({ id: t.id, input: t.input })));
  const marker = `__HARNESS_${nonce}__`;

  if (language === 'javascript') {
    const filename = 'solution.mjs';
    const content = `${sourceCode}\n\nconst __TESTS__ = ${serializedTests};\nconst __RESULTS__ = [];\nfor (const t of __TESTS__) {\n  const t0 = performance.now();\n  try {\n    const parsed = JSON.parse(t.input);\n    let out;\n    if (typeof solve === 'function') out = solve(parsed);\n    else if (typeof Solution === 'function') out = new Solution().solve?.(parsed);\n    __RESULTS__.push({ id: t.id, ok: true, actualOutput: JSON.stringify(out), runtimeMs: Math.round(performance.now() - t0) });\n  } catch (e) {\n    __RESULTS__.push({ id: t.id, ok: false, error: String(e?.message || e), runtimeMs: Math.round(performance.now() - t0) });\n  }\n}\nconsole.log('${marker}' + JSON.stringify(__RESULTS__));\n`;
    return { filename, content, cmd: ['node', filename], marker };
  }

  if (language === 'python') {
    const filename = 'solution.py';
    const content = `import json, time\n${sourceCode}\n\n__tests__ = json.loads(${JSON.stringify(serializedTests)})\n__results__ = []\nfor t in __tests__:\n    t0 = time.perf_counter()\n    try:\n        data = json.loads(t["input"])\n        if "solve" in globals():\n            out = solve(data)\n        else:\n            out = None\n        __results__.append({"id": t["id"], "ok": True, "actualOutput": json.dumps(out, separators=(",", ":")), "runtimeMs": int((time.perf_counter() - t0) * 1000)})\n    except Exception as exc:\n        __results__.append({"id": t["id"], "ok": False, "error": str(exc), "runtimeMs": int((time.perf_counter() - t0) * 1000)})\nprint("${marker}" + json.dumps(__results__))\n`;
    return { filename, content, cmd: ['python3', filename], marker };
  }

  if (language === 'java') {
    const filename = 'Main.java';
    const sanitized = String(sourceCode || '').replace(/public\s+(class|interface|enum)\s+/g, '$1 ');
    const needsDummySolution = !/class\s+Solution\b/.test(sanitized);
    const needsDummyListNode = problemId !== 'code_2' && !/class\s+ListNode\b/.test(sanitized);
    const needsDummyLru = problemId !== 'code_3' && !/class\s+LRUCache\b/.test(sanitized);
    const needsDummySingleton = problemId !== 'code_4' && !/class\s+Singleton\b/.test(sanitized);
    const runnerBody = buildJavaTestRunnerBody(problemId, tests, nonce);

    const content = `import java.util.*;\nimport java.lang.*;\n${sanitized}\n${needsDummySolution ? 'class Solution {}\n' : ''}${needsDummyListNode ? 'class ListNode { int val; ListNode next; ListNode(int v){val=v;} }\n' : ''}${needsDummyLru ? 'class LRUCache { LRUCache(int c){} int get(int k){return -1;} void put(int k,int v){} }\n' : ''}${needsDummySingleton ? 'class Singleton { static Singleton getInstance(){return null;} }\n' : ''}public class Main {\n${runnerBody}\n}\n`;
    return {
      filename,
      content,
      cmd: ['sh', '-c', 'javac -d /tmp Main.java && java -cp /tmp Main'],
      marker,
    };
  }

  if (language === 'cpp') {
    const filename = 'solution.cpp';
    const needsDummySolution = !/class\s+Solution\b|struct\s+Solution\b/.test(String(sourceCode || ''));
    const needsDummyListNode = problemId !== 'code_2' && !/struct\s+ListNode\b|class\s+ListNode\b/.test(String(sourceCode || ''));
    const needsDummyLru = problemId !== 'code_3' && !/class\s+LRUCache\b|struct\s+LRUCache\b/.test(String(sourceCode || ''));
    const needsDummySingleton = problemId !== 'code_4' && !/class\s+Singleton\b|struct\s+Singleton\b/.test(String(sourceCode || ''));

    const helpers = `
#include <iostream>
#include <vector>
#include <string>
#include <unordered_map>
#include <stack>
#include <queue>
#include <list>
#include <algorithm>
#include <chrono>
#include <stdexcept>
using namespace std;
${needsDummyListNode ? 'struct ListNode { int val; ListNode* next; ListNode(int v):val(v),next(nullptr){} };\n' : ''}`;
    const listHelpers = `
ListNode* toList(const vector<int>& a){ ListNode d(0); ListNode* c=&d; for(int v:a){ c->next=new ListNode(v); c=c->next; } return d.next; }
string fromList(ListNode* h){ string s="["; bool f=true; while(h){ if(!f)s+=","; f=false; s+=to_string(h->val); h=h->next; } return s+"]"; }`;
    const stubs = `${needsDummySolution ? 'class Solution {};\n' : ''}${needsDummyLru ? 'class LRUCache { public: LRUCache(int){} int get(int){return -1;} void put(int,int){} };\n' : ''}${needsDummySingleton ? 'class Singleton { public: static Singleton& getInstance(){ static Singleton s; return s; } };\n' : ''}`;
    const mainBody = buildCppTestRunnerBody(problemId, tests, nonce);

    const content = `${helpers}\n${sourceCode}\n${stubs}\n${listHelpers}\n${mainBody}\n`;
    return {
      filename,
      content,
      cmd: ['sh', '-c', 'g++ -O2 -std=c++20 solution.cpp -o /tmp/a.out && /tmp/a.out'],
      marker,
    };
  }

  throw new Error(`Unsupported language: ${language}`);
}
