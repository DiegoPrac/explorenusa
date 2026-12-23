# ExploreNusa · Latihan wawancara teknis

Gunakan naskah ini sebagai bahan latihan. Coba jelaskan satu contoh di layar, cocokkan dengan kode dan rekam waktumu. Sesuaikan jawaban dengan pekerjaan yang sudah kamu lakukan sendiri.

## Self-introduction

Hi, I’m Diego Valentino Augusta, a third-semester Information Technology student at Universitas Jember in Indonesia. My coursework includes web development, databases and information security. I’m looking for an opportunity to learn through code review and contribute to real software. One example of my independent project work with AI assistance is ExploreNusa.

## Versi 30 detik

ExploreNusa is an independent travel planning project for Indonesia. It brings 30 destinations, an interactive map and a daily budget into one workflow. I wanted travelers to see which costs they share and which charges still need checking. It uses Next.js, TypeScript and PostgreSQL. AI assisted with implementation and testing.

## Versi 1 menit

A group can agree on where to go and still have no idea what each person will pay. ExploreNusa lets travelers find a destination, save it and plan stops for specific days. Its calculator treats a room as a shared nightly cost and meals as a daily cost for each traveler. Unknown tickets stay visible as an uncertainty. The frontend uses React and Leaflet, while the Next.js API validates requests and stores plans in PostgreSQL through Prisma. A second account cannot edit the first account’s itinerary. Automated tests cover that boundary and budget calculations. This is a personal project developed with AI assistance, and I am using it to learn how to connect frontend decisions with backend constraints.

## Versi 3 menit

Imagine two friends planning a three-day trip in Indonesia. One traveler is looking at a map, another is estimating expenses, and neither is sure whether a ticket price is current. ExploreNusa connects those steps. There are 30 destinations to explore. A traveler can filter by province and category, select a map marker, inspect the source and save a place for later.

The part I would demonstrate first is the planner. A traveler can assign stops to days, change their order and record travel minutes. The summary counts three days of meals but only two nights of lodging. Meals and admission scale with the number of travelers. Transport and extra expenses are shared. A missing ticket price is counted separately so that a partial estimate is visible.

There are two useful design decisions behind this. First, recommendations use a small scoring function. A preferred category contributes four points. Proximity contributes up to three, and rating and known affordability contribute smaller bonuses. The distance uses coordinates, so it cannot tell you how long a ferry takes. Second, the ordered itinerary is a JSON document. This makes editing straightforward but leaves a problem if an administrator deletes a destination. The application checks references when saving, and an editor could offer better recovery for unavailable stops.

At the API boundary, a session identifies the traveler. A write to a private trip also includes its owner in the database condition. Review and save records use composite keys. The tests include two different accounts, a cross-year trip, a missing admission price and a map at five viewport sizes. The CI process also starts the Docker services and checks a seeded login.

I specified the project goals and used AI for substantial implementation and test work. I am studying how the code enforces each rule. Before a public rollout, I would prioritize verified destination details, more licensed photos, a shared rate limiter and tests with people who use keyboard navigation. This is a portfolio demonstration, and I would want actual user feedback before drawing conclusions about usability.

## Kontribusi pribadi dan transparansi

“I defined the problem, target users and constraints for this portfolio project. An AI coding assistant produced substantial parts of the code, tests and documentation. I’m working through the implementation and can distinguish the parts I’ve personally verified from the parts I’m still studying.”

Setelah melakukan modifikasi sendiri, tambahkan contoh spesifik dengan pola “I changed [rule] because [reason]. I verified it with [test] and observed [result].” Ganti bagian dalam kurung dengan bukti yang benar-benar kamu miliki. Jangan mengaku menjalankan tes manual hanya karena CI lulus.

## Saat belum tahu

“I haven’t used that in production. My current understanding is limited to this example. I would check the official documentation, build a small test and compare the result against the requirement. May I walk through how I would test it?”

## Dua puluh pertanyaan

### 1. Why use Next.js here?

**Arti** — Mengapa memakai Next.js?

**Answer** — It combines React screens and server-side request handlers in one deployable application. The map still loads in the browser.

