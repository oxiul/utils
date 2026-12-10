import { parseCookie } from "cookie";

import type { Language, getDomain } from "./domain";

const getHeadersTags = (headers: Headers | undefined) => {
	if (!headers) {
		if (typeof window === "undefined") {
			return [];
		}
		return window.navigator.languages;
	}
	return (headers.get("accept-language") ?? "")
		.split(",")
		.map((lang) => {
			const tags = lang.trim().split(";");
			const tag = tags[0]?.trim() ?? "";
			const quality = tags[1]?.trim().replace(/^q=/iu, "") ?? "1";
			return {
				quality: Number(quality),
				tag,
			};
		})
		.filter(({ quality }) => quality > 0)
		.toSorted((a, b) => b.quality - a.quality)
		.map(({ tag }) => tag);
};

const getBaseLanguage = (tag: string) => tag.split("-")[0];

const getLanguagesFromTags = (tags: readonly string[]) => {
	if (!("Locale" in Intl)) {
		return tags
			.map(getBaseLanguage)
			.filter((value): value is string => Boolean(value));
	}
	return tags.flatMap((tag) => {
		try {
			const locale = new Intl.Locale(tag);
			return [locale.baseName, locale.language];
		} catch {
			return getBaseLanguage(tag) ?? "";
		}
	});
};

const getCookies = (headers: Headers | undefined) => {
	if (!headers) {
		if (typeof window === "undefined") {
			return "";
		}
		return document.cookie;
	}
	return headers.get("cookie") ?? "";
};

type Strategy = "cookie" | "header" | "baseLocale";
const defaultStrategies: Strategy[] = ["cookie", "header", "baseLocale"];
export const getLanguageFromRequest = ({
	headers,
	cookieName,
	domain,
	strategies = defaultStrategies,
}: {
	headers: Headers | undefined;
	cookieName?: string;
	domain: ReturnType<typeof getDomain>;
	strategies?: Strategy[];
}): Language => {
	for (const strategy of strategies) {
		switch (strategy) {
			case "cookie": {
				if (!cookieName) {
					break;
				}
				const cookies = parseCookie(getCookies(headers));
				const cookieLanguage = cookies[cookieName] ?? "";
				if (domain.isLanguage(cookieLanguage)) {
					return cookieLanguage;
				}
				break;
			}
			case "header": {
				const tags = getHeadersTags(headers);
				const languages = getLanguagesFromTags(tags);
				for (const language of languages) {
					if (domain.isLanguage(language)) {
						return language;
					}
				}
				break;
			}
			case "baseLocale":
				return domain.baseLanguage;
		}
	}
	return domain.baseLanguage;
};
