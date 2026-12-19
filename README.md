# Burning Star Studio — вэбсайт

## Файлын бүтэц
| Файл | Юу вэ |
|---|---|
| `index.html` | Сайт өөрөө (Нүүр, Тоглоомууд, Бидний тухай, Ажлын байр) |
| `content/games.json` | Тоглоомуудын мэдээлэл — админаас засна |
| `content/about.json` | «Бидний тухай» текст — админаас засна |
| `content/jobs.json` | Ажлын зарууд — админаас засна |
| `admin/` | Админ хэсэг (Decap CMS) — `сайт/admin` хаягаар орно |
| `assets/` | Лого болон админаас оруулсан зургууд (`assets/uploads`) |

## 1. Netlify дээр сайтаа нээх
1. netlify.com руу GitHub бүртгэлээрээ нэвтэрнэ.
2. **Add new site → Import an existing project → GitHub** гээд энэ repo-г сонгоно.
3. Build command хоосон, Publish directory `.` үлдээгээд **Deploy** дарна.
4. Хэдхэн секундэд `нэр.netlify.app` хаягтай сайт нээгдэнэ.

## 2. Админ эрх тохируулах
1. Netlify дээр сайтаа сонгоод **Site configuration → Identity → Enable Identity**.
2. **Registration** → **Invite only** болгоно (бусад хүн бүртгүүлж чадахгүй).
3. **Services → Git Gateway → Enable Git Gateway**.
4. **Identity** таб → **Invite users** → өөрийн и-мэйлийг оруулна.
5. И-мэйлээр ирсэн холбоосыг дарж нууц үгээ үүсгэнэ.
6. `сайтынхаа хаяг/admin` руу орж нэвтэрнэ. Тоглоом нэмэх, засах → **Publish** дарахад сайт 1–2 минутад шинэчлэгдэнэ.

## 3. Анкет хүлээн авах
1. Netlify → **Forms** → **Enable form detection** дараад сайтаа дахин deploy хийнэ.
2. **Forms → apply → Form notifications → Email notification** — анкет бүр таны и-мэйлд ирнэ.

## 4. Домэйн холбох
1. Домэйнээ (жишээ нь burningstar.mn) худалдаж авна.
2. Netlify → **Domain management → Add a domain** гээд зааврын дагуу DNS-ээ тохируулна. HTTPS автоматаар идэвхжинэ.

## 5. Google дээр гаргах
1. search.google.com/search-console → **Add property** → домэйнээ оруулж баталгаажуулна.
2. **URL inspection** → нүүр хуудсаа оруулаад **Request indexing**.

## Засварлах
- **Өөрөө:** `сайт/admin` — тоглоом, бидний тухай, ажлын байр.
- **Claude-аар:** GitHub-аа Claude-тэй холбосон чатанд юу өөрчлөхийг хэлэхэд repo-д шууд оруулна; Netlify сайтыг автоматаар шинэчилнэ.
- Холбоо барих хаяг (`jobs@`, `hello@`, сошиал) `index.html` доторх түр бичвэрүүдийг жинхэнэ хаягаар солих хэрэгтэй.