**Penjelasan** — Satu aplikasi menangani tampilan dan API sehingga sesi memakai origin yang sama.

**Rujukan** — `app/page.tsx`

**Follow-up** — When would you separate the API?

### 2. Why load Leaflet dynamically?

**Arti** — Mengapa Leaflet dimuat dinamis?

**Answer** — Leaflet depends on browser APIs. Disabling server rendering for this component avoids accessing the window during a server render.

**Penjelasan** — Komponen peta baru dibuat saat browser siap. Pengguna melihat indikator muat.

**Rujukan** — `app/Map.tsx`

**Follow-up** — How would you test a tile outage?

### 3. How do filters interact?

**Arti** — Bagaimana beberapa filter digabungkan?

**Answer** — The client requires each active condition to match and then sorts the filtered array. Unknown fees cannot satisfy a price cap.

**Penjelasan** — Periksa syarat satu per satu. Reset menghapus pembatas yang membuat daftar kosong.

**Rujukan** — `app/page.tsx`

**Follow-up** — When would you move filtering to SQL?

### 4. What makes a recommendation relevant?

**Arti** — Apa dasar rekomendasi?

**Answer** — The score combines favorite category, distance, a known affordable fee and average rating. Each term has an explicit weight.

**Penjelasan** — Hitung satu contoh dan nyatakan bahwa bobot ditentukan manual.

**Rujukan** — `lib/travel.ts`

**Follow-up** — What if the user has no saved places?

### 5. Can the distance predict travel time?

**Arti** — Bisakah jarak memprediksi waktu perjalanan?

**Answer** — No. The Haversine formula estimates great-circle distance. Roads and ferries can change travel time considerably.

**Penjelasan** — Jarak dipakai untuk urutan kedekatan. Pengguna mengisi durasi perjalanan sendiri.

**Rujukan** — `lib/travel.ts`

**Follow-up** — How would you incorporate a routing provider?

### 6. How do you prevent duplicate saves?

**Arti** — Bagaimana mencegah favorit ganda?

**Answer** — The database key combines the user and place IDs. An upsert reuses the existing relationship.

**Penjelasan** — Dua klik berulang tetap dibatasi oleh kunci database.

**Rujukan** — `prisma/schema.prisma`

**Follow-up** — What happens under concurrent writes?

### 7. What is stored after sign-in?

**Arti** — Apa yang disimpan setelah login?

**Answer** — The browser receives an opaque HttpOnly cookie. PostgreSQL stores the token digest and expiration alongside the user ID.

**Penjelasan** — Bedakan hash kata sandi bcrypt dari digest token sesi acak.

**Rujukan** — `app/api/[action]/route.ts`

**Follow-up** — How is a session revoked?

### 8. What prevents cross-account edits?

**Arti** — Apa yang mencegah perubahan lintas akun?

**Answer** — Trip writes include the owner derived from the session. A different account cannot update the record just by supplying its ID.

**Penjelasan** — Masukkan pemeriksaan pemilik di operasi database. Uji dengan dua akun sendiri.

**Rujukan** — `tests/app.spec.ts`

**Follow-up** — Why return 404 for an unavailable trip?

### 9. Why check the origin and a header?

**Arti** — Mengapa origin dan header diperiksa?

**Answer** — A custom header makes simple cross-site form writes harder. The server also rejects a mismatched origin when one is supplied.

**Penjelasan** — Keduanya melengkapi cookie SameSite dan pemeriksaan izin. Jaga konfigurasi CORS.

**Rujukan** — `app/api/[action]/route.ts`

**Follow-up** — What changes behind a reverse proxy?

### 10. How are reviews moderated?

**Arti** — Bagaimana moderasi ulasan bekerja?

**Answer** — An ordinary user can edit their own review. An administrator can remove a review by specifying its author and place.

**Penjelasan** — Kunci gabungan menjaga satu ulasan per akun dan lokasi. Admin dapat menghapus ulasan bermasalah.

**Rujukan** — `app/Admin.tsx`

**Follow-up** — Would you keep a moderation audit trail?

### 11. Why validate on the server?

**Arti** — Mengapa validasi harus ada di server?

**Answer** — Browser validation improves feedback. Zod enforces the contract even for requests made outside the interface.

