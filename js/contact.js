// Feedback / donation / partnership forms built on the same form renderer.
const opt = (pairs) => pairs.map(([m, e]) => m + ' | ' + e).join('\n');
const name = (req) => ({ id: 'name', type: 'text', label: 'Нэр', label_en: 'Name', required: req, half: true });
const email = (req) => ({ id: 'email', type: 'email', label: 'И-мэйл', label_en: 'Email', required: req, half: true, placeholder: req ? null : 'Хариу авах бол', placeholder_en: req ? null : 'If you want a reply' });

export const CONTACT = {
  feedback: {
    card: { mn: ['Санал, гомдол', 'Сайт эсвэл тоглоомын талаарх санал, гомдол, алдааг бидэнд хэлээрэй.'], en: ['Feedback', 'Tell us your ideas, complaints or bugs about our site or games.'] },
    title: { mn: 'САНАЛ, ГОМДОЛ', en: 'FEEDBACK' },
    intro: { mn: 'Таны санал бидэнд маш чухал. Нэрээ бичихгүй байж болно.', en: 'Your feedback matters to us. You may stay anonymous.' },
    thanks: { mn: 'Таны саналыг хүлээн авлаа. Баярлалаа!', en: 'We received your feedback. Thank you!' },
    send: { mn: 'Илгээх', en: 'Send' }, again: { mn: 'Дахин бичих', en: 'Write another' },
    fields: [
      { id: 's1', type: 'section', label: 'Таны санал', label_en: 'Your message' },
      { id: 'type', type: 'radio', label: 'Төрөл', label_en: 'Type', required: true, options: opt([['Санал', 'Suggestion'], ['Гомдол', 'Complaint'], ['Алдаа мэдэгдэх', 'Bug report'], ['Бусад', 'Other']]) },
      { id: 'about', type: 'radio', label: 'Юуны талаар?', label_en: 'About what?', options: opt([['MISHEEL тоглоом', 'MISHEEL game'], ['Вэбсайт', 'Website'], ['Студи', 'The studio'], ['Бусад', 'Other']]) },
      { id: 'message', type: 'textarea', label: 'Дэлгэрэнгүй бичнэ үү', label_en: 'Please describe', required: true },
      { id: 's2', type: 'section', label: 'Холбоо барих (заавал биш)', label_en: 'Contact (optional)' },
      name(false), email(false),
    ],
  },
  donate: {
    card: { mn: ['Хандив өгөх', 'Манай студийг дэмжиж, тоглоом бүтээхэд маань туслаарай.'], en: ['Support us', 'Help our studio keep making games.'] },
    title: { mn: 'ХАНДИВ ӨГӨХ', en: 'SUPPORT THE STUDIO' },
    intro: { mn: 'Таны дэмжлэг бидэнд шинэ тоглоом бүтээх хүч өгнө. Хандив өгсөн бол доорх хэсгээр бидэнд мэдэгдээрэй.', en: 'Your support helps us make new games. If you donated, let us know below.' },
    thanks: { mn: 'Таны дэмжлэгт чин сэтгэлээсээ баярлалаа!', en: 'Thank you so much for your support!' },
    send: { mn: 'Мэдэгдэх', en: 'Let us know' }, again: { mn: 'Дахин бичих', en: 'Write again' },
    fields: [
      { id: 's1', type: 'section', label: 'Хандив өгснөө мэдэгдэх', label_en: 'Tell us about your donation' },
      name(false),
      { id: 'amount', type: 'text', label: 'Дүн (заавал биш)', label_en: 'Amount (optional)', half: true },
      { id: 'public', type: 'radio', label: 'Нэрийг тань талархлын жагсаалтад оруулах уу?', label_en: 'May we thank you publicly?', options: opt([['Тийм', 'Yes'], ['Үгүй, нэрээ нууна', 'No, keep me anonymous']]) },
      { id: 'message', type: 'textarea', label: 'Бидэнд хэлэх үг', label_en: 'Message for us' },
      email(false),
    ],
  },
  partner: {
    card: { mn: ['Хамтран ажиллах', 'Хамтран ажиллах, ивээн тэтгэх, дэмжин ажиллах санал.'], en: ['Partner with us', 'Collaboration, sponsorship and support proposals.'] },
    title: { mn: 'ХАМТРАН АЖИЛЛАХ САНАЛ', en: 'PARTNERSHIP PROPOSAL' },
    intro: { mn: 'Хамтран ажиллах санал байвал доорх маягтыг бөглөнө үү. Бид тантай эргэн холбогдоно.', en: 'Have a proposal? Fill in the form and we will get back to you.' },
    thanks: { mn: 'Таны саналыг хүлээн авлаа. Удахгүй холбогдоно.', en: 'We received your proposal and will be in touch soon.' },
    send: { mn: 'Санал илгээх', en: 'Send proposal' }, again: { mn: 'Шинэ санал бичих', en: 'Send another' },
    fields: [
      { id: 's1', type: 'section', label: 'Таны тухай', label_en: 'About you' },
      { id: 'name', type: 'text', label: 'Нэр / Байгууллагын нэр', label_en: 'Name / Organization', required: true },
      { id: 'kind', type: 'radio', label: 'Та хэн бэ?', label_en: 'You are', required: true, options: opt([['Хувь хүн', 'Individual'], ['Компани, байгууллага', 'Company / organization'], ['Хэвлэл мэдээлэл', 'Media'], ['Бусад', 'Other']]) },
      email(true), { id: 'phone', type: 'tel', label: 'Утас', label_en: 'Phone', half: true },
      { id: 'link', type: 'text', label: 'Вэбсайт / сошиал хаяг', label_en: 'Website / social', placeholder: 'https://' },
      { id: 's2', type: 'section', label: 'Санал', label_en: 'Proposal' },
      { id: 'type', type: 'checkbox', label: 'Хамтын ажиллагааны төрөл', label_en: 'Type of collaboration', required: true, options: opt([['Хамтран бүтээх', 'Co-development'], ['Ивээн тэтгэх, санхүүжүүлэх', 'Sponsorship / funding'], ['Сурталчилгаа, медиа', 'Promotion / media'], ['Арга хэмжээ, тэмцээн', 'Events / competitions'], ['Сайн дурын дэмжлэг', 'Volunteer support']]), other: true },
      { id: 'message', type: 'textarea', label: 'Саналаа дэлгэрэнгүй бичнэ үү', label_en: 'Describe your proposal', required: true },
    ],
  },
};
