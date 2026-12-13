"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ShieldCheck } from "lucide-react";

import { BrandLogo } from "@/components/ui/brand";

type LegalDoc = "terms" | "privacy" | "cookies";

interface Section {
  title: string;
  paragraphs: string[];
}

const documents: Record<LegalDoc, { title: string; updated: string; sections: Section[] }> = {
  terms: {
    title: "Условия использования",
    updated: "13 декабря 2026",
    sections: [
      {
        title: "Что такое Donely",
        paragraphs: [
          "Donely — площадка, где люди публикуют объявления об услугах, товарах, недвижимости и автомобилях в Турции, Северном и Южном Кипре. Мы не оказываем услуги и не продаём товары сами: сделка всегда происходит между пользователями.",
          "Мы не проверяем каждое объявление вручную и не гарантируем его точность. Перед оплатой или передачей денег проверяйте продавца, документы на объект или автомобиль и условия сделки.",
        ],
      },
      {
        title: "Правила размещения",
        paragraphs: [
          "Запрещены: мошенничество, продажа запрещённых товаров, оскорбления, спам, копирование чужих объявлений и фотографий, накрутка просмотров и откликов.",
          "Публикуя объявление, вы подтверждаете, что у вас есть право продавать или сдавать указанное имущество и что фотографии ваши.",
          "Мы можем скрыть или удалить объявление, которое нарушает правила, и ограничить доступ к аккаунту.",
        ],
      },
      {
        title: "Тарифы и оплата",
        paragraphs: [
          "Сейчас все возможности платного тарифа Business доступны бесплатно, потому что оплата ещё не подключена. Когда оплата появится, цены и условия будут показаны до покупки.",
          "Платёжные данные карты будут обрабатываться платёжным провайдером, а не храниться на серверах Donely.",
        ],
      },
      {
        title: "Ответственность",
        paragraphs: [
          "Donely не отвечает за убытки, возникшие из сделок между пользователями. Площадка предоставляется «как есть».",
          "Сообщить о нарушении можно через кнопку «Пожаловаться» в объявлении.",
        ],
      },
    ],
  },
  privacy: {
    title: "Политика конфиденциальности",
    updated: "13 декабря 2026",
    sections: [
      {
        title: "Какие данные мы храним",
        paragraphs: [
          "E-mail, который вы указываете при входе, и данные профиля: имя, город, описание, телефон, фотографии. Эти данные видны другим пользователям, если вы указали их в профиле или объявлении.",
          "Если вы ведёте учёт дохода, суммы по датам хранятся в вашем аккаунте и не видны другим пользователям.",
          "Отзывы и оценки публичны. Избранное доступно владельцу аккаунта. Сообщения и вложения видят участники переписки.",
          "Если вы включили push, сохраняются адрес и ключи подписки устройства. При включённом предпросмотре зашифрованное уведомление содержит имя отправителя и начало сообщения. Они могут быть видны на экране блокировки. Предпросмотр и push можно отключить в кабинете.",
          "Для подсчёта пользователей онлайн мы храним время последнего сигнала от открытой вкладки для каждого аккаунта. При включённом Do Not Track сигнал не отправляется.",
          "Счётчики посещений разделов и действий за день не содержат идентификаторов пользователей.",
          "Технические данные: время входа, просмотры и нажатия «Написать» по вашим объявлениям. Статистика видна только вам.",
        ],
      },
      {
        title: "Зачем",
        paragraphs: [
          "Чтобы вы могли войти, размещать объявления, получать сообщения и видеть статистику. Мы не продаём ваши данные третьим лицам и не используем их для рекламы.",
        ],
      },
      {
        title: "Где хранятся данные",
        paragraphs: [
          "Данные и фотографии хранятся в Supabase (облачная база данных и файловое хранилище) с шифрованием при передаче. Доступ к личным записям ограничен правилами доступа на уровне строк.",
          "Фотографии объявлений доступны публично по ссылке, как и любое объявление на площадке.",
        ],
      },
      {
        title: "Ваши права",
        paragraphs: [
          "Вы можете изменить профиль или удалить аккаунт в кабинете.",
          "Копии записей в базе хранятся до семи дней. Прикреплённые файлы хранятся отдельно.",
        ],
      },
    ],
  },
  cookies: {
    title: "Cookie и локальное хранилище",
    updated: "13 декабря 2026",
    sections: [
      {
        title: "Что мы сохраняем",
        paragraphs: [
          "Только необходимое: токен входа в Supabase, выбранный язык интерфейса и отметку о том, что вы приняли это уведомление. Эти данные не используются для рекламы и не передаются третьим лицам.",
          "Для переноса входа при установке на главный экран используется одноразовый cookie сроком до 15 минут.",
          "Аналитических и рекламных cookie на Donely нет.",
        ],
      },
      {
        title: "Как отказаться",
        paragraphs: [
          "Можно очистить данные сайта в настройках браузера. После этого потребуется войти заново и выбрать язык.",
        ],
      },
    ],
  },
};

