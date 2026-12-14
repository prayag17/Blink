import { useSyncExternalStore } from "react";
import en from "./locales/en.json";
import zhCN from "./locales/zh-CN.json";
import zhTW from "./locales/zh-TW.json";

export const supportedLanguages = [
	{ code: "en", label: "English" },
	{ code: "zh-CN", label: "简体中文" },
	{ code: "zh-TW", label: "繁體中文" },
] as const;

export type LanguageCode = (typeof supportedLanguages)[number]["code"];

/** Every key of the English pack. The other packs must implement all of them. */
export type TranslationKey = keyof typeof en;

type TranslationPack = Record<TranslationKey, string>;

const packs: Record<LanguageCode, TranslationPack> = {
	en,
	"zh-CN": zhCN,
	"zh-TW": zhTW,
};

const STORAGE_KEY = "blink.language";

const isSupported = (value: string | null): value is LanguageCode =>
	supportedLanguages.some((language) => language.code === value);

const detectLanguage = (): LanguageCode => {
	try {
		const stored = localStorage.getItem(STORAGE_KEY);
		if (isSupported(stored)) return stored;
	} catch {
		// Storage can be unavailable; fall back to the browser language.
	}
	const preferred =
		typeof navigator === "undefined" ? "en" : (navigator.language ?? "en");
	if (preferred.toLowerCase().startsWith("zh")) {
		return /hant|tw|hk|mo/i.test(preferred) ? "zh-TW" : "zh-CN";
	}
	return "en";
};

let currentLanguage: LanguageCode = detectLanguage();
const listeners = new Set<() => void>();

export const getLanguage = () => currentLanguage;

export const setLanguage = (language: LanguageCode) => {
	if (language === currentLanguage) return;
	currentLanguage = language;
	try {
		localStorage.setItem(STORAGE_KEY, language);
	} catch {
		// Persisting is best effort; the in-memory value still applies.
	}
	for (const listener of listeners) listener();
};

const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
};

const interpolate = (
	template: string,
	values?: Record<string, string | number>,
) => {
	if (!values) return template;
	return template.replace(/\{\{(\w+)\}\}/g, (match, name: string) =>
		name in values ? String(values[name]) : match,
	);
};

export const translate = (
	language: LanguageCode,
	key: TranslationKey,
	values?: Record<string, string | number>,
) => interpolate(packs[language]?.[key] ?? en[key], values);

/** Translate with the active language. Use outside of React components. */
export const t = (
	key: TranslationKey,
	values?: Record<string, string | number>,
) => translate(currentLanguage, key, values);

/** Translate inside a component; re-renders when the language changes. */
export const useTranslation = () => {
	const language = useSyncExternalStore(subscribe, getLanguage, getLanguage);
	return {
		language,
		t: (key: TranslationKey, values?: Record<string, string | number>) =>
			translate(language, key, values),
	};
};
