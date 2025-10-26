'use client';

import { useEffect } from 'react';

export default function DutyRedirect() {
  const target = 'http://46.29.238.62/';

  useEffect(() => {
    // мгновенно уводим пользователя на рабочую доску
    window.location.replace(target);
  }, []);

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Занятость тех/абон отдела</h2>
      <div className="card">
        <p className="muted">
          Открывается рабочая DutyBoard по адресу <code>{target}</code>…
        </p>
        <p className="mt-3">
          Если страница не открылась автоматически — <a className="underline" href={target}>нажми сюда</a>.
        </p>
      </div>
    </div>
  );
}