export function LegalScreen({
  doc,
  onClose,
}: {
  doc: LegalDoc;
  onClose: () => void;
}) {
  const { title, updated, sections } = documents[doc];

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <div className="min-h-screen bg-[#f2f2ef] pb-24 text-[#171717]">
      <div className="mx-auto w-full max-w-2xl px-4 pt-3.5">
        <header className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Назад"
            className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#e0ded8] bg-white"
          >
            <ArrowLeft className="h-[17px] w-[17px]" />
          </button>
          <BrandLogo />
        </header>

        <div className="mt-6 flex items-center gap-2 text-[#1f4d36]">
          <ShieldCheck className="h-5 w-5" />
          <span className="text-[11px] font-bold uppercase tracking-wider">
            Документы Donely
          </span>
        </div>
        <h1 className="mt-2 text-[30px] font-bold leading-tight tracking-[-0.04em] sm:text-4xl">
          {title}
        </h1>
        <p className="mt-1.5 text-[12px] text-[#8a877f]">
          Обновлено {updated}
        </p>

        <div className="mt-6 space-y-4">
          {sections.map((section) => (
            <section
              key={section.title}
              className="rounded-2xl border border-[#eae8e3] bg-white p-4"
            >
              <h2 className="text-[15px] font-bold tracking-tight">
                {section.title}
              </h2>
              {section.paragraphs.map((paragraph) => (
                <p
                  key={paragraph.slice(0, 32)}
                  className="mt-2 text-[13px] leading-relaxed text-[#55524c]"
                >
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

const cookieKey = "donely:cookie-ok";

export function CookieBanner({ onOpenPrivacy }: { onOpenPrivacy: () => void }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(cookieKey) !== "1") setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const accept = () => {
    try {
      localStorage.setItem(cookieKey, "1");
    } catch {
      // ignore
    }
    setVisible(false);
  };

  return (
    <div className="cookie-note fixed inset-x-0 bottom-20 z-[75] mx-auto w-[min(560px,calc(100%-24px))] rounded-2xl border border-[#dcd9d3] bg-white p-3.5 shadow-[0_16px_40px_-20px_rgba(0,0,0,0.4)]">
      <p className="text-[11.5px] leading-relaxed text-[#4b4842]">
        Мы используем только необходимые cookie — для входа и выбранного языка.
        Без рекламы. Считаем посещения разделов и действия без идентификаторов.
      </p>
      <div className="mt-2.5 flex items-center gap-2">
        <button
          type="button"
          onClick={accept}
          className="h-8 rounded-full bg-[#1f4d36] px-4 text-[11.5px] font-semibold text-white"
        >
          Понятно
        </button>
        <button
          type="button"
          onClick={() => {
            onOpenPrivacy();
            setVisible(false);
          }}
          className="h-8 rounded-full border border-[#dcd9d3] px-3 text-[11.5px] font-semibold text-[#55524c]"
        >
          Подробнее
        </button>
      </div>
    </div>
  );
}
