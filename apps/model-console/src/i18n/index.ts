import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";
import bs from "../../locales/en/base.json";

import bsZh from "../../locales/zh/base.json";

const enResources = {
	bs,
	// flow,
  // knowledge,
  // space,
  // menu,
};

const zhResources = {
  bs: bsZh,
	// flow: flowZh,
  // knowledge: knowledgeZh,
  // space: spaceZh,
  // menu: menuZh,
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
  "bs",
  // "flow",
  // "knowledge",
  // "space",
  // "menu",
] as const;

i18n
	.use(LanguageDetector)
	.use(initReactI18next)
	.init({
		resources,
		fallbackLng: "zh",
		defaultNS: "bs",
		ns,
		debug: import.meta.env.DEV,
		interpolation: {
			escapeValue: false,
		},
	});

export { default as i18n } from "i18next";
