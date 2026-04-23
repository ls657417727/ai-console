import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@gce/ui";
import { useTranslation } from "react-i18next";

import { languages } from "@/i18n";

export const LanguageSwitch = () => {
	const { i18n, t } = useTranslation("common");

	const changeLanguage = (lng: string) => {
		i18n.changeLanguage(lng);
	};

	return (
		<Select value={i18n.language} onValueChange={changeLanguage}>
			<SelectTrigger className="w-28 h-[32px]">
				<SelectValue placeholder={t("select_language")} className="truncate" />
			</SelectTrigger>
			<SelectContent className="w-28">
				{languages.map((language) => (
					<SelectItem
						key={language.value}
						value={language.value}
						className="truncate text-sm sm:text-base"
					>
						{language.icon} {language.label}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
};
