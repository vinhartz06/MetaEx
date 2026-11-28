# MetaEx (Meta Exspectata)

**Spatio-Temporal Expected Goals (xG), Pass Completion, Expected Threat (xT) & Expected Assists (xA) Analytics Engine**

**Author:** Jonathan Vincent Hartono
**Live Demo:** [https://meta-ex.vercel.app/](https://meta-ex.vercel.app/)

---

## What Is MetaEx?

**MetaEx** is an end-to-end football (*soccer*) analytics and tactical simulation project built with **Apache Spark (PySpark MLlib)** and **React + TypeScript**.

Trained on **100,864 shots** and **3.83M+ passes** from StatsBomb Open Data, MetaEx quantifies match actions into calibrated, real-world probabilities rather than binary guesses:
- **Expected Goals (xG):** Probability that a shot becomes a goal based on distance, visible goal angle, defender pressure, body part, technique (including *Volley*), and play pattern.
- **Pass Completion Probability:** Probability that a pass reaches a teammate given start/end coordinates, length, angle, pass height (*Ground*, *Low*, *High*), crossing context, and defender pressure.
- **Expected Threat (xT):** Spatial $16 \times 12$ pitch threat surface measuring how moving the ball from zone $A$ to zone $B$ increases goal-scoring threat ($\Delta xT$).
- **Expected Assists (xA):** Relational probability that a key pass leads to a goal, linking pass destinations directly to shot xG.

---

## How It Works

```mermaid
flowchart LR
    A["StatsBomb Open Data"] --> B["dataset/\nParquet Extraction"]
    B --> C["eda/\nPySpark Profiling & Hygiene"]
    C --> D["modeling/\nPySpark MLlib Training & Calibration"]
    D --> E["models/\nSpark Pipelines & JSON Weights"]
    D --> F["testing/\nModel Verification"]
    E --> G["frontend/public/models/metaex_models.json"]
    G --> H["frontend/\nClient-Side TypeScript Inference (< 2 ms)"]
```

1. **Big Data Preparation & Cleaning (`dataset/`, `eda/`):**  
   Raw StatsBomb event data is extracted into Apache Parquet files (`feat_shots.parquet` and `feat_passes.parquet`). PySpark EDA audits data integrity and establishes hygiene rules: filtering out penalty shootouts (`period <= 4`) so open-play xG isn't skewed, and removing zero-length pass anomalies (`pass_length > 0`).
2. **Calibrated Modeling (`modeling/`):**  
   Instead of using artificial class weights that inflate shot probabilities (e.g., turning a 2.4% chance into 21%), MetaEx trains **Unweighted MLE Logistic Regression** models alongside **GBT** benchmarks. Primary evaluation prioritizes **Brier Score** and **MAE vs. StatsBomb** for true probability calibration rather than relying solely on ROC-AUC ranking.
3. **Zero-Backend Web Serving (`models/` $\to$ `frontend/`):**  
   Running PySpark/JVM in a web server is heavy and slow. Instead, MetaEx exports the trained model intercepts, feature coefficients, scaler parameters, and the $16 \times 12$ xT grid into a lightweight static JSON file ([`frontend/public/models/metaex_models.json`](frontend/public/models/metaex_models.json)). The React frontend loads this JSON once and computes all predictions in the browser in **sub-millisecond time** via [`frontend/src/lib/inference.ts`](frontend/src/lib/inference.ts).

---

## Repository Structure & Notebook Flows

```
MetaEx/
├── dataset/        # Data extraction notebooks (StatsBomb -> Parquet)
├── eda/            # Big Data Exploratory Data Analysis (PySpark)
├── modeling/       # Feature engineering, training, calibration & evaluation
├── models/         # Exported PySpark pipelines & lightweight JSON weights
├── testing/        # Standalone verification notebook for exported artifacts
├── frontend/       # Interactive 2D tactical pitch simulator (React + Vite)
└── docs/           # Architecture notes, dataset docs & analysis reports
```

### 1. `dataset/` — Data Extraction
- [`prepare_shots_dataset.ipynb`](dataset/prepare_shots_dataset.ipynb) — Extracts shot events, spatial geometry (`distance_to_goal`, `shot_angle`), and contextual tags into `feat_shots.parquet`.
- [`prepare_passes_dataset.ipynb`](dataset/prepare_passes_dataset.ipynb) — Extracts 3.83M+ pass events (`start_x`, `start_y`, `end_x`, `end_y`, `pass_length`, `pass_angle`, `pass_height`, `is_cross`, `under_pressure`) into `feat_passes.parquet`.

### 2. `eda/` — Exploratory Data Analysis
Detailed breakdown in [`eda/README.md`](eda/README.md).
- [`shots_eda.ipynb`](eda/shots_eda.ipynb) — Profiles 101,227 shots, detects 363 shootout shots (`period == 5`), and analyzes the `7.94 : 1` non-goal to goal ratio.
- [`passes_eda.ipynb`](eda/passes_eda.ipynb) — Profiles 3.83M+ passes, detects 849 zero-length anomalies, and measures completion drops under pressure and crosses.
- [`integrated_eda.ipynb`](eda/integrated_eda.ipynb) — Joins shots and passes (`key_pass_id == pass_id`) across 70,649 assisted shots to establish xA foundations.

### 3. `modeling/` — Model Training & Evaluation
Detailed breakdown in [`modeling/README.md`](modeling/README.md).
- [`metaex_modeling.ipynb`](modeling/metaex_modeling.ipynb) — End-to-end 23-cell PySpark MLlib pipeline (70/15/15 Train-Val-Test split):
  - **xG Model:** Logistic Regression (L2 tuned on Val Set, `regParam = 0.001`) vs. GBT Classifier benchmark.
  - **Pass Completion Model:** Logistic Regression on 2.68M training passes.
  - **xT Grid ($16 \times 12$):** Spatial threat matrix with tactical vector tests (Through Ball, Flank Cross, Backpass, Switch Play).
  - **Relational xA:** Evaluates predicted xA against actual goals on key passes in the test set.
  - **Artifact Export:** Saves Spark pipelines (`models/xg_pipeline/`, `models/pass_pipeline/`) and JSON weights (`models/xg_model_weights.json`, `models/xt_grid_matrix.json`).

### 4. `testing/` — Verification Gate
- [`model_verification.ipynb`](testing/model_verification.ipynb) — Verifies exported model artifacts, JSON weight parity, and sample predictions.

### 5. `frontend/` — Interactive Tactical Simulator
A responsive React 19 + TypeScript + Vite + Tailwind CSS v4 web app with two simulation modes:
- **Shot (xG) Mode:** Click/drag anywhere on the 2D pitch, choose presets (*Penalty Spot*, *6-Yd Tap-In*, *Edge of Box*, *Tight Angle*), adjust body part, technique, play pattern (locking spot/technique/pressure automatically for *Penalty*), and defender pressure to see real-time xG %, chance category, distance, and visible angle.
- **Pass (Completion · xT · xA) Mode:** Drag `Start (S)` and `End (E)` vectors on the pitch, toggle the $16 \times 12$ xT heatmap overlay, switch pass height (*Ground*, *Low*, *High*), and toggle *Cross Into Box* or *Under Defender Pressure* to inspect completion probability, $\Delta xT$, and derived xA.

---

## Model Performance Summary (Test Set 15%)

| Model | Primary Metrics | Ranking / Classification | Notes |
| :--- | :--- | :--- | :--- |
| **Expected Goals (xG)** | **Brier Score:** `0.0827`<br>**MAE vs. StatsBomb:** `4.00%`<br>**Pearson $r$:** `0.8613` | **ROC-AUC:** `0.7941`<br>**PR-AUC:** `0.4008`<br>**F1 ($T^*=0.18$):** `0.8593` | Calibrated unweighted MLE; StatsBomb benchmark Brier is `0.0781` |
| **Pass Completion** | **Brier Score:** `0.1172` | **Accuracy:** `83.67%`<br>**ROC-AUC:** `0.8018`<br>**F1-Score:** `0.8252` | Evaluated on `575,355` test passes |
| **Expected Threat (xT)** | **Max Zone Threat:** `0.2863` | **Through Ball $\Delta xT$:** `+0.2099`<br>**Flank Cross $\Delta xT$:** `+0.2078`<br>**Backpass $\Delta xT$:** `-0.0007` | $16 \times 12$ spatial threat grid ($7.5 \times 6.67\text{ yd}$ cells) |
| **Relational xA** | **Predicted Mean xA:** `10.43%`<br>**Actual Goal Rate:** `11.13%`<br>**Brier Score:** `0.0824` | — | `0.7%` gap between predicted xA and real test-set conversion |

---

## Running Locally & Deploying

### Run the Web App Locally
```bash
git clone https://github.com/vinhartz06/MetaEx.git
cd MetaEx/frontend
npm install
npm run dev
```
Then open the local URL printed by Vite (typically `http://localhost:5173`) in your browser.

### Build & Test
```bash
# From MetaEx/frontend
npm run lint
npm run build
npm test
```