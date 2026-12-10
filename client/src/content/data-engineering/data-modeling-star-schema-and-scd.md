---
title: Data Modeling, Star Schema, Snowflake Schema, and Slowly Changing Dimensions
subject: Data Engineering
category: Data & Analytics
difficulty: medium
importance: high
estimatedMinutes: 14
tags:
  - data-engineering
  - data-modeling
  - star-schema
  - scd
  - dimensional-modeling
---

# Data Modeling, Star Schema, Snowflake Schema, and Slowly Changing Dimensions

## Learning Objectives
- Contrast OLTP normalization (3NF) with Kimball Dimensional Modeling (Star & Snowflake Schemas) for OLAP.
- Design Grain, Fact Tables (Transaction, Periodic Snapshot, Accumulating Snapshot), and Dimension Tables.
- Implement **Slowly Changing Dimensions (SCD Types 1, 2, 3, and 6)** cleanly in SQL and Spark.
- Handle degenerate dimensions, surrogate keys, and late-arriving facts.

---

## 1. OLTP (3NF) vs. Dimensional Modeling (OLAP)

Operational databases normalize tables (3NF) to eliminate duplicate data and protect write integrity (`INSERT`/`UPDATE` anomalies). Analytical warehouses **denormalize** dimensions intentionally into **Star Schemas** to minimize multi-hop joins and accelerate BI aggregations.

```
              ┌───────────────┐
              │  dim_customer │ (cust_sk, cust_id, tier, city, valid_from, valid_to)
              └───────┬───────┘
                      │
┌──────────────┐   ┌──▼────────────┐   ┌──────────────┐
│  dim_date    ├──►│  fact_orders  │◄──┤ dim_product  │
└──────────────┘   │ (order_sk,    │   └──────────────┘
                   │  cust_sk,     │
                   │  product_sk,  │   ┌──────────────┐
                   │  date_sk,     │◄──┤  dim_store   │
                   │  qty, amount) │   └──────────────┘
                   └───────────────┘
```

### Star Schema vs. Snowflake Schema
- **Star Schema:** Fact table sits at the center surrounded by flat, denormalized dimension tables (1-hop joins). Faster queries and simpler for BI analysts/Looker/Tableau.
- **Snowflake Schema:** Normalizes sub-hierarchies out of dimension tables (e.g., `dim_product -> dim_subcategory -> dim_category`). Saves modest storage at the cost of extra joins.

---

## 2. Fact Table Types & Declaring the Grain

The most important step in Kimball design is **declaring the exact grain** (what a single row represents) before adding columns—never mix grains in one fact table!

1. **Transaction Fact:** One row per atomic event (e.g., one order line item, one payment click).
2. **Periodic Snapshot Fact:** One row per entity per fixed interval (e.g., daily bank account balance, monthly inventory level).
3. **Accumulating Snapshot Fact:** One row per multi-stage lifecycle (e.g., order `created_at`, `packed_at`, `shipped_at`, `delivered_at`—updated in place as milestones complete).

*(Note: Attributes like `invoice_number` that have no extra descriptive table stay on the fact table as **Degenerate Dimensions**.)*

---

## 3. Slowly Changing Dimensions (SCD)

How should `dim_customer` handle a customer moving from `Mumbai` to `Bengaluru` or upgrading from `Free` to `Pro`?

| SCD Type | Behavior | Keeps History? | Storage & Query Complexity |
|---|---|---|---|
| **SCD Type 0** | Retain original value forever (e.g., `date_of_birth`, `signup_channel`) | Original only | Lowest |
| **SCD Type 1** | Overwrite old value in place | **No** (past facts look like new state) | Lowest |
| **SCD Type 2** | Close old row (`valid_to`, `is_current = false`) and insert a **new row** with a new **Surrogate Key** | **Full point-in-time history** | Medium; requires `WHERE is_current` or date-range join |
| **SCD Type 3** | Add a `previous_tier` column alongside `current_tier` | 1 prior state only | Low, rigid |
| **SCD Type 6 (Hybrid 1+2+3)** | Type 2 historical rows + `current_tier` column updated across all rows | Full history + instant "as-is today" view | Higher |

