"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";

import raw from "@/lib/translations.json";

import additional from "./additional-translations.json";
import persian from "./fa.json";

export const languages = ["ru", "en", "tr", "fa"] as const;
export type Lang = typeof languages[number];

type Entry = { en: string; tr: string };

const dictionary = raw as Record<string, Entry>;

/**
 * Hand-written corrections for short UI terms where a machine translation
 * without context picks the wrong meaning (e.g. "Снять" → "Remove").
 */
const overrides: Record<string, Entry> = {
  "Ниже рынка": {en:"Below market",tr:"Piyasanın altında"},
  "Выше рынка": {en:"Above market",tr:"Piyasanın üstünde"},
  "Для сравнения цен укажите город и характеристики объявления.": {en:"Enter the city and listing details to compare prices.",tr:"Fiyatları karşılaştırmak için şehir ve ilan bilgilerini girin."},
  "Пример расчёта": {en:"Sample calculation",tr:"Örnek hesaplama"},
  "Посмотреть пример": {en:"View example",tr:"Örneği gör"},
  "Подвигайте ползунок": {en:"Move the slider",tr:"Kaydırıcıyı hareket ettirin"},
  "Цена и единица расчёта.": {en:"Price and unit.",tr:"Fiyat ve birim."},
  "Сумма вне допустимого диапазона.": {en:"Amount outside the allowed range.",tr:"Tutar izin verilen aralığın dışında."},
  "Базовые цены тарифов указаны в USD. Пересчёт в другие валюты ориентировочный.": {en:"Plan prices are based on USD. Converted amounts are estimates.",tr:"Plan fiyatları USD bazındadır. Diğer para birimlerindeki tutarlar yaklaşık değerlerdir."},
  "Введите положительную сумму с точностью до двух знаков после запятой.": {en:"Enter a positive amount with up to two decimal places.",tr:"En fazla iki ondalık basamaklı pozitif bir tutar girin."},
  "Сумма после округления": {en:"Rounded amount",tr:"Yuvarlanmış tutar"},
  "Ожидает подтверждения": {"en": "Awaiting confirmation", "tr": "Onay bekliyor"},
  "Запись подтверждена": {"en": "Booking confirmed", "tr": "Randevu onaylandı"},
  "Заявка отклонена": {"en": "Request declined", "tr": "Talep reddedildi"},
  "Запись отменена": {"en": "Booking cancelled", "tr": "Randevu iptal edildi"},
  "Время заявки истекло": {"en": "Request expired", "tr": "Talebin süresi doldu"},
  "Записаться на услугу": {"en": "Request a booking", "tr": "Randevu al"},
  "Выберите дату и время в будущем.": {"en": "Choose a future date and time.", "tr": "Gelecekte bir tarih ve saat seçin."},
  "Вы уже записаны на это время.": {"en": "You already requested this time.", "tr": "Bu saat için zaten talebiniz var."},
  "Время занято. Выберите другое.": {"en": "This time is booked. Choose another.", "tr": "Bu saat dolu. Başka bir saat seçin."},
  "Не удалось отправить заявку. Проверьте записи в кабинете.": {"en": "Could not submit the request. Check your bookings.", "tr": "Talep gönderilemedi. Randevularınızı kontrol edin."},
  "Заявка отправлена. Статус можно проверить в кабинете заказчика.": {"en": "Request sent. Check the status in your client account.", "tr": "Talep gönderildi. Durumu müşteri hesabınızdan takip edin."},
  "Дата и время": {"en": "Date and time", "tr": "Tarih ve saat"},
  "Ваш часовой пояс": {"en": "Your time zone", "tr": "Saat diliminiz"},
  "Отправить заявку": {"en": "Send request", "tr": "Talep gönder"},
  "Отклонить заявку?": {"en": "Decline this request?", "tr": "Talep reddedilsin mi?"},
  "Список записей": {en:"Appointments",tr:"Randevu listesi"},
  "Да, отменить": {en:"Yes, cancel",tr:"Evet, iptal et"},
  "Оставить запись": {en:"Keep appointment",tr:"Randevuyu koru"},
  "Отменить запись?": {"en": "Cancel this booking?", "tr": "Randevu iptal edilsin mi?"},
  "На это время уже подтверждена другая запись.": {"en": "Another booking is already confirmed at this time.", "tr": "Bu saat için başka bir randevu onaylanmış."},
  "Не удалось изменить запись. Проверьте её статус.": {"en": "Could not update the booking. Check its status.", "tr": "Randevu güncellenemedi. Durumunu kontrol edin."},
  "Записи клиентов": {"en": "Client bookings", "tr": "Müşteri randevuları"},
  "Мои записи на услуги": {"en": "My bookings", "tr": "Randevularım"},
  "Обновить записи": {"en": "Refresh bookings", "tr": "Randevuları yenile"},
  "Не удалось загрузить записи. Повторить": {"en": "Could not load bookings. Retry", "tr": "Randevular yüklenemedi. Tekrar dene"},
  "Загружаем записи…": {"en": "Loading bookings…", "tr": "Randevular yükleniyor…"},
  "Предстоящие": {"en": "Upcoming", "tr": "Yaklaşan"},
  "Ожидают подтверждения": {"en": "Pending", "tr": "Onay bekleyen"},
  "Подтверждены": {"en": "Confirmed", "tr": "Onaylanan"},
  "История": {"en": "History", "tr": "Geçmiş"},
  "История пуста": {"en": "No past bookings", "tr": "Geçmiş randevu yok"},
  "Пока нет записей": {"en": "No bookings yet", "tr": "Henüz randevu yok"},
  "Пока нет бронирований": {"en": "No bookings yet", "tr": "Henüz randevu yok"},
  "Подтвердить": {"en": "Confirm", "tr": "Onayla"},
  "Отклонить": {"en": "Decline", "tr": "Reddet"},
  "Отменить запись": {"en": "Cancel booking", "tr": "Randevuyu iptal et"},
  "Занято": {en:"Booked",tr:"Dolu"},
  "Изменения будут видны клиенту. Сохранить?": {en:"The client will see the changes. Save?",tr:"Müşteri değişiklikleri görecek. Kaydedilsin mi?"},
  "Записать клиента": {"en": "Book a client", "tr": "Randevu oluştur"},
  "Новая запись": {"en": "New appointment", "tr": "Yeni randevu"},
  "Изменить запись": {"en": "Edit appointment", "tr": "Randevuyu düzenle"},
  "Клиент": {"en": "Client", "tr": "Müşteri"},
  "Ввести имя вручную": {"en": "Enter name manually", "tr": "Adı elle gir"},
  "Имя клиента": {"en": "Client name", "tr": "Müşteri adı"},
  "Не удалось загрузить контакты. Доступен ввод вручную.": {"en": "Could not load contacts. Enter a name manually.", "tr": "Kişiler yüklenemedi. Adı elle girin."},
  "Запись появится и в кабинете клиента.": {"en": "This appointment will also appear in the client's account.", "tr": "Randevu müşterinin hesabında da görünecek."},
  "Без привязки к аккаунту. Запись видна только вам.": {"en": "No linked account. Only you can see this appointment.", "tr": "Hesap bağlı değil. Randevuyu yalnızca siz görebilirsiniz."},
  "Мои услуги": {"en": "My services", "tr": "Hizmetlerim"},
  "Своя услуга": {"en": "Custom service", "tr": "Özel hizmet"},
  "Название услуги": {"en": "Service name", "tr": "Hizmet adı"},
  "Дата": {"en": "Date", "tr": "Tarih"},
  "Время начала": {"en": "Start time", "tr": "Başlangıç saati"},
  "Длительность, мин": {"en": "Duration, min", "tr": "Süre, dk"},
  "Стоимость за всю запись": {"en": "Total price", "tr": "Toplam ücret"},
  "Сохранить запись": {"en": "Save appointment", "tr": "Randevuyu kaydet"},
  "Запись добавлена": {"en": "Appointment added", "tr": "Randevu eklendi"},
  "Запись обновлена": {"en": "Appointment updated", "tr": "Randevu güncellendi"},
  "Проверьте имя, услугу, длительность и стоимость.": {"en": "Check the name, service, duration and price.", "tr": "Adı, hizmeti, süreyi ve ücreti kontrol edin."},
  "Не удалось сохранить запись. Проверьте расписание и повторите.": {"en": "Could not save. Check the schedule and retry.", "tr": "Kaydedilemedi. Takvimi kontrol edip tekrar deneyin."},
  "Согласованная стоимость": {"en": "Agreed price", "tr": "Anlaşılan ücret"},
  "Без аккаунта": {"en": "Unlinked", "tr": "Hesap bağlı değil"},
  "60 мин": {"en": "60 min", "tr": "60 dk"},
  "мин": {"en": "min", "tr": "dk"},
  "до": {"en": "until", "tr": "kadar"},
  "Похожие объявления": { en: "Similar listings", tr: "Benzer ilanlar" },
  "Сравнение цен": {"en": "Price comparison", "tr": "Fiyat karşılaştırması"},
  "Сравниваем цены…": {"en": "Comparing prices…", "tr": "Fiyatlar karşılaştırılıyor…"},
  "Минимум": {"en": "Minimum", "tr": "En düşük"},
  "Максимум": {"en": "Maximum", "tr": "En yüksek"},
  "Средняя": {"en": "Average", "tr": "Ortalama"},
  "На уровне рынка": {en:"At market price",tr:"Piyasa seviyesinde"},
  "Цена объявления": {en:"Asking price",tr:"İlan fiyatı"},
  "Рынок": {en:"Market",tr:"Piyasa"},
  "Ниже": {en:"Below",tr:"Altında"},
  "Выше": {en:"Above",tr:"Üstünde"},
  "Рынок — средняя цена похожих объявлений на Donely": {en:"Market price is the average of similar listings on Donely",tr:"Piyasa fiyatı Donely’deki benzer ilanların ortalamasıdır"},
  "Для сравнения нужна цена в объявлении.": {"en": "Add a price to compare listings.", "tr": "Karşılaştırma için ilan fiyatı gerekli."},
  "Пока мало похожих объявлений в этом городе.": {"en": "Too few similar listings in this city.", "tr": "Bu şehirde henüz yeterli benzer ilan yok."},
  "Не удалось сравнить цены. Повторить": {"en": "Could not compare prices. Retry", "tr": "Fiyatlar karşılaştırılamadı. Tekrar dene"},
  "Оставить отзыв": {"en": "Write a review", "tr": "Yorum yaz"},
  "Опубликовать отзыв": {"en": "Post review", "tr": "Yorumu yayınla"},
  "Изменить отзыв": {"en": "Edit review", "tr": "Yorumu düzenle"},
  "Обновить отзыв": {"en": "Update review", "tr": "Yorumu güncelle"},
  "Удалить отзыв": {"en": "Delete review", "tr": "Yorumu sil"},
  "Читать отзывы": {"en": "Read reviews", "tr": "Yorumları oku"},
  "Это ваше объявление. Оставить отзыв могут другие пользователи.": {"en": "This is your listing. Other users can review it.", "tr": "Bu sizin ilanınız. Diğer kullanıcılar yorum yazabilir."},
  "Оцените общение с автором": {"en": "Rate your interaction with the advertiser", "tr": "İlan sahibiyle iletişiminizi değerlendirin"},
  "Как прошло общение?": {"en": "How did it go?", "tr": "İletişim nasıldı?"},
  "Текст отзыва": {"en": "Review text", "tr": "Yorum metni"},
  "Выберите объявление": {"en": "Choose a listing", "tr": "İlan seçin"},
  "Отзывы · пока нет оценок": {"en": "Reviews · no ratings yet", "tr": "Yorumlar · henüz puan yok"},
  "Отзыв опубликован": {"en": "Review posted", "tr": "Yorum yayınlandı"},
  "Отзыв удалён": {"en": "Review deleted", "tr": "Yorum silindi"},
  "Избранное": { en: "Favorites", tr: "Favoriler" },
  "Нажмите на сердце в объявлении, чтобы сохранить его.": { en: "Tap the heart on a listing to save it.", tr: "İlanı kaydetmek için kalbe dokunun." },
  "Не удалось загрузить избранное": { en: "Couldn't load favorites", tr: "Favoriler yüklenemedi" },
  "Убрать из избранного": { en: "Remove from favorites", tr: "Favorilerden kaldır" },
  "Не удалось убрать из избранного": { en: "Couldn't remove from favorites", tr: "Favorilerden kaldırılamadı" },
  "Поиск": { en: "Search", tr: "Ara" },
  "Чаты": { en: "Chats", tr: "Sohbetler" },
  "Товары": { en: "Goods", tr: "Ürünler" },
  "Кабинет": { en: "Account", tr: "Hesap" },
  "Ссылка недействительна или устарела. Запросите новую.": {
    en: "This link is invalid or expired. Request a new one.",
    tr: "Bağlantı geçersiz veya süresi dolmuş. Yeni bağlantı isteyin.",
  },
  "Войдите с почтой, с которой вы публиковали объявления.": {
    en: "Sign in with the email you used to post your listings.",
    tr: "İlanlarınızı yayınladığınız e-posta adresiyle giriş yapın.",
  },
  "Мои объявления": { en: "My listings", tr: "İlanlarım" },
  "Сохранить изменения": { en: "Save changes", tr: "Değişiklikleri kaydet" },
  "Удалить": { en: "Delete", tr: "Sil" },
  "Редактировать": { en: "Edit", tr: "Düzenle" },
  "Редактирование объявления": { en: "Edit listing", tr: "İlanı düzenle" },
  "Редактировать автомобиль": { en: "Edit vehicle", tr: "Aracı düzenle" },
  "Редактировать объект": { en: "Edit property", tr: "Mülkü düzenle" },
  "Удаляем…": { en: "Deleting…", tr: "Siliniyor…" },
  "Загрузка объявлений…": { en: "Loading listings…", tr: "İlanlar yükleniyor…" },
  "Обновить": { en: "Refresh", tr: "Yenile" },
  "Не удалось загрузить объявления.": { en: "Could not load listings.", tr: "İlanlar yüklenemedi." },
  "Не удалось удалить объявление. Обновите список и попробуйте снова.": { en: "Could not delete listing. Refresh the list and try again.", tr: "İlan silinemedi. Listeyi yenileyip tekrar deneyin." },
  "Удалить объявление без возможности восстановления?": { en: "Permanently delete this listing?", tr: "Bu ilan kalıcı olarak silinsin mi?" },
  "Проверьте почту": { en: "Check your inbox", tr: "E-postanızı kontrol edin" },
  "Запрос принят. Для входа откройте ссылку в письме. Если письма нет, проверьте адрес и папку «Спам».": { en: "Request received. Open the link in the email to sign in. If the email is missing, check the address and your spam folder.", tr: "İstek alındı. Giriş yapmak için e-postadaki bağlantıyı açın. E-posta gelmediyse adresi ve spam klasörünü kontrol edin." },
  "Почтовый сервис пока не разрешает отправку на этот адрес.": { en: "The email service does not allow sending to this address yet.", tr: "E-posta hizmeti henüz bu adrese gönderime izin vermiyor." },
  "Лимит отправки писем исчерпан. Попробуйте позже.": { en: "Email limit reached. Try again later.", tr: "E-posta gönderme sınırına ulaşıldı. Daha sonra tekrar deneyin." },
  "Жильё": { en: "Housing", tr: "Konut" },
  "Авто": { en: "Cars", tr: "Araçlar" },
  "Недвижимость": { en: "Real estate", tr: "Emlak" },
  "Снять": { en: "Rent", tr: "Kiralık" },
  "Аренда": { en: "Rent", tr: "Kiralık" },
  "Купить": { en: "Buy", tr: "Satın al" },
  "Продать": { en: "Sell", tr: "Sat" },
  "Продажа": { en: "Sale", tr: "Satılık" },
  "Товар": { en: "Product", tr: "Ürün" },
  "Услуга": { en: "Service", tr: "Hizmet" },
  "Товары и услуги": { en: "Goods & services", tr: "Ürünler ve hizmetler" },
  "Тариф": { en: "Plan", tr: "Tarife" },
  "Тарифы и продвижение": { en: "Plans & promotion", tr: "Tarifeler ve tanıtım" },
  "Выложить": { en: "Post", tr: "İlan ver" },
  "Выложить объявление": { en: "Post an ad", tr: "İlan ver" },
  "Статистика": { en: "Statistics", tr: "İstatistik" },
  "Просмотры": { en: "Views", tr: "Görüntülenme" },
  "Контакты": { en: "Contacts", tr: "İletişim" },
  "Написать": { en: "Message", tr: "Mesaj yaz" },
  "Пожаловаться": { en: "Report", tr: "Şikayet et" },
  "Жалоба на объявление": { en: "Report listing", tr: "İlanı şikayet et" },
  "Что не так с этим объявлением?": {
    en: "What is wrong with this listing?",
    tr: "Bu ilanda sorun ne?",
  },
  "Спасибо, мы проверим объявление.": {
    en: "Thank you, we will review the listing.",
    tr: "Teşekkürler, ilanı inceleyeceğiz.",
  },
  "Мошенничество или обман": {
    en: "Fraud or scam",
    tr: "Dolandırıcılık veya aldatma",
  },
  "Запрещённый товар или услуга": {
    en: "Prohibited item or service",
    tr: "Yasak ürün veya hizmet",
  },
  "Спам или дубликат": { en: "Spam or duplicate", tr: "Spam veya kopya" },
  "Чужое фото или текст": {
    en: "Someone else's photo or text",
    tr: "Başkasının fotoğrafı veya metni",
  },
  "Другое": { en: "Other", tr: "Diğer" },
  "Проверка профиля": { en: "Profile verification", tr: "Profil doğrulama" },
  "Запросить проверку": { en: "Request verification", tr: "Doğrulama iste" },
  "Заявка отправлена — мы свяжемся с вами по e-mail.": {
    en: "Request sent — we will contact you by e-mail.",
    tr: "Talep gönderildi — sizinle e-posta ile iletişime geçeceğiz.",
  },
  "Документы": { en: "Documents", tr: "Belgeler" },
  "Условия использования": { en: "Terms of use", tr: "Kullanım koşulları" },
  "Конфиденциальность": { en: "Privacy", tr: "Gizlilik" },
  "Удалить аккаунт и все данные": {
    en: "Delete account and all data",
    tr: "Hesabı ve tüm verileri sil",
  },
  "Удалить навсегда": { en: "Delete permanently", tr: "Kalıcı olarak sil" },
  "Уведомления": { en: "Notifications", tr: "Bildirimler" },
  "Прочитать все": {
    en: "Mark all read",
    tr: "Tümünü okundu işaretle",
  },
  "Пока нет уведомлений": {
    en: "No notifications yet",
    tr: "Henüz bildirim yok",
  },
  "Понятно": { en: "Got it", tr: "Anladım" },
  "Подробнее": { en: "Learn more", tr: "Daha fazla" },
  "Мы используем только необходимые cookie — для входа и выбранного языка. Никакой рекламы и аналитики.":
    {
      en: "We only use essential cookies for sign-in and your chosen language. No ads, no analytics.",
      tr: "Yalnızca giriş ve seçtiğiniz dil için gerekli çerezleri kullanıyoruz. Reklam ve analiz yok.",
    },
  "Пока нет исполнителей": {
    en: "No providers yet",
    tr: "Henüz hizmet veren yok",
  },
  "Частный специалист": {
    en: "Independent provider",
    tr: "Bağımsız uzman",
  },
  "Автор объявления": { en: "Listing owner", tr: "İlan sahibi" },
  "Пользователь Donely": { en: "Donely user", tr: "Donely kullanıcısı" },
  "Диалог начат": { en: "Conversation started", tr: "Sohbet başladı" },
  "Вы": { en: "You", tr: "Siz" },
  "только что": { en: "just now", tr: "az önce" },
  "Все уведомления прочитаны": {
    en: "All notifications are read",
    tr: "Tüm bildirimler okundu",
  },
  "Непрочитанные": { en: "Unread", tr: "Okunmamış" },
  "Все": { en: "All", tr: "Tümü" },
  "Чтобы разместить первые объявления и познакомиться с Donely.": {
    en: "To post your first listings and get to know Donely.",
    tr: "İlk ilanlarınızı verin ve Donely'yi tanıyın.",
  },
  "Проверен": { en: "Verified", tr: "Doğrulanmış" },
  "Продавец": { en: "Seller", tr: "Satıcı" },
  "Срочный выезд": { en: "Urgent call-out", tr: "Acil çağrı" },
  "Срочная продажа": { en: "Urgent sale", tr: "Acil satış" },
  "Пока нет объявлений": { en: "No listings yet", tr: "Henüz ilan yok" },
  "Оплата пока не подключена": {
    en: "Payments are not enabled yet",
    tr: "Ödeme henüz etkin değil",
  },
  "Оплата недоступна": { en: "Payment unavailable", tr: "Ödeme kullanılamıyor" },
  "Оплата временно недоступна": {
    en: "Payments temporarily unavailable",
    tr: "Ödemeler geçici olarak kullanılamıyor",
  },
  "Скоро": { en: "Soon", tr: "Yakında" },
  "Всё из Business": { en: "Everything in Business", tr: "Business'taki her şey" },
  "Кабинет исполнителя": { en: "Provider account", tr: "Hizmet veren hesabı" },
  "Кабинет клиента": { en: "Customer account", tr: "Müşteri hesabı" },
  "Я исполнитель": { en: "I'm a provider", tr: "Hizmet verenim" },
  "Я заказчик": { en: "I'm a customer", tr: "Müşteriyim" },
  "Профиль исполнителя": { en: "Provider profile", tr: "Hizmet veren profili" },
  "Профиль заказчика": { en: "Customer profile", tr: "Müşteri profili" },
  "Бустинг объявления": { en: "Listing boost", tr: "İlan öne çıkarma" },
  "Продвижение объявления": {
    en: "Listing promotion",
    tr: "İlan tanıtımı",
  },
  "Способы оплаты настраиваются": {
    en: "Payment methods are being set up",
    tr: "Ödeme yöntemleri ayarlanıyor",
  },
  "Мастер на час": { en: "Handyman", tr: "Tamirci" },
  "Найдите исполнителя": { en: "Find a provider", tr: "Hizmet veren bulun" },
  "Найти исполнителя": { en: "Find a provider", tr: "Hizmet veren bul" },
  "Найти мастера": { en: "Find a provider", tr: "Hizmet veren bul" },
  "рядом": { en: "nearby", tr: "yakında" },
  "публикация за пару минут": {
    en: "post in a couple of minutes",
    tr: "birkaç dakikada yayınla",
  },
  "· публикация за пару минут": {
    en: "· post in a couple of minutes",
    tr: "· birkaç dakikada yayınla",
  },
  "Объявления, бронирования и диалоги": {
    en: "Listings, bookings and chats",
    tr: "İlanlar, rezervasyonlar ve sohbetler",
  },
  "Заполните профиль, чтобы исполнители знали, кому пишут": {
    en: "Complete your profile so providers know who they are writing to",
    tr: "Hizmet verenlerin kime yazdığını bilmesi için profilinizi doldurun",
  },
  "сначала рядом": { en: "nearest first", tr: "önce en yakın" },
  "сначала новые": { en: "newest first", tr: "önce en yeni" },
  "Объявления": { en: "Listings", tr: "İlanlar" },
  "Имя исполнителя": { en: "Provider name", tr: "Hizmet veren adı" },
  "Введите почту существующего аккаунта. Пришлём ссылку для входа без пароля.": {
    en: "Enter the email of your existing account. We'll send a passwordless sign-in link.",
    tr: "Mevcut hesabınızın e-posta adresini girin. Şifresiz giriş bağlantısı göndereceğiz.",
  },
  "Если аккаунт с этой почтой существует, вы получите ссылку для входа.": {
    en: "If an account exists for this email, you'll receive a sign-in link.",
    tr: "Bu e-posta adresine bağlı bir hesap varsa giriş bağlantısı alacaksınız.",
  },
  "Откройте ссылку в письме, чтобы подтвердить почту. Если аккаунт уже есть, вы войдёте в него.": {
    en: "Follow the email link to confirm your address. If you already have an account, you'll sign in to it.",
    tr: "Adresinizi doğrulamak için e-postadaki bağlantıyı açın. Hesabınız varsa oturum açılır.",
  },
  "Введите имя.": { en: "Enter your name.", tr: "Adınızı girin." },
  "Укажите имя и почту. Имя будет видно в профиле и чатах. На почту пришлём ссылку для входа.": {
    en: "Enter your name and email. Your name will appear in your profile and chats. We'll email you a sign-in link.",
    tr: "Adınızı ve e-postanızı girin. Adınız profilinizde ve sohbetlerde görünür. Giriş bağlantısını e-postanıza göndereceğiz.",
  },
  "Проверьте почту или выберите «Зарегистрироваться», если вы здесь впервые.": {
    en: "Check your email address or choose Sign up if you're new here.",
    tr: "E-posta adresinizi kontrol edin veya yeniyseniz Kayıt ol seçeneğini kullanın.",
  },
  "Ваше имя": { en: "Your name", tr: "Adınız" },
  "Фото всего": { en: "Total photos", tr: "Toplam fotoğraf" },
  "Укажите специализацию — так вас найдут": {
    en: "Add your specialization — this is how clients find you",
    tr: "Uzmanlığınızı belirtin — müşteriler sizi böyle bulur",
  },
  "исполнитель": { en: "provider", tr: "hizmet veren" },
  "исполнителя": { en: "providers", tr: "hizmet veren" },
  "исполнителей": { en: "providers", tr: "hizmet veren" },
  "объявление": { en: "listing", tr: "ilan" },
  "объявления": { en: "listings", tr: "ilan" },
  "объявлений": { en: "listings", tr: "ilan" },
  "отзыв": { en: "review", tr: "yorum" },
  "отзыва": { en: "reviews", tr: "yorum" },
  "отзывов": { en: "reviews", tr: "yorum" },
  "открытых": { en: "open", tr: "açık" },
  "в работе": { en: "in progress", tr: "işlemde" },
  "непрочитанных": { en: "unread", tr: "okunmamış" },
  "фото": { en: "photos", tr: "fotoğraf" },
  "км": { en: "km", tr: "km" },
  "владелец": { en: "owner", tr: "sahip" },
  "владельца": { en: "owners", tr: "sahip" },
  "владельцев": { en: "owners", tr: "sahip" },
  "собственник": { en: "owner", tr: "sahip" },
  "собственника": { en: "owners", tr: "sahip" },
  "собственников": { en: "owners", tr: "sahip" },
  "месяц": { en: "month", tr: "ay" },
  "месяца": { en: "months", tr: "ay" },
  "месяцев": { en: "months", tr: "ay" },
  "год": { en: "year", tr: "yıl" },
  "года": { en: "years", tr: "yıl" },
  "лет": { en: "years", tr: "yıl" },
  "Здесь появятся реальные объекты, которые разместят пользователи. Станьте первым — нажмите «Продать».": {
    en: "Real listings from users will appear here. Be the first — tap “Sell”.",
    tr: "Kullanıcıların gerçek ilanları burada görünecek. İlk siz olun — “Sat” düğmesine dokunun.",
  },
  "Диалоги с исполнителями по вашим заявкам. Откройте переписку, чтобы увидеть детали и ответить.": {
    en: "Chats with providers about your requests. Open a conversation to see details and reply.",
    tr: "Taleplerinizle ilgili hizmet verenlerle sohbetler. Ayrıntıları görmek ve yanıtlamak için sohbeti açın.",
  },
  "Уборка": { en: "Cleaning", tr: "Temizlik" },
  "Ремонт и быт": { en: "Home & repair", tr: "Ev ve tamir" },
  "Красота и здоровье": { en: "Beauty & health", tr: "Güzellik ve sağlık" },
  "Транспорт": { en: "Transport", tr: "Ulaşım" },
  "Обучение": { en: "Education", tr: "Eğitim" },
  "Клининг": { en: "Cleaning", tr: "Temizlik" },
  "IT и дизайн": { en: "IT & design", tr: "IT ve tasarım" },
  "Фото и видео": { en: "Photo & video", tr: "Fotoğraf ve video" },
  "Электроника": { en: "Electronics", tr: "Elektronik" },
  "Мебель и интерьер": { en: "Furniture & interior", tr: "Mobilya ve dekorasyon" },
  "Одежда и аксессуары": { en: "Clothing & accessories", tr: "Giyim ve aksesuar" },
  "Дом и сад": { en: "Home & garden", tr: "Ev ve bahçe" },
  "Детские товары": { en: "Kids' goods", tr: "Çocuk ürünleri" },
  "Спорт и отдых": { en: "Sports & leisure", tr: "Spor ve eğlence" },
  "Автотовары": { en: "Auto goods", tr: "Oto ürünleri" },
  "Лимассол": { en: "Limassol", tr: "Limasol" },
  "Пафос": { en: "Paphos", tr: "Baf" },
  "Ларнака": { en: "Larnaca", tr: "Larnaka" },
  "Никосия": { en: "Nicosia", tr: "Lefkoşa" },
  "Стамбул": { en: "Istanbul", tr: "İstanbul" },
  "Анталия": { en: "Antalya", tr: "Antalya" },
  "Адана": { en: "Adana", tr: "Adana" },
  "Аланья": { en: "Alanya", tr: "Alanya" },
  "Анкара": { en: "Ankara", tr: "Ankara" },
  "Белек": { en: "Belek", tr: "Belek" },
  "Бодрум": { en: "Bodrum", tr: "Bodrum" },
  "Бурса": { en: "Bursa", tr: "Bursa" },
  "Газиантеп": { en: "Gaziantep", tr: "Gaziantep" },
  "Даламан": { en: "Dalaman", tr: "Dalaman" },
  "Денизли": { en: "Denizli", tr: "Denizli" },
  "Дидим": { en: "Didim", tr: "Didim" },
  "Измир": { en: "Izmir", tr: "İzmir" },
  "Измит": { en: "Izmit", tr: "İzmit" },
  "Кайсери": { en: "Kayseri", tr: "Kayseri" },
  "Каш": { en: "Kas", tr: "Kaş" },
  "Кемер": { en: "Kemer", tr: "Kemer" },
  "Конья": { en: "Konya", tr: "Konya" },
  "Кушадасы": { en: "Kusadasi", tr: "Kuşadası" },
  "Манавгат": { en: "Manavgat", tr: "Manavgat" },
  "Мармарис": { en: "Marmaris", tr: "Marmaris" },
  "Мерсин": { en: "Mersin", tr: "Mersin" },
  "Мугла": { en: "Mugla", tr: "Muğla" },
  "Самсун": { en: "Samsun", tr: "Samsun" },
  "Сиде": { en: "Side", tr: "Side" },
  "Трабзон": { en: "Trabzon", tr: "Trabzon" },
  "Фетхие": { en: "Fethiye", tr: "Fethiye" },
  "Чешме": { en: "Cesme", tr: "Çeşme" },
  "Эскишехир": { en: "Eskisehir", tr: "Eskişehir" },
  "Ялова": { en: "Yalova", tr: "Yalova" },
  "Искеле": { en: "İskele", tr: "İskele" },
  "Алсанджак": { en: "Alsancak", tr: "Alsancak" },
  "Гирне (Кирения)": { en: "Kyrenia (Girne)", tr: "Girne" },
  "Все локации": { en: "All locations", tr: "Tüm konumlar" },
  "Центр города": { en: "City center", tr: "Şehir merkezi" },
  "Кирения": { en: "Kyrenia", tr: "Girne" },
  "Фамагуста": { en: "Famagusta", tr: "Gazimağusa" },
  "Турция": { en: "Turkey", tr: "Türkiye" },
  "Северный Кипр": { en: "Northern Cyprus", tr: "Kuzey Kıbrıs" },
  "Южный Кипр": { en: "Southern Cyprus", tr: "Güney Kıbrıs" },
  "Кипр": { en: "Cyprus", tr: "Kıbrıs" },
  "за услугу": { en: "per service", tr: "hizmet başına" },
  "за час": { en: "per hour", tr: "saat başına" },
  "за выезд": { en: "per visit", tr: "ziyaret başına" },
  "за день": { en: "per day", tr: "gün başına" },
  "за месяц": { en: "per month", tr: "ay başına" },
  "за штуку": { en: "per item", tr: "adet başına" },
  "за комплект": { en: "per set", tr: "set başına" },
  "за набор": { en: "per kit", tr: "takım başına" },
  "за кг": { en: "per kg", tr: "kg başına" },
  "за пару": { en: "per pair", tr: "çift başına" },
  "/ мес": { en: "/ mo", tr: "/ ay" },
  "Неделя": { en: "Week", tr: "Hafta" },
  "3 дня": { en: "3 days", tr: "3 gün" },
  "7 дней": { en: "7 days", tr: "7 gün" },
  "14 дней": { en: "14 days", tr: "14 gün" },
  "Выберите город": { en: "Choose a city", tr: "Şehir seçin" },
  "Выберите категорию": { en: "Choose a category", tr: "Kategori seçin" },
  "Как только исполнители зарегистрируются, они появятся здесь.": {
    en: "Providers will appear here as soon as they sign up.",
    tr: "Hizmet verenler kaydolduğunda burada görünecek.",
  },
  "Станьте первым — выложите товар или услугу, это бесплатно.": {
    en: "Be the first — post a product or service, it's free.",
    tr: "İlk siz olun — ürün veya hizmet ilanı verin, ücretsiz.",
  },
  "Пока нет диалогов. Напишите исполнителю из поиска или объявления — переписка появится здесь.":
    {
      en: "No chats yet. Message a provider from search or a listing — the conversation will appear here.",
      tr: "Henüz sohbet yok. Arama veya ilandan bir hizmet verene yazın — sohbet burada görünecek.",
    },
  "До 20 объявлений и 30 фото в каждом": {
    en: "Up to 20 listings and 30 photos each",
    tr: "Her biri en fazla 20 ilan ve 30 fotoğraf",
  },
  "Бейдж «Проверен» и приоритет в поиске": {
    en: "“Verified” badge and priority in search",
    tr: "“Doğrulanmış” rozeti ve aramada öncelik",
  },
  "Бесплатно, пока оплата не подключена": {
    en: "Free while payments are not enabled",
    tr: "Ödeme etkin olana kadar ücretsiz",
  },
  "Цена по договорённости": { en: "Price on request", tr: "Fiyat görüşülür" },
  "Цена по запросу": { en: "Price on request", tr: "Fiyat sorunuz" },
  "Описание не указано.": { en: "No description provided.", tr: "Açıklama yok." },
  "Цена в евро и единица расчёта.": {
    en: "Price in euros and billing unit.",
    tr: "Euro cinsinden fiyat ve hesaplama birimi.",
  },
  "Цены указаны в долларах США. Когда подключим оплату, тарифы и продвижение можно будет активировать прямо здесь.":
    {
      en: "Prices are in US dollars. Once payments are enabled, plans and promotion can be activated right here.",
      tr: "Fiyatlar ABD doları cinsindendir. Ödeme etkinleştirildiğinde tarifeler ve tanıtım buradan etkinleştirilebilir.",
    },
  "Похоже, в адресе ошибка.": { en: "Looks like the address is wrong.", tr: "Adreste bir hata var gibi görünüyor." },
  "Демо-режим: данные хранятся локально.": {
    en: "Demo mode: data is stored locally.",
    tr: "Demo modu: veriler yerel olarak saklanır.",
  },
};

