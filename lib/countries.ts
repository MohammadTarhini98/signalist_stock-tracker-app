import { countries } from "countries-list";
import type { SelectOption } from "@/components/forms/SelectField";

/** Country dropdown options (ISO 3166-1 alpha-2 code -> English name), sorted by name. */
export const COUNTRY_OPTIONS: SelectOption[] = Object.entries(countries)
    .map(([code, country]) => ({ value: code, label: country.name }))
    .sort((a, b) => a.label.localeCompare(b.label));