### SQL `MERGE` Pattern for SCD Type 2

```sql
-- Step 1: Expire changed current rows in dim_customer
MERGE INTO dim_customer tgt
USING stg_customer src
ON tgt.customer_id = src.customer_id AND tgt.is_current = TRUE
WHEN MATCHED AND (tgt.tier <> src.tier OR tgt.city <> src.city) THEN
  UPDATE SET tgt.valid_to = CURRENT_TIMESTAMP(), tgt.is_current = FALSE;

-- Step 2: Insert new version rows (for brand new or changed customers)
INSERT INTO dim_customer (customer_sk, customer_id, tier, city, valid_from, valid_to, is_current)
SELECT
  GENERATE_UUID(),
  src.customer_id,
  src.tier,
  src.city,
  CURRENT_TIMESTAMP(),
  TIMESTAMP '9999-12-31 23:59:59',
  TRUE
FROM stg_customer src
LEFT JOIN dim_customer cur
  ON src.customer_id = cur.customer_id AND cur.is_current = TRUE
WHERE cur.customer_id IS NULL;
```

---

## 4. Real-World Use Cases
- **SaaS Subscription Revenue Reporting:** Using SCD Type 2 on `dim_account` so Q1 revenue attributed to `Starter` tier stays `Starter` even after the customer upgrades to `Enterprise` in Q3.
- **Supply Chain Fulfillment SLAs:** Using Accumulating Snapshot Facts to measure exact time-in-stage (`placed -> warehouse -> carrier -> delivered`) across millions of shipments.

---

## 5. Interview Questions & Answers

1. **Why do dimensional models use Surrogate Keys (`customer_sk`) instead of Natural Keys (`email` or source `customer_id`)?**
   - *Answer:* Natural keys can be reused, formatted inconsistently across merged source systems, or collide in SCD Type 2 (where one `customer_id` has multiple historical rows). Integer/UUID surrogate keys stay immutable and uniquely identify each historical version.

2. **What is a "Non-Additive Fact" and how do you handle it?**
   - *Answer:* Metrics like `unit_price`, `margin_percentage`, or `account_balance` cannot be summed across all dimensions (`SUM(margin_pct)` across orders is meaningless; `SUM(balance)` across days double-counts!). Store raw numerators/denominators (`revenue`, `cost`) so ratios aggregate accurately, or document semi-additive rules (average across time, sum across accounts).

3. **How do you handle a "Late-Arriving Fact" when the corresponding SCD Type 2 dimension version has already moved on?**
   - *Answer:* Look up the surrogate key in `dim_customer` where `fact.event_timestamp BETWEEN dim.valid_from AND dim.valid_to` (point-in-time lookup) rather than blindly joining `is_current = TRUE`.

---

## 6. Common Mistakes and Pitfalls
- **Joining an SCD Type 2 table solely on `customer_id` without filtering `is_current` or date ranges:** Produces Cartesian fan-out multiplication, inflating revenue metrics!
- **Putting high-cardinality text notes or JSON blobs inside a Fact table:** Bloats columnar scans; offload free text to a junk/outtrigger dimension.
- **Using SCD Type 1 for attributes tied to financial attribution (like `sales_rep_region`):** Quietly rewrites historical quarterly reports whenever territories reorganize.

---

## Key Takeaways
- **Declare the Grain** first, separate **Measures (Facts)** from **Context (Dimensions)**, and join via **Surrogate Keys**.
- **Star Schemas** trade modest denormalization for fast, predictable analytical SQL.
- **SCD Type 2** preserves exact historical truth using `valid_from`, `valid_to`, and `is_current`.
