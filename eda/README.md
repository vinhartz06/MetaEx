# **Eksplorasi Data Analitik (EDA) — MetaEx Engine**

Direktori ini berisi seluruh notebook Exploratory Data Analysis (EDA) skala besar (*Big Data Volume*) yang dijalankan menggunakan **Apache Spark (PySpark)** untuk proyek **MetaEx** (*Spatio-Temporal Expected Goals & Tactical Passing Engine*).

EDA ini bertujuan untuk memvalidasi integritas data, mengaudit kualitas dan anomali, memahami korelasi spasial-taktis, serta merumuskan strategi prapemrosesan data (*cleaning & feature engineering*) sebelum memasuki tahap pemodelan *Machine Learning*.

---

## **Daftar Notebook & Hubungan Analitik**

```
eda/
├── shots_eda.ipynb       # EDA Spasial Tembakan & Pemodelan Expected Goals (xG)
├── passes_eda.ipynb      # EDA Jutaan Operan & Pemodelan Expected Threat (xT)
├── integrated_eda.ipynb  # EDA Relasional (Join Shots + Passes) & Expected Assists (xA)
└── README.md             # Dokumentasi penjelasan komprehensif per sel & hasil EDA
```

### **Diagram Alur Relasi Antar-Notebook**

```mermaid
flowchart TD
    A["feat_shots.parquet (101.227 baris)"] --> B["shots_eda.ipynb"]
    C["feat_passes.parquet (3.836.550 baris)"] --> D["passes_eda.ipynb"]
    
    B -->|"Fitur Spasial: Jarak, Sudut, Tekanan"| E["Fondasi Model xG"]
    D -->|"Fitur Operan: Koordinat, Panjang, Ketinggian"| F["Fondasi Model xT / Sukses Operan"]
    
    A --> G["integrated_eda.ipynb"]
    C --> G
    G -->|"Relasi JOIN: key_pass_id == pass_id (70.649 baris)"| H["Fondasi Model xA (Expected Assists)"]
```

---

## **1. Penjelasan Rinci: `shots_eda.ipynb`**

Notebook ini berfokus pada analisis spasial dan distribusi probabilitas tembakan untuk membangun metrik **Expected Goals (xG)**.

