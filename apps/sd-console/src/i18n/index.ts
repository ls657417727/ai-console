import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";

import en from "../../locales/en/index.json";
import zh from "../../locales/zh/index.json";

const enResources = {
	en
};

const zhResources = {
  zh
};

const resources = {
	en: enResources,
	zh: zhResources,
};

export const languages = [
	{
		value: "en",
		label: "English",
		icon: "🇬🇧",
	},
	{
		value: "zh",
		label: "中文",
		icon: "🇨🇳",
	},
] as const;

export const ns = [
  "zh"
] as const;

i18n
	.use(LanguageDetector)
	.use(initReactI18next)
	.init({
		resources,
		fallbackLng: "zh",
		defaultNS: "zh",
		ns,
		debug: import.meta.env.DEV,
		interpolation: {
			escapeValue: false,
		},
	});

export { default as i18n } from "i18next";