**Penjelasan** — Contoh nyata adalah bintang 9 yang harus ditolak dan hari kegiatan di luar tanggal perjalanan.

**Rujukan** — `app/api/[action]/route.ts`

**Follow-up** — Which invalid payload would you test first?

### 12. How do you count nights?

**Arti** — Bagaimana menghitung malam menginap?

**Answer** — Days include both endpoints. The number of nights is the day count minus one. A same-day visit has no lodging cost.

**Penjelasan** — Tanggal 31 Desember sampai 2 Januari berarti tiga hari dan dua malam.

**Rujukan** — `tests/unit.test.tsx`

**Follow-up** — How would you test leap years?

### 13. Which expenses scale with group size?

**Arti** — Biaya apa yang mengikuti jumlah peserta?

**Answer** — Meals scale with days and people. Admission scales with people. The group shares transport, accommodation and extras.

**Penjelasan** — Perubahan jumlah orang memengaruhi total serta pembagian biaya tetap.

**Rujukan** — `lib/travel.ts`

**Follow-up** — How would you handle several rooms?

### 14. How do you represent an unknown fee?

**Arti** — Bagaimana menandai tarif yang belum diketahui?

**Answer** — A null value flags uncertainty. The subtotal excludes it, and the summary counts unknown tickets separately.

**Penjelasan** — Nol menyatakan gratis, sedangkan null berarti nilainya belum diketahui.

**Rujukan** — `app/Planner.tsx`

**Follow-up** — How would you display a price range?

### 15. Why store ordered stops as JSON?

**Arti** — Mengapa urutan kegiatan disimpan sebagai JSON?

**Answer** — The editor can save an entire draft in one update. The trade-off is that a stop inside JSON has no database foreign key to a place.

**Penjelasan** — Jelaskan kemudahan menyusun ulang serta risiko tempat dihapus setelah draf dibuat.

**Rujukan** — `prisma/schema.prisma`

**Follow-up** — How would you normalize this structure?

### 16. Which index helps list private trips?

**Arti** — Indeks mana yang membantu daftar perjalanan pribadi?

**Answer** — The Trip user ID index supports the owner predicate. Its value depends on table size and selectivity.

**Penjelasan** — Perlu melihat rencana kueri. Tabel kecil mungkin dipindai langsung.

**Rujukan** — `prisma/schema.prisma`

**Follow-up** — Would a composite index help sorting?

### 17. What does the browser suite verify?

**Arti** — Apa yang diperiksa oleh pengujian browser?

**Answer** — It checks five viewport sizes, image decoding, search recovery and map markers. A separate API scenario checks ownership and authentication.

**Penjelasan** — Pengujian marker belum membuktikan setiap tile eksternal tersedia.

**Rujukan** — `tests/app.spec.ts`

**Follow-up** — Which accessibility check would you add?

### 18. How would you diagnose an empty catalog?

**Arti** — Bagaimana melacak katalog kosong?

**Answer** — I would inspect the catalog response before checking filters, database migrations and seed logs.

**Penjelasan** — Bedakan API gagal, data kosong dan semua tempat tersaring oleh batas harga.

**Rujukan** — `prisma/seed.ts`

**Follow-up** — How does a repeated seed treat existing places?

### 19. How can a team reproduce the project?

**Arti** — Bagaimana tim menjalankan ulang proyek?

**Answer** — Compose builds the app, waits for PostgreSQL and runs migrations. Demo accounts require explicit local settings.

**Penjelasan** — Konfigurasi contoh tidak berisi sandi. Volume mempertahankan data setelah kontainer dihentikan.

**Rujukan** — `compose.yaml`

**Follow-up** — How would you separate migration permissions?

### 20. What would you improve before launch?

**Arti** — Apa yang perlu diperbaiki sebelum rilis?

**Answer** — I would verify destination details, page the catalog on the server and add shared request limits and operational monitoring.

**Penjelasan** — Urutkan pekerjaan berdasarkan risiko bagi pengguna, lalu tentukan indikator yang bisa diukur.

**Rujukan** — `docs/DEPLOYMENT.md`

**Follow-up** — How would you measure rollout health?
