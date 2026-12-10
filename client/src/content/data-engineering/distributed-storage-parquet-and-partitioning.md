---
title: Distributed Storage Internals, Parquet, Partitioning, and Compaction
subject: Data Engineering
category: Data & Analytics
difficulty: hard
importance: high
estimatedMinutes: 15
tags:
  - data-engineering
  - parquet
  - partitioning
  - columnar-storage
  - compaction
---

# Distributed Storage Internals, Parquet, Partitioning, and Compaction

## Learning Objectives
- Contrast row-oriented formats (CSV, Avro) with columnar formats (Apache Parquet, ORC).
- Explain how Parquet achieves massive compression and scan speed via Row Groups, Column Chunks, Dictionary/RLE Encoding, and Predicate Pushdown.
- Design effective Partitioning, Bucketing, and Z-Ordering layouts on S3/ADLS object storage.
- Diagnose and solve the **Small Files Problem** in streaming and batch Lakehouses.

---

## 1. Row-Oriented vs. Columnar Storage

- **Row Formats (CSV, JSON, Apache Avro):** Store all columns of row 1 contiguously, followed by row 2, etc.
  - *Best for:* OLTP inserts, Kafka event serialization (Avro with Schema Registry), reading entire records at once.
  - *Weakness:* Running `SELECT AVG(price) FROM orders` across 100 columns still has to read all 100 columns from disk.
- **Columnar Formats (Apache Parquet, Apache ORC):** Store values of column A contiguously, then column B, inside bounded row batches.
  - *Best for:* Analytical OLAP queries (`SELECT SUM(amount) WHERE country = 'IN'`), Spark/Snowflake/BigQuery/DuckDB scans.

---

## 2. Inside an Apache Parquet File

```
┌──────────────────────────────────────────────────────────┐
│ Magic Bytes: PAR1                                        │
├──────────────────────────────────────────────────────────┤
│ Row Group 1 (e.g., 128 MB uncompressed rows)             │
│   ├── Column Chunk: user_id    [Pages + Min/Max Stats]   │
│   ├── Column Chunk: country    [Dictionary + RLE Pages]  │
│   └── Column Chunk: amount     [Bit-packed Pages]        │
├──────────────────────────────────────────────────────────┤
│ Row Group 2 ...                                          │
├──────────────────────────────────────────────────────────┤
│ File Footer: Schema, Row Group Offsets, Column Min/Max   │
│ Magic Bytes: PAR1                                        │
└──────────────────────────────────────────────────────────┘
```

### Why Parquet Is Fast & Compact
1. **Column Projection (Pruning):** Queries read only the byte ranges for requested columns using footer offsets.
2. **Predicate Pushdown (Data Skipping):** Before reading a Row Group, Spark/Trino checks the footer's `min`/`max` statistics (and optional Bloom filters). If querying `amount > 1000` and a Row Group's `max(amount) = 450`, the engine skips the entire Row Group!
3. **Type-Aware Compression & Encoding:** Values in one column share the same type and often repeat (e.g., `country`), enabling **Dictionary Encoding**, **Run-Length Encoding (RLE)**, and **Delta Encoding** on top of Snappy or Zstandard compression.

---

## 3. Partitioning vs. Bucketing vs. Z-Ordering

| Technique | Physical Layout | Pros | Pitfalls if Misused |
|---|---|---|---|
| **Hive Partitioning (`date=2026-12-10/`)** | Separate directories per key value | Instantly prunes entire folders on S3 | Partitioning on high-cardinality keys (`user_id`) creates millions of tiny folders/files! |
| **Bucketing (`hash(user_id) % N`)** | Fixed number of hash-bucketed files per partition | Eliminates expensive Shuffle during large-table Joins (`JOIN ON user_id`) | Both joined tables must share identical bucket count & hash function |
| **Z-Ordering / Clustering** | Co-locates multidimensional keys along a space-filling curve inside files | Tightens `min/max` bounds across multiple filter columns simultaneously | Requires periodic background `OPTIMIZE` compaction jobs |

---

## 4. Solving the Small Files Problem

Streaming pipelines (Kafka -> Spark Structured Streaming writing every 30 seconds) generate thousands of 50 KB Parquet files per hour. On S3/GCS, listing thousands of objects and opening HTTP connections per tiny file destroys query latency and overwhelms the NameNode/Metadata store.

**Production Fixes:**
1. **Lakehouse Compaction (`OPTIMIZE` / `BINPACK`):** Periodically merge tiny files into optimal **128 MB – 512 MB** Parquet files using Delta Lake or Apache Iceberg without blocking concurrent readers.
2. **Spark `coalesce` / Adaptive Query Execution (AQE):** Set `spark.sql.adaptive.coalescePartitions.enabled = true` and `maxRecordsPerFile` during batch writes.
3. **Increase Micro-Batch Trigger Interval or Buffer in Kafka/Firehose** before flushing to object storage.

```python
# PySpark: Safe partitioned write avoiding both OOM and tiny-file explosion
(
    events_df
    .repartition("event_date")  # Align Spark partitions to output partition key
    .write
    .mode("append")
    .partitionBy("event_date")
    .option("maxRecordsPerFile", 500_000)
    .parquet("s3a://analytics-lake/events/")
)
```

---

## 5. Real-World Use Cases
- **Clickstream Event Lakes:** Partitioning by `event_date` (low cardinality) and Z-Ordering by `(tenant_id, user_id)` so multi-tenant dashboard queries skip 95%+ of Row Groups.
- **Kafka Schema Evolution:** Using **Avro** on the Kafka wire (fast row serialization + compact binary) and converting to **Parquet** in the Lakehouse Bronze/Silver layer.

---

## 6. Interview Questions & Answers

1. **Why shouldn't you partition a Parquet table by `user_id` or `timestamp` (to the second)?**
   - *Answer:* High-cardinality partitioning produces millions of microscopic files (1 KB each), causing huge metadata listing overhead, poor compression (tiny Row Groups), and terrible S3 read throughput. Partition only on low/medium-cardinality columns like `date` or `region`, aiming for ~128 MB–1 GB per file.

2. **How does Zstandard (Zstd) compare to Snappy for Parquet compression?**
   - *Answer:* **Snappy** prioritizes ultra-fast CPU decompression speed with moderate compression ratio. **Zstd** achieves substantially higher compression ratios (saving S3 storage & network I/O) at tunable CPU levels—making Zstd the modern default for cloud lakes where network/storage dominates.

3. **Why does sorting data before writing Parquet improve Predicate Pushdown?**
   - *Answer:* Unsorted data scatters extreme `min` and `max` values into *every* Row Group, so `[min, max]` ranges overlap completely and no Row Groups can be skipped. Sorting/Z-ordering clusters similar values together, creating tight, disjoint `[min, max]` intervals.

---

## 7. Common Mistakes and Pitfalls
- **Using `df.coalesce(1)` on a 200 GB DataFrame:** Forces all 200 GB through a single executor, causing OOM crashes.
- **Treating S3 like a POSIX filesystem:** Object stores lack atomic folder renames; always rely on **Delta Lake** or **Apache Iceberg** transaction logs instead of raw directory overwrites.
- **Ignoring `VACUUM` retention windows:** Cleaning up unreferenced old Parquet files too aggressively breaks in-flight long-running readers and time-travel queries.

---

## Key Takeaways
- **Parquet** accelerates analytics via **Column Projection**, **Dictionary/RLE Encoding**, and **Row Group Min/Max Predicate Pushdown**.
- Partition on **low-cardinality keys** (`date`), cluster/Z-order on **high-cardinality filter keys** (`user_id`), and regularly compact small files to **128–512 MB**.
