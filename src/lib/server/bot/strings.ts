/** Bot chat copy (uz / en / ru). Placeholders: {name}. HTML-safe values are escaped by the caller. */
export type Lang = "uz" | "en" | "ru";
export const LANGS: Lang[] = ["uz", "en", "ru"];
export const isLang = (v: unknown): v is Lang => LANGS.includes(v as Lang);

const T = {
  welcome: ["👋 <b>Salom, {name}!</b>\n\n<b>Developer Community</b> — dasturchilar jamiyati: savollar, maqolalar, kanallar va tadbirlar bir joyda.\n\nPastdagi menyudan boshlang 👇", "👋 <b>Hi {name}!</b>\n\n<b>Developer Community</b> — questions, articles, channels and events for developers, all in one place.\n\nStart from the menu below 👇", "👋 <b>Привет, {name}!</b>\n\n<b>Developer Community</b> — вопросы, статьи, каналы и события для разработчиков в одном месте.\n\nНачните с меню ниже 👇"],
  home: ["🏠 <b>Bosh menyu</b>", "🏠 <b>Home</b>", "🏠 <b>Главное меню</b>"],
  homeStats: ["🔔 Yangi: <b>{n}</b>  ·  ⭐ Obro': <b>{rep}</b>", "🔔 New: <b>{n}</b>  ·  ⭐ Reputation: <b>{rep}</b>", "🔔 Новых: <b>{n}</b>  ·  ⭐ Репутация: <b>{rep}</b>"],
  noProfile: ["Avval ilovani ochib profilni yarating 👇", "Open the app first and create your profile 👇", "Сначала откройте приложение и создайте профиль 👇"],
  // buttons
  bApp: ["🚀 Ilovani ochish", "🚀 Open app", "🚀 Открыть приложение"],
  bFeed: ["📰 Lenta", "📰 Feed", "📰 Лента"],
  bChannels: ["#️⃣ Kanallar", "#️⃣ Channels", "#️⃣ Каналы"],
  bEvents: ["📅 Tadbirlar", "📅 Events", "📅 События"],
  bNearby: ["📍 Yaqin", "📍 Nearby", "📍 Рядом"],
  bProfile: ["👤 Profil", "👤 Profile", "👤 Профиль"],
  bSettings: ["⚙️ Sozlamalar", "⚙️ Settings", "⚙️ Настройки"],
  bAlerts: ["🔔 Bildirishnomalar", "🔔 Alerts", "🔔 Уведомления"],
  bHelp: ["❓ Yordam", "❓ Help", "❓ Справка"],
  bMenu: ["‹ Menyu", "‹ Menu", "‹ Меню"],
  bOpen: ["↗ Ilovada ochish", "↗ Open in app", "↗ Открыть в приложении"],
  bJoin: ["➕ Qo'shilish", "➕ Join", "➕ Вступить"],
  bJoined: ["✓ A'zo", "✓ Joined", "✓ Участник"],
  bGoing: ["🙋 Boraman", "🙋 I'm going", "🙋 Пойду"],
  bGoingYes: ["✅ Borasiz", "✅ You're going", "✅ Вы идёте"],
  bReadAll: ["✓ Hammasini o'qilgan deb belgilash", "✓ Mark all as read", "✓ Отметить всё прочитанным"],
  bRefresh: ["🔄 Yangilash", "🔄 Refresh", "🔄 Обновить"],
  bShareContact: ["📱 Raqamni ulashish", "📱 Share my number", "📱 Поделиться номером"],
  bShareLocation: ["📍 Joylashuvni ulashish", "📍 Share my location", "📍 Поделиться геолокацией"],
  bCancel: ["Bekor qilish", "Cancel", "Отмена"],
  // feed
  feedEmpty: ["📰 Hozircha postlar yo'q. Birinchi bo'ling — ilovada post yozing!", "📰 No posts yet. Be the first — write one in the app!", "📰 Пока нет постов. Будьте первым — напишите в приложении!"],
  feedMeta: ["{author} · #{channel} · {ago}", "{author} · #{channel} · {ago}", "{author} · #{channel} · {ago}"],
  solved: ["✅ Yechilgan", "✅ Solved", "✅ Решён"],
  // channels
  channelsHead: ["#️⃣ <b>Kanallar</b>\nA'zo bo'lish uchun bosing:", "#️⃣ <b>Channels</b>\nTap to join or leave:", "#️⃣ <b>Каналы</b>\nНажмите, чтобы вступить или выйти:"],
  // events
  eventsHead: ["📅 <b>Yaqin tadbirlar</b>", "📅 <b>Upcoming events</b>", "📅 <b>Ближайшие события</b>"],
  eventsNone: ["📅 Hozircha tadbirlar yo'q.", "📅 No upcoming events yet.", "📅 Пока нет событий."],
  eventLine: ["<b>{title}</b>\n📍 {place}  ·  🕒 {date}  ·  👥 {n}", "<b>{title}</b>\n📍 {place}  ·  🕒 {date}  ·  👥 {n}", "<b>{title}</b>\n📍 {place}  ·  🕒 {date}  ·  👥 {n}"],
  rsvpOn: ["Siz borasiz ✅", "You're going ✅", "Вы идёте ✅"],
  rsvpOff: ["Bekor qilindi", "Cancelled", "Отменено"],
  // nearby
  nearbyHead: ["📍 <b>Yaqin atrofdagi dasturchilar</b>", "📍 <b>Developers near you</b>", "📍 <b>Разработчики рядом</b>"],
  nearbyNone: ["📍 Hozircha hech kim yo'q.\nJoylashuvingizni ulashing va do'stlarni taklif qiling.", "📍 Nobody nearby yet.\nShare your location and invite friends.", "📍 Пока никого рядом.\nПоделитесь геолокацией и пригласите друзей."],
  nearbyNoLoc: ["📍 Yaqin atrofdagilarni topish uchun avval joylashuvingizni ulashing.", "📍 Share your location first to find people nearby.", "📍 Сначала поделитесь геолокацией, чтобы найти людей рядом."],
  // profile
  profile: ["👤 <b>{name}</b>{username}\n{role}\n\n⭐ Obro': <b>{rep}</b>\n✍️ Postlar: <b>{posts}</b>  ·  💬 Izohlar: <b>{comments}</b>\n👥 Kuzatuvchilar: <b>{followers}</b>  ·  Kuzatilmoqda: <b>{following}</b>\n#️⃣ Kanallar: <b>{channels}</b>", "👤 <b>{name}</b>{username}\n{role}\n\n⭐ Reputation: <b>{rep}</b>\n✍️ Posts: <b>{posts}</b>  ·  💬 Comments: <b>{comments}</b>\n👥 Followers: <b>{followers}</b>  ·  Following: <b>{following}</b>\n#️⃣ Channels: <b>{channels}</b>", "👤 <b>{name}</b>{username}\n{role}\n\n⭐ Репутация: <b>{rep}</b>\n✍️ Посты: <b>{posts}</b>  ·  💬 Комментарии: <b>{comments}</b>\n👥 Подписчики: <b>{followers}</b>  ·  Подписки: <b>{following}</b>\n#️⃣ Каналы: <b>{channels}</b>"],
  // alerts
  alertsHead: ["🔔 <b>Bildirishnomalar</b>", "🔔 <b>Alerts</b>", "🔔 <b>Уведомления</b>"],
  alertsNone: ["🔔 Hammasi o'qilgan. Yangi narsa yo'q 🎉", "🔔 All caught up. Nothing new 🎉", "🔔 Всё прочитано. Нового нет 🎉"],
  nStoryReply: ["💬 <b>{name}</b> storyingizga javob yozdi:", "💬 <b>{name}</b> replied to your story:", "💬 <b>{name}</b> ответил(а) на вашу историю:"],
  nStoryLike: ["❤️ <b>{name}</b> storyingizni yoqtirdi", "❤️ <b>{name}</b> liked your story", "❤️ <b>{name}</b> оценил(а) вашу историю"],
  bOpenProfile: ["👤 Profilni ochish", "👤 Open profile", "👤 Открыть профиль"],
  nLike: ["❤️ <b>{name}</b> postingizni yoqtirdi", "❤️ <b>{name}</b> liked your post", "❤️ <b>{name}</b> оценил(а) ваш пост"],
  nComment: ["💬 <b>{name}</b> izoh qoldirdi", "💬 <b>{name}</b> commented", "💬 <b>{name}</b> оставил(а) комментарий"],
  nFollow: ["👥 <b>{name}</b> sizni kuzata boshladi", "👥 <b>{name}</b> followed you", "👥 <b>{name}</b> подписался(лась) на вас"],
  nTip: ["⭐️ <b>{name}</b> sizga Telegram Stars yubordi — rahmat!", "⭐️ <b>{name}</b> sent you Telegram Stars as a thank-you", "⭐️ <b>{name}</b> отправил(а) вам Telegram Stars в благодарность"],
  nSolved: ["✅ <b>{name}</b> javobingizni yechim deb belgiladi", "✅ <b>{name}</b> marked your answer as the solution", "✅ <b>{name}</b> отметил(а) ваш ответ как решение"],
  // settings
  settingsHead: ["⚙️ <b>Sozlamalar</b>", "⚙️ <b>Settings</b>", "⚙️ <b>Настройки</b>"],
  setLine: ["🌐 Til: <b>{lang}</b>\n🔔 Bot xabarlari: <b>{notify}</b>\n📱 Raqam: <b>{phone}</b>\n📍 Joylashuv: <b>{loc}</b>\n👁 Masofani ko'rsatish: <b>{share}</b>", "🌐 Language: <b>{lang}</b>\n🔔 Bot messages: <b>{notify}</b>\n📱 Phone: <b>{phone}</b>\n📍 Location: <b>{loc}</b>\n👁 Show distance: <b>{share}</b>", "🌐 Язык: <b>{lang}</b>\n🔔 Сообщения бота: <b>{notify}</b>\n📱 Телефон: <b>{phone}</b>\n📍 Геолокация: <b>{loc}</b>\n👁 Показывать расстояние: <b>{share}</b>"],
  on: ["yoqilgan", "on", "вкл"], off: ["o'chiq", "off", "выкл"], notSet: ["ulanmagan", "not linked", "не привязан"], set: ["saqlangan", "saved", "сохранена"],
  bNotifyOn: ["🔔 Xabarlarni o'chirish", "🔔 Turn messages off", "🔔 Выключить сообщения"],
  bNotifyOff: ["🔕 Xabarlarni yoqish", "🔕 Turn messages on", "🔕 Включить сообщения"],
  bShareOn: ["👁 Masofani yashirish", "👁 Hide my distance", "👁 Скрыть расстояние"],
  bShareOff: ["👁 Masofani ko'rsatish", "👁 Show my distance", "👁 Показывать расстояние"],
  bPhone: ["📱 Raqamni ulash", "📱 Link my number", "📱 Привязать номер"],
  bLocation: ["📍 Joylashuvni yangilash", "📍 Update location", "📍 Обновить геолокацию"],
  phoneAsk: ["📱 Telegram raqamingizni profilga ulash uchun pastdagi tugmani bosing. Raqam boshqalarga <b>ko'rsatilmaydi</b>.", "📱 Tap the button below to link your Telegram number. It is <b>never shown</b> to other people.", "📱 Нажмите кнопку ниже, чтобы привязать номер Telegram. Другим он <b>не показывается</b>."],
  locationAsk: ["📍 Yaqin atrofdagi dasturchilarni topish uchun joylashuvingizni yuboring. Faqat ~1 km aniqlikda saqlanadi.", "📍 Send your location to find developers nearby. Only ~1 km precision is stored.", "📍 Отправьте геолокацию, чтобы находить разработчиков рядом. Хранится с точностью ~1 км."],
  phoneSaved: ["✅ Raqam ulandi: <b>{phone}</b>", "✅ Number linked: <b>{phone}</b>", "✅ Номер привязан: <b>{phone}</b>"],
  mediaSaved: ["📎 <b>Saqlandi.</b> Post yozayotganda <b>Media</b> bo'limidan biriktiring.", "📎 <b>Saved.</b> Attach it from the <b>Media</b> section when you write a post.", "📎 <b>Сохранено.</b> Прикрепите его в разделе <b>Медиа</b> при создании поста."],
  mediaBig: ["Fayl juda katta. 20 MB gacha yuboring.", "That file is too large. Send one up to 20 MB.", "Файл слишком большой. Отправьте до 20 МБ."],
  phoneOther: ["Bu boshqa odamning kontakti. Faqat o'zingiznikini yuboring.", "That is someone else's contact. Please share your own.", "Это чужой контакт. Отправьте свой."],
  locationSaved: ["✅ Joylashuv saqlandi. Sozlamalardan masofani ko'rsatishni yoqishingiz mumkin.", "✅ Location saved. You can turn on distance sharing in Settings.", "✅ Геолокация сохранена. Показ расстояния можно включить в настройках."],
  // help
  help: ["❓ <b>Yordam</b>\n\n/start — bosh menyu\n/app — ilovani ochish\n/feed — lenta\n/channels — kanallar\n/events — tadbirlar\n/nearby — yaqin atrofdagilar\n/profile — profil\n/notifications — bildirishnomalar\n/settings — sozlamalar\n\n💡 Istalgan chatda <code>@{bot} so'z</code> deb yozib, postni ulashing.", "❓ <b>Help</b>\n\n/start — main menu\n/app — open the app\n/feed — feed\n/channels — channels\n/events — events\n/nearby — people nearby\n/profile — profile\n/notifications — alerts\n/settings — settings\n\n💡 In any chat type <code>@{bot} keyword</code> to share a post.", "❓ <b>Справка</b>\n\n/start — главное меню\n/app — открыть приложение\n/feed — лента\n/channels — каналы\n/events — события\n/nearby — рядом\n/profile — профиль\n/notifications — уведомления\n/settings — настройки\n\n💡 В любом чате напишите <code>@{bot} слово</code>, чтобы поделиться постом."],
  postGone: ["Bu topilmadi.", "That could not be found.", "Это не найдено."],
  push: ["🔔 <b>{text}</b>", "🔔 <b>{text}</b>", "🔔 <b>{text}</b>"],
} as const;

export type SKey = keyof typeof T;
export const s = (lang: Lang, key: SKey, vars?: Record<string, string | number>) => {
  const i = LANGS.indexOf(lang);
  let out: string = T[key][i < 0 ? 1 : i];
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.replaceAll(`{${k}}`, String(v));
  return out;
};
/** All localised variants of one string (used to match reply-keyboard taps). */
export const allOf = (key: SKey): string[] => [...T[key]];
