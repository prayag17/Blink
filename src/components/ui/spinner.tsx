import { Loader2Icon } from "lucide-react";
import * as React from "react";
import { useTranslation } from "@/i18n";
import { cn } from "@/lib/utils";

function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
	const { t } = useTranslation();
	return (
		<Loader2Icon
			data-slot="spinner"
			role="status"
			aria-label={t("common.loading")}
			className={cn("size-4 animate-spin", className)}
			{...props}
		/>
	);
}

export { Spinner };