const titles: Record<Lang, string> = {
  ru: "Donely — услуги, товары, недвижимость и авто",
  en: "Donely — services, goods, real estate and cars",
  fa: "Donely — خدمات، کالاها، املاک و خودرو",
  tr: "Donely — hizmetler, ürünler, emlak ve araçlar",
};

const combined: Record<string, Entry> = { ...dictionary, ...additional, ...overrides };
const fa: Record<string, string> = persian;

const cyrillic = /[А-Яа-яЁё]/;

function normalize(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function lookup(value: string, lang: Lang): string | null {
  if (lang === "ru") return null;
  const core = normalize(value);
  if (lang === "fa") return fa[core] ?? null;
  const entry = combined[core];
  return entry ? entry[lang] : null;
}

const monthsEn = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const monthsTr = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
];
const monthIndex: Record<string, number> = {
  "января": 0, "февраля": 1, "марта": 2, "апреля": 3, "мая": 4,
  "июня": 5, "июля": 6, "августа": 7, "сентября": 8, "октября": 9,
  "ноября": 10, "декабря": 11,
};

function patternTranslate(value: string, lang: Lang): string | null {
  if (lang === "ru") return null;
  const core = normalize(value);

  const date = core.match(/^(\d{1,2})\s+(января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)$/);
  if (date) {
    const day = date[1];
    const index = monthIndex[date[2]];
    if (lang === "fa") return day + " " + fa[date[2]];
    return lang === "en"
      ? `${day} ${monthsEn[index]}`
      : `${day} ${monthsTr[index]}`;
  }

  const counted = core.match(/^(\d[\d\s]*)\s+(объявление|объявления|объявлений)$/);
  if (counted) {
    const n = counted[1].trim();
    if (lang === "fa") return n + " آگهی";
    return lang === "en"
      ? `${n} ${n === "1" ? "listing" : "listings"}`
      : `${n} ilan`;
  }

  const providers = core.match(/^(\d[\d\s]*)\s+(исполнитель|исполнителя|исполнителей)$/);
  if (providers) {
    const n = providers[1].trim();
    if (lang === "fa") return n + " ارائه‌دهنده";
    return lang === "en"
      ? `${n} ${n === "1" ? "provider" : "providers"}`
      : `${n} hizmet veren`;
  }

  const priceDiff = core.match(/^(Ниже|Выше) рынка на (\d+(?:,\d+)?)%$/);
  if (priceDiff) {
    const below = priceDiff[1] === "Ниже";
    if (lang === "fa") return priceDiff[2].replace(",", "٫") + (below ? "٪ پایین‌تر از بازار" : "٪ بالاتر از بازار");
    return lang === "en"
      ? priceDiff[2].replace(",", ".") + (below ? "% below market" : "% above market")
      : "Piyasanın %" + priceDiff[2] + (below ? " altında" : " üstünde");
  }
  const scores = core.match(/^★ ([\d.]+) · Отзывы \((\d+)\)$/);
  if(scores) return "★ "+scores[1]+" · "+lookup("Отзывы", lang)+" ("+scores[2]+")";

  const reviews = core.match(/^(\d[\d\s]*)\s+(отзыв|отзыва|отзывов)$/);
  if (reviews) {
    const n = reviews[1].trim();
    if (lang === "fa") return n + " نظر";
    return lang === "en"
      ? `${n} ${n === "1" ? "review" : "reviews"}`
      : `${n} yorum`;
  }

  const photos = core.match(/^(\d[\d\s]*)\s+фото$/);
  if (photos) {
    const n = photos[1].trim();
    if (lang === "fa") return n + " عکس";
    return lang === "en" ? `${n} photos` : `${n} fotoğraf`;
  }

  const km = core.match(/^(\d[\d\s,.]*)\s+км$/);
  if (km && lang === "fa") return km[1] + " کیلومتر";
  if (km) return `${km[1]} km`;

  const nearbyProviders = core.match(/^(\d[\d\s]*)\s+(исполнитель|исполнителя|исполнителей)\s+рядом$/);
  if (nearbyProviders) {
    const n = nearbyProviders[1].trim();
    if (lang === "fa") return n + " ارائه‌دهنده در نزدیکی شما";
    return lang === "en"
      ? `${n} ${n === "1" ? "provider" : "providers"} nearby`
      : `yakında ${n} hizmet veren`;
  }

  const onDonely = core.match(/^с (\d{1,2}) (января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря) (\d{4}) · (\d+) (месяц|месяца|месяцев) на Donely$/);
  if (onDonely) {
    const [, day, month, year, count] = onDonely;
    const index = monthIndex[month];
    if (lang === "fa") return "از " + day + " " + fa[month] + " " + year + " · " + count + " ماه در Donely";
    if (lang === "en") {
      return `since ${day} ${monthsEn[index]} ${year} · ${count} ${count === "1" ? "month" : "months"} on Donely`;
    }
    return `${day} ${monthsTr[index]} ${year} tarihinden beri · Donely'de ${count} ay`;
  }

  const fromEuro = core.match(/^от\s+([€$£₺][\d.,\s]+)$/);
  if (fromEuro) {
    if (lang === "fa") return "از " + fromEuro[1];
    return lang === "en" ? `from ${fromEuro[1]}` : `${fromEuro[1]} itibaren`;
  }

  const limit = core.match(/^[Дд]о ([€$£₺][\d.,\s]+)$/);
  if (limit) return { en: "Up to ", tr: "En fazla ", fa: "تا " }[lang] + limit[1];

  const amount = core.match(/^(Цена,|Сумма,) (EUR|USD|GBP|TRY|[€$£₺])$/);
  if (amount) return lookup(amount[1], lang) + " " + amount[2];

  const elapsed = core.match(/^(\d+) (мин|ч|д)\.? назад$/);
  if (elapsed) {
    const n = elapsed[1];
    const unit = ["мин", "ч", "д"].indexOf(elapsed[2]);
    return {
      en: n + " " + ["min", "hr", "d"][unit] + " ago",
      tr: n + " " + ["dk", "sa", "gün"][unit] + " önce",
      fa: n + " " + ["دقیقه", "ساعت", "روز"][unit] + " پیش",
    }[lang];
  }
  if (core.includes(" · ")) {
    const parts = core.split(" · ").map(part => lookup(part, lang) ?? patternTranslate(part, lang) ?? part);
    return parts.join(" · ");
  }
  return null;
}

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (ru: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "ru",
  setLang: () => {},
  t: (ru) => ru,
});

