"use client";

import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  AlertTriangle,
  Check,
  Database,
  Download,
  HardDrive,
  Loader2,
  Lock,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  UserRound,
} from "lucide-react";

import { SettingsForm } from "./settings-form";
import { Badge, Button, Card, Field, PageHeader } from "@/components/ui";
import {
  clearAllData,
  exportAll,
  getProfile,
  getStorageInfo,
  importAll,
  requestPersistentStorage,
  updateProfileName,
} from "@/lib/local/repo";
import { downloadJson, readJsonFile, todayForFilename } from "@/lib/local/files";
import { formatNumber } from "@/lib/utils";

function formatBytes(value: number) {
  if (!value) return "0 Б";
  const units = ["Б", "КБ", "МБ", "ГБ"];
  const index = Math.min(Math.floor(Math.log(value) / Math.log(1024)), units.length - 1);
  return `${(value / 1024 ** index).toFixed(index > 1 ? 1 : 0)} ${units[index]}`;
}

type StorageState = {
  supported: boolean;
  persisted: boolean;
  usage: number;
  quota: number;
};

export default function SettingsPage() {
  const profile = useLiveQuery(() => getProfile(), []);
  const fileInput = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [nameState, setNameState] = useState<{ ok?: boolean; error?: string }>({});
  const [storage, setStorage] = useState<StorageState | null>(null);
  const [busy, setBusy] = useState<"export" | "import" | "clear" | "persist" | "name" | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (profile) setName(profile.name);
  }, [profile]);

  useEffect(() => {
    getStorageInfo().then(setStorage).catch(() => undefined);
  }, [message]);

  if (profile === undefined) {
    return <div className="h-64 animate-pulse rounded-2xl bg-stone-200/50" />;
  }
  if (profile === null) return null;

  async function saveName(event: React.FormEvent) {
    event.preventDefault();
    setNameState({});
    setBusy("name");
    try {
      await updateProfileName(name);
      setNameState({ ok: true });
    } catch {
      setNameState({ error: "Не удалось сохранить имя" });
    } finally {
      setBusy(null);
    }
  }

  async function handleExport() {
    setBusy("export");
    setMessage(null);
    try {
      const data = await exportAll();
      downloadJson(`kuhnya-backup-${todayForFilename()}.json`, data);
      setMessage({ tone: "ok", text: "Резервная копия скачана. Сохраните файл в «Файлы» или отправьте себе." });
    } catch {
      setMessage({ tone: "error", text: "Не удалось создать резервную копию" });
    } finally {
      setBusy(null);
    }
  }

  async function handleImport(file: File) {
    if (!window.confirm("Заменить все данные на этом устройстве данными из файла?")) return;
    setBusy("import");
    setMessage(null);
    try {
      const raw = await readJsonFile(file);
      const result = await importAll(raw);
      if (result.error) {
        setMessage({ tone: "error", text: result.error });
      } else {
        setMessage({ tone: "ok", text: "Данные восстановлены из резервной копии." });
      }
    } catch {
      setMessage({ tone: "error", text: "Не удалось прочитать файл. Нужен JSON из раздела «Резервная копия»." });
    } finally {
      setBusy(null);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function handlePersist() {
    setBusy("persist");
    const ok = await requestPersistentStorage();
    setStorage(await getStorageInfo());
    setMessage(
      ok
        ? { tone: "ok", text: "Готово: браузер не будет вычищать данные без вашего участия." }
        : { tone: "error", text: "Браузер не дал закрепить данные. Регулярно делайте резервную копию." },
    );
    setBusy(null);
  }

  async function handleClear() {
    if (
      !window.confirm(
        "Удалить все рецепты, продукты и дневник на этом устройстве? Отменить это будет нельзя.",
      )
    ) {
      return;
    }
    if (!window.confirm("Точно удалить? Рекомендуем сначала скачать резервную копию.")) return;
    setBusy("clear");
    await clearAllData();
  }

  const usedShare =
    storage && storage.quota > 0 ? Math.min((storage.usage / storage.quota) * 100, 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Настройки" description="Норма КБЖУ, профиль и резервные копии." />

      <SettingsForm
        initial={{
          kcal: profile.goal.kcal,
          protein: profile.goal.protein,
          fat: profile.goal.fat,
          carbs: profile.goal.carbs,
        }}
      />

      <Card className="p-5">
        <h2 className="flex items-center gap-2 text-base font-semibold text-stone-900">
          <UserRound className="h-4 w-4 text-stone-400" />
          Профиль
        </h2>
        <p className="mt-0.5 text-xs text-stone-500">Один телефон — один профиль. Данные не синхронизируются.</p>

        <form onSubmit={saveName} className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-48 flex-1">
            <Field label="Имя" htmlFor="profile-name">
              <input
                id="profile-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="field"
              />
            </Field>
          </div>
          <Button type="submit" variant="outline" disabled={busy === "name"}>
            {busy === "name" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Сохранить
          </Button>
        </form>

        {nameState.ok ? (
          <p className="mt-3 flex items-center gap-1.5 text-sm text-emerald-700">
            <Check className="h-4 w-4" />
            Имя сохранено
          </p>
        ) : null}
        {nameState.error ? <p className="mt-3 text-sm text-red-600">{nameState.error}</p> : null}

        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="green">Профиль создан {new Date(profile.createdAt).toLocaleDateString("ru-RU")}</Badge>
          <Badge tone="neutral">Локальная база IndexedDB</Badge>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="flex items-center gap-2 text-base font-semibold text-stone-900">
          <Database className="h-4 w-4 text-stone-400" />
          Резервная копия и обмен
        </h2>
        <p className="mt-0.5 text-xs text-stone-500">
          Файл содержит рецепты, продукты, дневник, заметки, вес и тренировки. Через него же можно перенести
          рецепты на второй телефон.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="button" onClick={handleExport} disabled={busy === "export"}>
            {busy === "export" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Скачать копию
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInput.current?.click()}
            disabled={busy === "import"}
          >
            {busy === "import" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            Загрузить копию
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) handleImport(file);
            }}
          />
        </div>

        {message ? (
          <p
            className={
              message.tone === "ok"
                ? "mt-3 flex items-start gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800"
                : "mt-3 flex items-start gap-1.5 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700"
            }
          >
            {message.tone === "ok" ? (
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            ) : (
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            )}
            {message.text}
          </p>
        ) : null}

        <div className="mt-4 rounded-xl border border-stone-100 bg-stone-50/70 p-4 text-xs text-stone-600">
          <p className="flex items-center gap-1.5 font-medium text-stone-700">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Резервная копия заменяет все данные при загрузке
          </p>
          <p className="mt-1">
            Рецепт можно передать отдельно: откройте его и нажмите «Поделиться». На втором телефоне файл
            добавляется в «Рецептах» кнопкой «Импорт».
          </p>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="flex items-center gap-2 text-base font-semibold text-stone-900">
          <HardDrive className="h-4 w-4 text-stone-400" />
          Хранилище устройства
        </h2>

        {storage ? (
          <div className="mt-3 space-y-2 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-stone-500">Занято</span>
              <span className="font-medium tabular-nums text-stone-800">
                {formatBytes(storage.usage)} из {formatBytes(storage.quota)}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-stone-100">
              <div className="h-full rounded-full bg-emerald-500" style={{ width: `${usedShare}%` }} />
            </div>
            <p className="flex items-center gap-1.5 text-xs text-stone-500">
              <Lock className="h-3.5 w-3.5" />
              {storage.persisted
                ? "Данные закреплены: браузер не удалит их автоматически."
                : "Данные не закреплены: браузер может освободить место при нехватке памяти."}
            </p>
          </div>
        ) : (
          <p className="mt-3 text-sm text-stone-400">Считаем…</p>
        )}

        {storage && !storage.persisted ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={handlePersist}
            disabled={busy === "persist"}
          >
            {busy === "persist" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Lock className="h-3.5 w-3.5" />}
            Закрепить данные
          </Button>
        ) : null}

        <div className="mt-5 border-t border-stone-100 pt-4">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-red-700">
            <AlertTriangle className="h-4 w-4" />
            Опасная зона
          </h3>
          <p className="mt-1 text-xs text-stone-500">
            Удаляет всё: профиль, рецепты, продукты, дневник, заметки, вес и тренировки. Резервную копию можно
            загрузить обратно.
          </p>
          <Button
            type="button"
            variant="danger"
            size="sm"
            className="mt-3"
            onClick={handleClear}
            disabled={busy === "clear"}
          >
            {busy === "clear" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
            Удалить все данные
          </Button>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-stone-900">Как это работает</h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-stone-500">
              Приложение — это PWA. Все расчёты и данные выполняются прямо в браузере телефона, без сервера
              и аккаунтов. У каждого телефона своя независимая база. Интернет нужен только для поиска новых
              продуктов в Open Food Facts и просмотра видео.
            </p>
          </div>
          <Badge tone="green">{formatNumber(profile.goal.kcal, 0)} ккал / день</Badge>
        </div>
      </Card>
    </div>
  );
}
