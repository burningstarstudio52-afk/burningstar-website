# Burning Star Studio — вэбсайт

Сайт: Cloudflare Pages (GitHub-ээс автоматаар шинэчлэгдэнэ) · Нэвтрэх, сэтгэгдэл, анкет, агуулга: Firebase (үнэгүй Spark багц).

## Файлууд
| Файл | Юу вэ |
|---|---|
| `index.html` | Сайт (Нүүр, Тоглоомууд, Бидний тухай, Ажлын байр, Гишүүд) |
| `admin/index.html` | Админ хэсэг — `сайт/admin` (зөвхөн `js/firebase-config.js` дахь админ и-мэйл) |
| `js/firebase-config.js` | Firebase тохиргоо ба админ и-мэйлүүд |
| `js/fb.js` | Firebase Auth + Firestore холболт |
| `firestore.rules` | Мэдээллийн сангийн хамгаалалт — Firebase console › Firestore › Rules-д хуулна |
| `content/*.json` | Анхны агуулга (админаас анх «Хадгалах» дарахад мэдээллийн санд хуулагдана) |
| `assets/` | Лого, зураг, трэйлер |

## Мэдээллийн сан (Firestore)
- `site/content` — тоглоом, бидний тухай, ажлын байр (бүгд уншина, админ бичнэ)
- `site/members` — гишүүдийн мэдээ (нэвтэрсэн хүн уншина)
- `comments` — тоглоомын сэтгэгдэл
- `subscribers` — мэдээ авагчид
- `applications` — ажлын анкет (зөвхөн админ уншина)

## Админ нэмэх
`js/firebase-config.js` доторх `ADMIN_EMAILS` болон `firestore.rules` доторх жагсаалтад и-мэйл нэмээд Rules-ийг Firebase console-д дахин нийтэлнэ.