* **File:** [shots_eda.ipynb](file:///d:/VINCENT/UNIKA/CodingUnika/www/sem5/3_BigData/sepakbola/eda/shots_eda.ipynb)
* **Dataset Input:** `feat_shots.parquet` (101.227 baris, 26 kolom)

### **Penjelasan Sel per Sel & Hasil Temuan:**

| Sel | Tipe | Komponen / Fokus | Konsep & Hasil Analisis |
| :--- | :--- | :--- | :--- |
| **Sel 1** | Code & MD | Inisialisasi PySpark & Load Data | Menyiapkan `SparkSession` dan memuat 101.227 tembakan. Mendukung jalur Google Drive, lokal, maupun repositori. |
| **Sel 2** | Code & MD | Sampel & Statistik Deskriptif Spasial | Menampilkan 5 sampel data dan menghitung agregasi statistik fitur spasial utama: <br>• **Jarak ke gawang:** Rata-rata 19.00 yard (std: 8.75, min: 0.4, max: 92.8).<br>• **Sudut tembak:** Rata-rata 25.74° (std: 16.01, min: 0.0°, max: 180.0°).<br>• **Koordinat pitch:** $x$ berada di rentang 30.2–120.0 yard, $y$ di rentang 0.2–79.8 yard. |
| **Sel 3** | Code & MD | Pemeriksaan Kualitas Data (Missing & Anomali) | Mengaudit integritas rekaman: <br>• **Missing Values:** 0% pada seluruh fitur numerik & kategorikal utama.<br>• **Anomali Batas Lapangan & Duplikat:** Koordinat $x > 120$ = 0, $y > 80$ = 0, duplikat = 0.<br>• **Adu Penalti (*Shootout Noise*):** Ditemukan tepat **363 tembakan adu penalti** (`period == 5`, 0.36%) yang bersifat statis dan wajib difilter. |
| **Sel 4** | Code & MD | Keseimbangan Target `is_goal` & Visualisasi | Menghitung distribusi target biner dan membuat diagram batang `ch13.png`: <br>• **Bukan Gol (`0`):** 89.899 tembakan (88.81%).<br>• **Gol (`1`):** 11.328 tembakan (11.19%).<br>• **Rasio Ketimpangan (*Class Imbalance*):** $\approx 7.94 : 1$. |
| **Evaluasi** | MD | Rubrik Wajib Lab 13 (Task 1, 2, 3) | **Keputusan & Kelayakan Pemodelan:** <br>1. *Task 1 (Masalah):* Ketimpangan kelas 7.94:1, 363 adu penalti, 30.578 tembakan tanpa assist operan langsung (`key_pass_id` null).<br>2. *Task 2 (Solusi):* Filter `period <= 4`, pembobotan kelas (*cost-sensitive weighting*), evaluasi PR-AUC & Brier Score.<br>3. *Task 3 (Kelayakan):* **Sangat Layak.** Tembakan berbuah gol memiliki jarak rata-rata jauh lebih dekat (**12.94 yard** vs. **19.77 yard**) dan sudut jauh lebih lebar (**39.18°** vs. **24.05°**). |
| **Sel 5** | Code & MD | Terminasi Spark | Menghentikan `SparkSession` secara bersih untuk mengosongkan alokasi memori driver/executor. |

---

## **2. Penjelasan Rinci: `passes_eda.ipynb`**

Notebook ini memproses dataset operan berskala jutaan baris (*Big Data Volume*) untuk mengukur probabilitas penyelesaian operan (*Pass Completion Probability*) dan kontribusi progresif bola (*Expected Threat / xT*).

* **File:** [passes_eda.ipynb](file:///d:/VINCENT/UNIKA/CodingUnika/www/sem5/3_BigData/sepakbola/eda/passes_eda.ipynb)
* **Dataset Input:** `feat_passes.parquet` (3.836.550 baris, 28 kolom)

### **Penjelasan Sel per Sel & Hasil Temuan:**

| Sel | Tipe | Komponen / Fokus | Konsep & Hasil Analisis |
| :--- | :--- | :--- | :--- |
| **Sel 1** | Code & MD | Inisialisasi PySpark & Load Data Operan | Menginisialisasi PySpark dan membaca 3,84 juta rekaman operan menggunakan Apache Arrow optimization. |
| **Sel 2** | Code & MD | Sampel & Statistik Distribusi Vektor Operan | Mengaudit 5 baris pertama serta menghitung ringkasan statistik vektor: <br>• **Panjang operan:** Rata-rata 21.19 yard (std: 14.36, min: 0.0, max: 122.58).<br>• **Koordinat pitch:** Distribusi merata di seluruh area permainan (start_x rata-rata 57.56, end_x rata-rata 65.00 yard). |
| **Sel 3** | Code & MD | Pemeriksaan Integritas & Nilai Mustahil | Memverifikasi anomali data operan: <br>• **Missing Values:** 0% pada fitur koordinat, sudut, panjang, dan target.<br>• **Koordinat di luar pitch:** 0 baris.<br>• **Anomali Geometris Nol Yard:** Ditemukan tepat **849 operan** ($0.02\%$) dengan panjang $\le 0.0$ yard (koordinat awal dan akhir identik akibat duel perebutan bola instan). |
| **Sel 4** | Code & MD | Analisis Target `is_completed` & Grafik | Menghitung rasio keberhasilan operan dan menyimpan grafik `pass_completion.png`: <br>• **Operan Sukses (`1`):** 2.973.962 operan (77.52%).<br>• **Operan Gagal (`0`):** 862.588 operan (22.48%).<br>• **Rasio Ketimpangan:** $\approx 3.45 : 1$. |
| **Evaluasi** | MD | Rubrik Wajib Lab 13 (Task 1, 2, 3) | **Keputusan & Kelayakan Pemodelan:** <br>1. *Task 1 (Masalah):* 849 operan panjang $\le 0$, heterogenitas 862K kegagalan operan (intersepsi, *out*, offside, sapuan cedera), ketimpangan 3.45:1.<br>2. *Task 2 (Solusi):* Filter `pass_length > 0` (drop 849 baris tanpa kehilangan representasi), standardisasi target biner, dan pembobotan loss function.<br>3. *Task 3 (Kelayakan):* **Sangat Layak.** Data menunjukkan korelasi taktis kuat: operan di bawah tekanan lawan akurasinya turun ke **69.94%** (vs. **78.92%** tanpa tekanan), dan akurasi umpan silang (*cross*) hanya **28.46%** (vs. **78.72%** operan biasa). |
| **Sel 5** | Code & MD | Terminasi Spark | Penutupan sesi PySpark secara bersih. |

---

## **3. Penjelasan Rinci: `integrated_eda.ipynb`**

Notebook analitik relasional tingkat lanjut yang menggabungkan kedua dataset menggunakan relasi foreign key `feat_shots.key_pass_id == feat_passes.pass_id` untuk meneliti rantai penciptaan peluang gol (*chance-creation sequence*) dan memvalidasi konsep **Expected Assists (xA)**.

* **File:** [integrated_eda.ipynb](file:///d:/VINCENT/UNIKA/CodingUnika/www/sem5/3_BigData/sepakbola/eda/integrated_eda.ipynb)
* **Dataset Input:** `feat_shots.parquet` (101.227 baris) + `feat_passes.parquet` (3.836.550 baris)

### **Penjelasan Sel per Sel & Hasil Temuan:**

| Sel | Tipe | Komponen / Fokus | Konsep & Hasil Analisis |
| :--- | :--- | :--- | :--- |
| **Sel 1** | Code & MD | Inisialisasi & Pembacaan Multi-Dataset | Memuat tabel tembakan dan operan secara simultan ke dalam dua DataFrame PySpark terpisah. |
| **Sel 2** | Code & MD | PySpark Relational JOIN (`key_pass_id == pass_id`) | Menghubungkan setiap tembakan ber-assist ke profil operan spesifik yang mendahuluinya: <br>• **Assisted Shots Terhubung:** **70.649 baris** ($69.79\%$ dari seluruh tembakan).<br>• **Unassisted Shots:** **30.578 baris** ($30.21\%$) merupakan tembakan dari aksi solo, rebound, penalti, atau tendangan bebas langsung. |
| **Sel 3** | Code & MD | Analisis Efektivitas Tipe Umpan (xA Foundations) | Mengukur tingkat konversi gol, rata-rata xG, dan jarak tembak berdasarkan variasi ketinggian bola dan umpan silang: <br>1. **Ground Cross (Umpan Silang Datar):** Konversi gol tertinggi (**20.35%**), xG tertinggi (**0.197**), jarak tembak terdekat (**12.45 yard**).<br>2. **Low Cross (Umpan Silang Rendah):** Konversi gol **19.07%**, xG **0.184**, jarak **11.23 yard**.<br>3. **High Pass Non-Cross (Umpan Lambung Daerah):** 16.233 peluang, konversi **9.66%**, xG **0.098**.<br>4. **Ground Pass Non-Cross (Operan Biasa):** Volume terbesar (33.717 peluang), konversi **8.53%**, xG **0.078**, jarak tembak terjauh (**22.60 yard**). |
| **Sel 4** | Code & MD | Top Playmakers by Assist Creation (xA Leaderboard) | Mengidentifikasi kreator peluang gol paling produktif sepanjang sejarah data: <br>• **Lionel Messi:** Memimpin mutlak dengan **1.267 key passes**, **220 actual assists**, dan **169.11 total Expected Assists (xA)**.<br>• **Maestro Barcelona:** Disusul oleh Xavi Hernández (579 umpan kunci, 56.95 xA), Andrés Iniesta (396 umpan kunci, 44.55 xA), Neymar Jr (385 umpan kunci, 49.51 xA), dan Dani Alves (349 umpan kunci, 43.86 xA). |
| **Ringkasan** | MD | Sintesis Temuan Analitik Terintegrasi | Menegaskan bahwa nilai ancaman operan (xA) ditentukan oleh *end-location*, ketinggian bola (*pass height*), dan orientasi silang (*is_cross*). |
| **Sel 5** | Code & MD | Terminasi Spark | Menghentikan sesi PySpark secara bersih. |

---

## **Manfaat & Dampak Hasil EDA Terhadap Pipeline Training ML**

Hasil dari ketiga notebook EDA ini secara langsung memandu keputusan arsitektur pemodelan *Machine Learning* PySpark pada tahapan berikutnya:

1. **Strategi Pembersihan Data (*Data Cleansing*):**
   - **Filter Tembakan Adu Penalti (`period <= 4`):**
     * *Lokasi Temuan:* [shots_eda.ipynb](file:///d:/VINCENT/UNIKA/CodingUnika/www/sem5/3_BigData/sepakbola/eda/shots_eda.ipynb) pada **Sel 3 (Code Cell 6)** mendeteksi tepat **363 tembakan adu penalti** (`period == 5`).
     * *Keputusan:* Didokumentasikan pada **Sel Evaluasi (Markdown Cell 9 - Task 2 Poin 2)** untuk membuang baris tersebut agar tidak mendistorsi kalibrasi xG pada permainan terbuka (*open play*).
   - **Filter Anomali Operan Panjang Nol (`pass_length > 0`):**
     * *Lokasi Temuan:* [passes_eda.ipynb](file:///d:/VINCENT/UNIKA/CodingUnika/www/sem5/3_BigData/sepakbola/eda/passes_eda.ipynb) pada **Sel 3 (Code Cell 6)** mendeteksi tepat **849 operan anomali geometris** bernilai $\le 0.0$ yard.
     * *Keputusan:* Didokumentasikan pada **Sel Evaluasi (Markdown Cell 9 - Task 2 Poin 1)** untuk memfilter `pass_length > 0` guna mengeliminasi error *zero-division* pada vektor sudut dan arah operan tanpa mengurangi representasi data.

2. **Penanganan Ketimpangan Kelas (*Class Imbalance Handling*):**
   - **Ketimpangan Target Tembakan ($7.94 : 1$):**
     * *Lokasi Temuan:* [shots_eda.ipynb](file:///d:/VINCENT/UNIKA/CodingUnika/www/sem5/3_BigData/sepakbola/eda/shots_eda.ipynb) pada **Sel 4 (Code Cell 8)** membuktikan rasio 89.899 non-gol ($88.81\%$) vs 11.328 gol ($11.19\%$).
     * *Keputusan:* Didokumentasikan pada **Sel Evaluasi (Markdown Cell 9 - Task 2 Poin 1)** untuk melarang penggunaan akurasi mentah dan mewajibkan *cost-sensitive weighting* serta metrik **PR-AUC**, **Brier Score**, dan **Log Loss**.
   - **Ketimpangan Target Operan ($3.45 : 1$):**
     * *Lokasi Temuan:* [passes_eda.ipynb](file:///d:/VINCENT/UNIKA/CodingUnika/www/sem5/3_BigData/sepakbola/eda/passes_eda.ipynb) pada **Sel 4 (Code Cell 8)** membuktikan 2.973.962 operan sukses ($77.52\%$) vs 862.588 gagal ($22.48\%$).
     * *Keputusan:* Didokumentasikan pada **Sel Evaluasi (Markdown Cell 9 - Task 2 Poin 3)** untuk menerapkan pembobotan kelas pada PySpark MLlib dan evaluasi berbasis PR-AUC & ROC-AUC.

3. **Rekayasa Fitur (*Feature Engineering* Terbukti):**
   - **Fitur Spasial Tembakan (`distance_to_goal` & `shot_angle`):**
     * *Lokasi Temuan:* [shots_eda.ipynb](file:///d:/VINCENT/UNIKA/CodingUnika/www/sem5/3_BigData/sepakbola/eda/shots_eda.ipynb) pada **Sel 2 (Code Cell 4)** & **Sel Evaluasi (Markdown Cell 9 - Task 3)** membuktikan adanya separasi spasial yang sangat tajam: tembakan gol berjarak rata-rata **12.94 yard** dengan sudut **39.18°**, berbanding non-gol yang berjarak rata-rata **19.77 yard** dengan sudut **24.05°**. Keduanya menjadi fitur kontinu inti pada model xG.
   - **Fitur Kontekstual Operan (`under_pressure`, `is_cross`, `pass_height`):**
     * *Lokasi Temuan:* [passes_eda.ipynb](file:///d:/VINCENT/UNIKA/CodingUnika/www/sem5/3_BigData/sepakbola/eda/passes_eda.ipynb) pada **Sel Evaluasi (Markdown Cell 9 - Task 3)** membuktikan degradasi signifikan akibat tekanan bek (akurasi anjlok ke **69.94%** vs **78.92%** tanpa tekanan) dan umpan silang (akurasi anjlok ke **28.46%** vs **78.72%** non-cross). Keduanya wajib disertakan dalam pemodelan probabilitas penyelesaian operan dan Expected Threat (xT).

4. **Relasi Cross-Domain (xG + xA) via Foreign Key:**
   - **Pemetaan Rantai Peluang Gol (*Chance Creation Sequence*):**
     * *Lokasi Temuan:* [integrated_eda.ipynb](file:///d:/VINCENT/UNIKA/CodingUnika/www/sem5/3_BigData/sepakbola/eda/integrated_eda.ipynb) pada **Sel 2 (Code Cell 4)** membuktikan bahwa **70.649 dari 101.227 tembakan ($69.79\%$)** lahir langsung dari operan terukur rekan setim (`key_pass_id == pass_id`).
   - **Hierarki Efektivitas Tipe Umpan:**
     * *Lokasi Temuan:* [integrated_eda.ipynb](file:///d:/VINCENT/UNIKA/CodingUnika/www/sem5/3_BigData/sepakbola/eda/integrated_eda.ipynb) pada **Sel 3 (Code Cell 6)** membuktikan bahwa *Ground Cross* menghasilkan xG tertinggi (**0.197**) dan konversi gol tertinggi (**20.35%**). Temuan ini menjadi dasar perancangan fitur pembobotan model Expected Assists (xA).