const storageKey = "donely:lang";
// Keep the source only while the DOM still contains our last translation.
// React can reuse the same node for a different status or a new count.
type Translation = { source: string; rendered: string };
const trackedText = new WeakMap<Text, Translation>();
const trackedAttrs = new WeakMap<Element, Record<string, Translation>>();

function resolveTranslation(current: string, previous: Translation | undefined, lang: Lang) {
  const source = previous?.rendered === current ? previous.source : current;
  if (!cyrillic.test(source)) return;
  const translated = lookup(source, lang) ?? patternTranslate(source, lang);
  const rendered = translated ? source.replace(source.trim(), () => translated) : source;
  return { source, rendered };
}

function shouldSkip(node: Node): boolean {
  const element =
    node.nodeType === Node.ELEMENT_NODE
      ? (node as Element)
      : node.parentElement;
  if (!element) return true;
  if (element.closest("[data-no-i18n]")) return true;
  const tag = element.tagName;
  return (
    tag === "SCRIPT" ||
    tag === "STYLE" ||
    (tag === "TEXTAREA" && node.nodeType === Node.TEXT_NODE) ||
    tag === "NOSCRIPT"
  );
}

const translatableAttrs = ["placeholder", "aria-label", "title", "alt", "label"];

function translateTextNode(node: Text, lang: Lang) {
  if (shouldSkip(node)) return;
  const result = resolveTranslation(node.data, trackedText.get(node), lang);
  if (!result) {
    trackedText.delete(node);
    return;
  }
  trackedText.set(node, result);
  if (node.data !== result.rendered) node.data = result.rendered;
}

