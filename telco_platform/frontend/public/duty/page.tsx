'use client';

export default function DutyEmbed(){
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Занятость тех/абон отдела</h2>
      <p className="text-zinc-400 text-sm">
        Встроенная версия твоей доски (из texiabonotdel/2/public). Файлы лежат в /public/duty.
      </p>
      <div className="rounded-xl overflow-hidden border border-zinc-800">
        <iframe src="/duty/index.html" className="w-full" style={{height:'80vh'}} />
      </div>
    </div>
  );
}