function translateElementAttrs(element: Element, lang: Lang) {
  if (shouldSkip(element)) return;
  let previous = trackedAttrs.get(element);
  for (const attr of translatableAttrs) {
    const current = element.getAttribute(attr);
    const result = current && resolveTranslation(current, previous?.[attr], lang);
    if (!result) {
      if (previous) delete previous[attr];
      continue;
    }
    if (!previous) {
      previous = {};
      trackedAttrs.set(element, previous);
    }
    previous[attr] = result;
    if (current !== result.rendered) element.setAttribute(attr, result.rendered);
  }
}

function walk(root: Node, lang: Lang) {
  if (root.nodeType === Node.TEXT_NODE) {
    translateTextNode(root as Text, lang);
    return;
  }
  if (!(root instanceof Element) && !(root instanceof Document)) return;

  if (root instanceof Element) translateElementAttrs(root, lang);

  const walker = document.createTreeWalker(
    root,
    NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
    {
      acceptNode: (node) => {
        if (shouldSkip(node)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    }
  );
  let node = walker.nextNode();
  while (node) {
    if (node.nodeType === Node.TEXT_NODE) {
      translateTextNode(node as Text, lang);
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      translateElementAttrs(node as Element, lang);
    }
    node = walker.nextNode();
  }
}

function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const stored = localStorage.getItem(storageKey) as Lang | null;
      if (stored && languages.includes(stored)) return stored;
    } catch {
      // ignore
    }
    return "ru";
  });
  const langRef = useRef(lang);

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== storageKey) return;
      const next = event.newValue as Lang | null;
      if (next && languages.includes(next)) setLangState(next);
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const setLang = (next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    langRef.current = lang;
    document.documentElement.lang = lang;
    document.title = titles[lang];
    document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
    walk(document.body, lang);

    const observer = new MutationObserver((mutations) => {
      const current = langRef.current;
      for (const mutation of mutations) {
        if (mutation.type === "characterData") {
          translateTextNode(mutation.target as Text, current);
        } else if (mutation.type === "attributes") {
          if (mutation.target instanceof Element) {
            translateElementAttrs(mutation.target, current);
          }
        } else {
          mutation.addedNodes.forEach((node) => walk(node, current));
        }
      }
    });
    observer.observe(document.body, {
      childList: true,
      characterData: true,
      subtree: true,
      attributes: true,
      attributeFilter: [...translatableAttrs],
    });
    return () => observer.disconnect();
  }, [lang]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      t: (ru: string) => {
        if (lang === "ru") return ru;
        return lookup(ru, lang) ?? patternTranslate(ru, lang) ?? ru;
      },
    }),
    [lang]
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

function useLanguage() {
  return useContext(LanguageContext);
}

export { LanguageProvider, useLanguage };
